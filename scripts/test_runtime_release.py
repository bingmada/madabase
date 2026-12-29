"""Exercise publication, rollback retrieval and retention against a disposable file remote."""
import hashlib
import io
import json
from pathlib import Path
import subprocess
import tarfile
import tempfile
import unittest
from unittest.mock import patch

import runtime_release as rr
import search_release as sr


class Lifecycle(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        base = Path(tmp.name)
        self.repo, self.remote = base / "source", base / "remote.git"
        self.folder = self.repo / "scripts/releases"
        self.folder.mkdir(parents=True)
        migration = base / "migration.json"
        migration.write_text("{}")
        for module, key, value in [(rr, "ROOT", self.repo), (rr, "RELEASES", self.folder),
                                    (rr, "MIGRATION", migration)]:
            p = patch.object(module, key, value)
            p.start()
            self.addCleanup(p.stop)
        rr.git("init", "-q", "-b", "main")
        rr.git("config", "user.name", "Local fixture")
        rr.git("config", "user.email", "fixture@example.invalid")
        rr.git("config", "commit.gpgSign", "false")
        rr.git("init", "-q", "--bare", str(self.remote))
        rr.git("remote", "add", "origin", str(self.remote))
        (self.repo / ".gitignore").write_text(".release/\n")
        self.previous = "0" * 40

    def prepare(self, i):
        folder = self.folder / f"v{i}"
        folder.mkdir()
        builds = {}
        for app, path in rr.PACKAGES.items():
            target = self.repo / path
            target.parent.mkdir(parents=True, exist_ok=True)
            ident = f"{app}-build-{i}"
            with tarfile.open(str(target), "w:gz") as tar:
                for name in ("start.mjs", f"apps/{app}/server.js", f"apps/{app}/.next-release/BUILD_ID"):
                    item = tarfile.TarInfo(name)
                    item.size = len(ident)
                    tar.addfile(item, io.BytesIO(ident.encode()))
            builds[app] = dict(archivePath=path, buildId=ident, bytes=target.stat().st_size,
                               sha256=hashlib.sha256(target.read_bytes()).hexdigest())
        sr.save(folder / "artifact.json", dict(artifacts=builds, builtLocally=True, serverBuildAllowed=False))
        qa = dict(buildIds={k: v["buildId"] for k, v in builds.items()}, checked=5, failed=0,
                  failures=[], full=True, assetsChecked=2)
        sr.save(folder / "local-acceptance.json", qa)
        sr.save(folder / "public-acceptance.json", dict(qa, mode="public"))
        for name in ("prepare.sh", "deploy.py"):
            (folder / name).write_text("# fixture\n")
        rr.git("add", ".")
        rr.git("commit", "-qm", folder.name)
        return folder, builds

    def publish(self, i):
        folder, builds = self.prepare(i)
        src = rr.git("rev-parse", "HEAD")
        upload = rr.upload(folder.name)
        self.assertEqual(rr.git("rev-parse", "HEAD"), src)
        self.assertEqual(rr.git("status", "--porcelain"), "")
        prod = dict(upload, priorRuntime=self.previous, activatedAt=f"2026-12-{i:02d}T10:00:00Z",
                    builds=builds, remoteHeadVerified=True, serverHeadVerified=True,
                    packageDigestsVerified=True, origin=dict(currentPointersVerified=True,
                    status="origin-verified"), public={"failed": 0})
        sr.save(folder / "production-receipt.json", prod)
        self.previous = prod["revision"]
        return prod

    def test_rotation_preserves_five_and_source_and_retries(self):
        receipts = [self.publish(i) for i in range(1, 7)]
        first = receipts[0]
        self.assertEqual(rr.retain()["wouldRetire"], ["v1"])
        self.assertEqual(rr.remote_heads()["runtime/v1"], first["revision"])
        with self.assertRaisesRegex(ValueError, "Superseded"):
            rr.retain("v5", apply=True)
        self.assertEqual(rr.retain("v6", apply=True)["retired"], ["v1"])
        self.assertEqual(rr.remote_heads()["runtime/v1"], first["localSource"])
        self.assertEqual(rr.retain("v6", apply=True)["retired"], [])
        for i in range(2, 7):
            self.assertEqual(rr.resolve(f"v{i}")["revision"], receipts[i-1]["revision"])
        with self.assertRaisesRegex(ValueError, "not retained"):
            rr.resolve("v1")
        remote = rr.git("--git-dir=" + str(self.remote), "rev-list", "--objects", "--all")
        self.assertEqual(remote.count("-runtime.tgz"), 10)
        self.assertNotIn("-runtime.tgz", rr.git("rev-list", "--objects", "HEAD"))
        self.publish(7)
        self.assertEqual(rr.retain("v7", apply=True)["retired"], ["v2"])

    def test_ref_drift_and_discontinuous_receipt_do_not_rotate(self):
        with patch.object(rr, "KEEP", 2):
            records = [self.publish(i) for i in range(1, 4)]
            path = self.folder / "v3/production-receipt.json"
            before = rr.remote_heads()
            sr.save(path, dict(records[2], priorRuntime="1"*40))
            with self.assertRaisesRegex(ValueError, "Discontinuous"):
                rr.retain("v3", apply=True)
            self.assertEqual(rr.remote_heads(), before)
            sr.save(path, records[2])
            rr.git("--git-dir=" + str(self.remote), "update-ref", "refs/heads/runtime/v1", records[1]["revision"])
            with self.assertRaisesRegex(ValueError, "Remote drift"):
                rr.retain("v3", apply=True)
            self.assertEqual(rr.remote_heads()["runtime/v1"], records[1]["revision"])

    def test_migrated_installation_keeps_its_real_rollback_identifiers(self):
        with patch.object(rr, "KEEP", 2):
            migrated = {}
            for i in (1, 2):
                row = self.publish(i)
                name = f"v{i}"
                installed = str(i) * 40
                migrated[name] = dict(installedRevision=installed, revision=row["revision"],
                                      source=row["localSource"], branch=row["branch"])
                sr.save(self.folder / name / "production-receipt.json",
                        dict(row, revision=installed, branch="codex/" + name))
                self.previous = installed
            sr.save(rr.MIGRATION, migrated)
            self.publish(3)
            self.assertEqual(rr.retain("v3", apply=True)["retired"], ["v1"])
            self.assertEqual(rr.resolve("v2")["installedRevision"], "2" * 40)
            self.assertEqual(rr.resolve("v2")["revision"], migrated["v2"]["revision"])
            self.assertEqual(rr.remote_heads()["runtime/v1"], migrated["v1"]["source"])

    def test_bad_archive_and_repeat_upload(self):
        self.prepare(1)
        archive = self.repo / rr.PACKAGES["main"]
        data = archive.read_bytes()
        archive.write_bytes(b"corrupt")
        with self.assertRaisesRegex(ValueError, "Archive mismatch"):
            rr.upload("v1")
        self.assertEqual(rr.remote_heads(), {})
        archive.write_bytes(data)
        self.assertEqual(rr.upload("v1"), rr.upload("v1"))

    def test_accept_only_rotates_after_verification_even_if_search_pending(self):
        prod = self.publish(1)
        folder = self.folder / "v1"
        with patch.object(sr, "process", return_value=False), patch.object(sr.subprocess, "run") as run:
            with self.assertRaises(ValueError):
                sr.accept_release(folder, dict(prod, packageDigestsVerified=False))
            run.assert_not_called()
            self.assertFalse(sr.accept_release(folder, prod))
            self.assertEqual(run.call_args.args[0][-3:], ["retain", "v1", "--apply"])
            run.side_effect = subprocess.CalledProcessError(1, "simulate")
            self.assertFalse(sr.accept_release(folder, prod))
            self.assertEqual(sr.read(folder / "production-receipt.json"), prod)


if __name__ == "__main__":
    unittest.main()
