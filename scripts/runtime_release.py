"""Keep locally verified runtimes off source branches. Run only on the build machine."""
import argparse
import fcntl
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile
import tempfile

from search_release import ROOT, RELEASES, read, require, verified_release, activated_at

KEEP = 5
MIGRATION = Path(__file__).with_name("runtime-migration.json")
PACKAGES = {k: f"apps/{k}/.release/{k}-runtime.tgz" for k in ("main", "affiliate")}


def git(*args, env=None, raw=False):
    data = subprocess.check_output(["git", "-C", str(ROOT), *args], env=env)
    return data if raw else data.decode().strip()


def branch(name):
    require(re.fullmatch(r"[A-Za-z0-9_-]+", name), "Invalid release name")
    return "runtime/" + name


def remote_heads():
    lines = git("ls-remote", "--heads", "origin", "refs/heads/runtime/*").splitlines()
    return {ref[len("refs/heads/"):]: rev for rev, ref in (line.split() for line in lines)}


def validate_archive(app, data, spec, inspect=False):
    require(spec["archivePath"] == PACKAGES[app] and spec["bytes"] == len(data)
            and hashlib.sha256(data).hexdigest() == spec["sha256"], "Archive mismatch: " + app)
    if not inspect:
        return
    required = {"start.mjs", f"apps/{app}/server.js", f"apps/{app}/.next-release/BUILD_ID"}
    found = set()
    with tarfile.open(fileobj=io.BytesIO(data), mode="r|gz") as tar:
        for entry in tar:
            path = Path(entry.name)
            require((entry.isfile() or entry.isdir()) and not path.is_absolute()
                    and ".." not in path.parts and not any(x.startswith(".env") for x in path.parts),
                    "Unsafe archive member")
            if str(path) in required:
                require(entry.isfile() and str(path) not in found, "Invalid entry point")
                found.add(str(path))
                if path.name == "BUILD_ID":
                    require(tar.extractfile(entry).read().decode().strip() == spec["buildId"],
                            "Wrong build ID")
    require(found == required, "Missing server entry point or build ID")


def check_tip(name, rev, source, builds):
    require(re.fullmatch("[0-9a-f]{40}", rev) and re.fullmatch("[0-9a-f]{40}", source),
            "Expected pinned Git commits")
    require(git("show", "-s", "--format=%P", rev) == source
            and git("show", "-s", "--format=%s", rev) == "Madabase runtime " + name,
            "Unexpected publication parent or title")
    changes = git("diff", "--no-renames", "--name-status", source, rev).splitlines()
    require(sorted(changes) == sorted("A\t" + path for path in PACKAGES.values()),
            "The runtime commit must only add the two archives")
    for app, path in PACKAGES.items():
        validate_archive(app, git("cat-file", "blob", rev + ":" + path, raw=True), builds[app])


def upload(name):
    ref = branch(name)
    folder = RELEASES / name
    require(not (folder / "production-receipt.json").exists(), "Version already accepted")
    require(not git("status", "--porcelain", "--untracked-files=no"),
            "Commit the accepted source and QA evidence in a clean build worktree first")
    require(not git("ls-files", "--", *PACKAGES.values())
            and not git("log", "-1", "--format=%H", "HEAD", "--", *PACKAGES.values()),
            "Build from the cleaned source history, never from a runtime branch")
    src = git("rev-parse", "HEAD")
    for filename in ("artifact.json", "local-acceptance.json", "prepare.sh", "deploy.py"):
        path = f"scripts/releases/{name}/{filename}"
        require(git("cat-file", "blob", src + ":" + path, raw=True) == (ROOT / path).read_bytes(),
                "Publication inputs must match the pinned source")
    manifest = read(folder / "artifact.json")
    qa = read(folder / "local-acceptance.json")
    builds = manifest["artifacts"]
    require(manifest["builtLocally"] is True and manifest["serverBuildAllowed"] is False
            and set(builds) == set(PACKAGES) and qa["full"] and qa["checked"] > 0
            and qa["assetsChecked"] and qa["failed"] == 0 and not qa["failures"]
            and qa["buildIds"] == {app: b["buildId"] for app, b in builds.items()},
            "Incomplete local acceptance")
    for app, path in PACKAGES.items():
        validate_archive(app, (ROOT / path).read_bytes(), builds[app], inspect=True)
    existing = remote_heads().get(ref)
    if existing:
        rev = existing
        git("fetch", "--no-tags", "origin", "refs/heads/" + ref)
    else:
        # Build one leaf commit without moving HEAD, touching the user's index or merging packages.
        with tempfile.TemporaryDirectory() as d:
            env = dict(os.environ, GIT_INDEX_FILE=str(Path(d) / "index"))
            git("read-tree", src, env=env)
            git("add", "-f", "--", *PACKAGES.values(), env=env)
            tree = git("write-tree", env=env)
            rev = git("commit-tree", tree, "-p", src, "-m", "Madabase runtime " + name)
    check_tip(name, rev, src, builds)
    if not existing:
        git("push", "--force-with-lease=refs/heads/" + ref + ":", "origin", rev + ":refs/heads/" + ref)
    require(remote_heads().get(ref) == rev, "Remote revision changed")
    return {"branch": ref, "revision": rev, "localSource": src}


def receipt(folder):
    prod, _ = verified_release(folder)
    require(prod["remoteHeadVerified"] is True, "Remote head was not verified")
    builds = read(folder / "artifact.json")["artifacts"]
    require(set(builds) == set(prod["builds"]) == set(PACKAGES) and all(
        all(builds[k][key] == prod["builds"][k][key] for key in ("bytes", "sha256", "buildId"))
        for k in PACKAGES), "Receipt does not match the two artifacts")
    name = folder.name
    old = read(MIGRATION).get(name)
    if old:
        require(old["installedRevision"] == prod["revision"], "Original receipt changed")
        rev, src = old["revision"], old["source"]
    else:
        require(prod["branch"] == branch(name), "Unmanaged release")
        rev, src = prod["revision"], prod["localSource"]
    require(re.fullmatch("[0-9a-f]{40}", src) and re.fullmatch("[0-9a-f]{40}", rev),
            "Bad source or release revision")
    return dict(name=name, branch=branch(name), revision=rev, source=src,
                installedRevision=prod["revision"], previous=prod["priorRuntime"],
                builds=builds, activated=activated_at(prod))


def resolve(name):
    ref = branch(name)
    row = receipt(RELEASES / name)
    require(remote_heads().get(ref) == row["revision"], "Runtime not retained or branch changed")
    check_tip(name, row["revision"], row["source"], row["builds"])
    return {key: row[key] for key in ("branch", "revision", "installedRevision", "source")}


def retain(latest=None, apply=False):
    """Only rewind a managed package-only leaf to its exact source. Keep every source ref."""
    migrations = read(MIGRATION)
    paths = sorted(RELEASES.glob("*/production-receipt.json"),
                   key=lambda p: activated_at(read(p)), reverse=True)
    require(paths and (not latest or paths[0].parent.name == latest), "Superseded receipt")
    rows = [receipt(p.parent) for p in paths if p.parent.name in migrations
            or read(p).get("branch", "").startswith("runtime/")]
    require(len(rows) >= KEEP and rows[0]["name"] == paths[0].parent.name,
            "Need the latest five accepted runtime receipts")
    require(len({r["revision"] for r in rows}) == len(rows), "Duplicate release")
    require(set(migrations) <= {r["name"] for r in rows}, "Missing original production receipts")
    for newer, older in zip(rows, rows[1:]):
        require(newer["activated"] > older["activated"]
                and newer["previous"] == older["installedRevision"], "Discontinuous rollback chain")
    live = remote_heads()
    expired = []
    for index, row in enumerate(rows):
        ref = row["branch"]
        if index >= KEEP and live.get(ref) == row["source"]:
            continue  # already retired
        require(live.get(ref) == row["revision"], "Remote drift: " + ref)
        check_tip(row["name"], row["revision"], row["source"], row["builds"])
        if index >= KEEP:
            expired.append(row)
    if apply and expired:
        leases = ["--force-with-lease=refs/heads/" + r["branch"] + ":" + r["revision"] for r in expired]
        updates = [r["source"] + ":refs/heads/" + r["branch"] for r in expired]
        git("push", "--atomic", *leases, "origin", *updates)
        after = remote_heads()
        require(all(after.get(r["branch"]) == r["revision"] for r in rows[:KEEP])
                and all(after.get(r["branch"]) == r["source"] for r in expired),
                "Recheck remote refs before retrying")
        for row in expired:
            ref = "refs/remotes/origin/" + row["branch"]
            if git("rev-parse", "--verify", ref) == row["source"]:
                git("reflog", "expire", "--expire=never", "--expire-unreachable=now", ref)
        git("-c", "gc.worktreePruneExpire=never", "-c", "gc.reflogExpire=never",
            "-c", "gc.reflogExpireUnreachable=never", "-c", "gc.cruftPacks=true",
            "-c", "pack.threads=2", "-c", "pack.windowMemory=128m", "gc", "--prune=2.weeks.ago")
    return {"retained": [r["name"] for r in rows[:KEEP]],
            "retired" if apply else "wouldRetire": [r["name"] for r in expired],
            "unmatched": sorted(set(live) - {r["branch"] for r in rows})}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["upload", "retain", "resolve"])
    parser.add_argument("name", nargs="?")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    require(args.name or args.action == "retain", "Release name required")
    common = Path(git("rev-parse", "--path-format=absolute", "--git-common-dir"))
    with (common / "madabase-runtime.lockfile").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if args.action == "retain":
            result = retain(args.name, args.apply)
        else:
            result = (upload if args.action == "upload" else resolve)(args.name)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError, tarfile.TarError) as exc:
        sys.exit("Runtime storage check failed: " + str(exc))
