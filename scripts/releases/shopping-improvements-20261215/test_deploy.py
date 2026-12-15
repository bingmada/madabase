"""Local failure injection. All commands/HTTP are mocked; no server mutation.

MADABASE_DEPLOY_UNDER_TEST may select an older controller for comparison.
Missing artifact.json during controller development uses import-only metadata;
prepare tests replace it with hashes of their own temporary archives.
"""
import hashlib
import importlib.util
import io
import json
import os
import runpy
import tarfile
import tempfile
import unittest
from contextlib import ExitStack
from pathlib import Path
from unittest.mock import patch

CONTROLLER = Path(os.environ.get("MADABASE_DEPLOY_UNDER_TEST", str(Path(__file__).with_name("deploy.py")))).resolve()
if not CONTROLLER.is_file():
    raise SystemExit("Controller not yet created: " + str(CONTROLLER))
_read_text = Path.read_text
def import_text(path, *args, **kwargs):
    if path == CONTROLLER.with_name("artifact.json") and not path.exists():
        return json.dumps({"artifacts": {app: {"buildId": "fixture-" + app, "sha256": "0" * 64, "distDir": ".next-release"} for app in ("main", "affiliate")}})
    return _read_text(path, *args, **kwargs)
SPEC = importlib.util.spec_from_file_location("platform_release_under_test", CONTROLLER)
release = importlib.util.module_from_spec(SPEC)
with patch.object(Path, "read_text", import_text):
    SPEC.loader.exec_module(release)

def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()

class UnitAndPointerTests(unittest.TestCase):
    def test_retarget_preserves_limits_environment_and_entrypoint(self):
        old = "/srv/madabase-main/releases/old"
        new = "/srv/madabase-main/releases/new"
        controls = "ExecStart=/usr/bin/node start.mjs\nMemoryMax=512M\nMemorySwapMax=0\nEnvironmentFile=/etc/madabase/runtime.env\nUser=madabase\n"
        result = release.retarget_unit("WorkingDirectory=" + old + "\nReadWritePaths=" + old + "\n" + controls, old, new)
        self.assertIn("WorkingDirectory=" + new, result)
        self.assertIn("ReadWritePaths=" + new, result)
        self.assertTrue(result.endswith(controls))

    def test_missing_duplicate_or_expanded_write_scope_fails(self):
        old = "/srv/app/releases/old"
        for config, new in [("WorkingDirectory=" + old + "\n", "/srv/app/releases/new"), ("WorkingDirectory=" + old + "\nReadWritePaths=" + old + "\nReadWritePaths=" + old + "\n", "/srv/app/releases/new"), ("WorkingDirectory=" + old + "\nReadWritePaths=" + old + "\n", "/other/new")]:
            with self.subTest(config=config), self.assertRaises(RuntimeError):
                release.retarget_unit(config, old, new)

    def test_two_current_pointers_and_relative_rollback(self):
        with tempfile.TemporaryDirectory() as temp:
            record = {"apps": {}}
            for app in ("main", "affiliate"):
                root = Path(temp) / app
                root.mkdir()
                (root / "old").mkdir()
                (root / "new").mkdir()
                (root / "current").symlink_to("old")
                record["apps"][app] = {"old": str(root / "old"), "new": str(root / "new"), "currentSymlink": {"path": str(root / "current"), "previousTarget": "old"}}
            release.switch_current_pointers(record)
            for paths in record["apps"].values():
                self.assertEqual(Path(paths["currentSymlink"]["path"]).resolve(), Path(paths["new"]).resolve())
            release.switch_current_pointers(record, restore=True)
            release.switch_current_pointers(record, restore=True)
            for paths in record["apps"].values():
                self.assertEqual(os.readlink(paths["currentSymlink"]["path"]), "old")

    def test_unrelated_pointer_is_never_overwritten(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            for name in ("old", "new", "unrelated"):
                (root / name).mkdir()
            pointer = root / "current"
            pointer.symlink_to("unrelated")
            record = {"apps": {"main": {"old": str(root / "old"), "new": str(root / "new"), "currentSymlink": {"path": str(pointer), "previousTarget": "old"}}}}
            with self.assertRaises(RuntimeError):
                release.switch_current_pointers(record)
            self.assertEqual(os.readlink(pointer), "unrelated")

class TransactionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.state = self.root / "state"
        self.state.mkdir()
        self.units = self.root / "etc/systemd/system"
        self.units.mkdir(parents=True)
        self.commands = []
        self.before = {app: str(self.root / "releases" / ("old-" + app)) for app in ("main", "affiliate")}
        self.after = {app: str(self.root / "releases" / ("new-" + app)) for app in ("main", "affiliate")}
        self.paths = dict(self.before)
        self.installed = {}
        self.started = []
        real_path = Path
        def path(value):
            text = str(value)
            return real_path(self.root / text.lstrip("/")) if text.startswith("/etc/systemd/system") else real_path(value)
        patches = [patch.object(release, "STATE", self.state), patch.object(release, "Path", side_effect=path), patch.object(release, "run", side_effect=self.command), patch.object(release, "prop", side_effect=self.prop), patch.object(release, "install", side_effect=self.install), patch.object(release, "forecast", return_value={"projectedMiB": 900, "requiredMiB": 768}), patch.object(release, "gate", return_value={"passed": True, "requiredMiB": 704}), patch.object(release, "ready"), patch.object(release, "verify", return_value={"passed": True}), patch.object(release, "verify_shopping_api", return_value=[{"validated":True,"persisted":False}]), patch.object(release.signal, "signal"), patch.object(release.subprocess, "run"), patch("builtins.print")]
        for item in patches:
            item.start()
            self.addCleanup(item.stop)
        record = {"revision": "a" * 40, "status": "prepared", "apps": {}}
        for app in ("main", "affiliate"):
            before = "WorkingDirectory=" + self.before[app] + "\nReadWritePaths=" + self.before[app] + "\nMemoryMax=512M\nMemorySwapMax=0\n"
            after = before.replace(self.before[app], self.after[app])
            (self.state / (app + ".service.before")).write_text(before)
            (self.state / (app + ".service.after")).write_text(after)
            (self.units / release.unit(app)).write_text(before)
            candidate = Path(self.after[app]); candidate.mkdir(parents=True)
            (candidate / "start.mjs").write_text("// temporary runtime fixture\n")
            record["apps"][app] = {"old": self.before[app], "new": self.after[app], "unitBeforeSha256": digest(before), "unitAfterSha256": digest(after), "baselinePid": "101" if app == "main" else "202", "runtimeHashes": {"start.mjs": digest((candidate / "start.mjs").read_text())}}
        release.save("transaction.json", record)
        release.save("retirement-infra.json", {"status": "retired_origin_verified"})

    def command(self, args, timeout=30):
        self.commands.append(args)
        if args[:2] == ["systemctl", "start"]:
            self.started.append(args[2])
        return ""

    def prop(self, app, name):
        if name == "WorkingDirectory":
            return self.paths.get(app, "retired-" + app)
        if name == "MainPID":
            return "101" if app == "main" else "202"
        return "active" if app in ("main", "affiliate") else "inactive"

    def install(self, app, suffix):
        self.installed[app] = suffix
        self.paths[app] = (self.before if suffix == "before" else self.after)[app]
        (self.units / release.unit(app)).write_text((self.state / (app + ".service." + suffix)).read_text())

    def record(self):
        return release.load("transaction.json")

    def assert_restored(self):
        self.assertEqual(self.record()["status"], "rolled-back")
        self.assertEqual(self.paths, self.before)
        self.assertEqual({app for app, suffix in self.installed.items() if suffix == "before"}, {"main", "affiliate"})
        self.assert_no_retired_operations()

    def assert_no_retired_operations(self):
        for app in ("test", "tools", "wellness", "style", "costumes"):
            self.assertFalse(any(release.unit(app) in args for args in self.commands), app)

    def test_success_installs_and_verifies_both_apps(self):
        release.activate()
        self.assertEqual(self.record()["status"], "origin-verified")
        self.assertEqual(self.paths, self.after)
        self.assertEqual(set(self.record()["verification"]), {"main", "affiliate"})
        release.forecast.assert_called_once_with(["main", "affiliate"])
        self.assertEqual(release.gate.call_count, 2)
        timer = next(index for index, command in enumerate(self.commands) if command[0] == "systemd-run")
        stop = next(index for index, command in enumerate(self.commands) if command[:2] == ["systemctl", "stop"])
        self.assertLess(timer, stop)
        self.assertIn("--on-active=240s", self.commands[timer])
        self.assertIn("--property=RuntimeMaxSec=240", self.commands[timer])
        self.assert_no_retired_operations()

    def test_forecast_failure_stops_nothing(self):
        release.forecast.side_effect = RuntimeError("insufficient forecast")
        with self.assertRaises(RuntimeError): release.activate()
        self.assertEqual(self.commands, [])

    def test_baseline_drift_stops_nothing(self):
        self.paths["main"] = "unrelated-main"
        with self.assertRaises(RuntimeError): release.activate()
        self.assertEqual(self.commands, [])

    def test_timer_arm_failure_stops_nothing(self):
        def fail_timer(args, timeout=30):
            self.command(args, timeout)
            if args[0] == "systemd-run": raise RuntimeError("cannot arm independent recovery")
        release.run.side_effect = fail_timer
        with self.assertRaises(RuntimeError): release.activate()
        self.assertFalse(any(args[:2] == ["systemctl", "stop"] for args in self.commands))
        self.assertEqual(self.record()["status"], "prepared")

    def test_lock_contention_stops_nothing(self):
        import fcntl
        with (self.state / "activation.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaises(BlockingIOError): release.activate()
        self.assertEqual(self.commands, [])

    def test_second_gate_failure_restores_both(self):
        release.gate.side_effect = [{"passed": True}, RuntimeError("second actual gate")]
        with self.assertRaises(RuntimeError): release.activate()
        self.assert_restored()

    def test_main_start_health_failure_restores_both(self):
        release.ready.side_effect = lambda app: (_ for _ in ()).throw(RuntimeError("candidate main health")) if app == "main" and self.installed.get(app) == "after" else None
        with self.assertRaises(RuntimeError): release.activate()
        self.assert_restored()

    def test_affiliate_acceptance_failure_restores_both(self):
        release.verify.side_effect = [{"passed": True}, RuntimeError("affiliate canonical")]
        with self.assertRaises(RuntimeError): release.activate()
        self.assert_restored()

    def test_one_recovery_failure_still_attempts_other_app(self):
        record = self.record(); record["status"] = "switching"; release.save("transaction.json", record)
        release.ready.side_effect = lambda app: (_ for _ in ()).throw(RuntimeError("affiliate recovery health")) if app == "affiliate" else None
        with self.assertRaises(RuntimeError): release.recover_locked()
        self.assertEqual(self.record()["status"], "rollback-failed")
        self.assertIn(release.unit("main"), self.started)
        self.assertIn(release.unit("affiliate"), self.started)
        self.assert_no_retired_operations()

    def test_legacy_testpaused_flag_cannot_restart_retired_test(self):
        record = self.record(); record.update(status="switching", testPaused=True, testWorkingDirectory="retired-test"); release.save("transaction.json", record)
        release.recover_locked()
        self.assert_restored()

    def test_late_watchdog_is_noop_after_success_and_manual_rollback_restores_both(self):
        release.activate(); before = list(self.commands)
        release.recover()
        self.assertEqual(self.commands, before)
        release.rollback()
        self.assert_restored()

    def test_prepared_after_unit_hash_drift_fails_before_stop(self):
        (self.state / "main.service.after").write_text("unexpected unit change\n")
        with self.assertRaises(RuntimeError): release.activate()
        self.assertEqual(self.commands, [])

    def test_live_unit_hash_drift_fails_before_stop(self):
        with (self.units / release.unit("affiliate")).open("a") as stream: stream.write("MemoryMax=infinity\n")
        with self.assertRaises(RuntimeError): release.activate()
        self.assertEqual(self.commands, [])

    def test_prepared_runtime_drift_fails_before_stop(self):
        (Path(self.after["main"]) / "start.mjs").write_text("changed runtime\n")
        with self.assertRaises(RuntimeError): release.activate()
        self.assertEqual(self.commands, [])

class PrepareSafetyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.here = self.root / "repo/scripts/releases/shopping-improvements-20261215"
        self.here.mkdir(parents=True)
        self.state = self.root / "state"
        self.commands = []
        self.revision = "a" * 40
        self.artifacts = {}
        self.old = {}
        self.new = {}
        self.archives = {}
        self.units = self.root / "etc/systemd/system"
        self.units.mkdir(parents=True)
        for app in ("main", "affiliate"):
            old = self.root / "srv" / ("madabase-" + app) / "releases/previous"
            self.old[app] = old
            self.new[app] = old.with_name("shopping-improvements-20261215-" + self.revision)
            static = old / "apps" / app / ".next-release/static"
            static.mkdir(parents=True)
            (static / "legacy.js").write_text("preserved older immutable asset\n")
            (self.units / release.unit(app)).write_text("WorkingDirectory=" + str(old) + "\nReadWritePaths=" + str(old) + "\nMemoryMax=512M\nMemorySwapMax=0\n")
            pointer = old.parents[1] / "current"
            pointer.symlink_to("releases/previous")
            archive = self.root / "repo/apps" / app / ".release" / (app + "-runtime.tgz")
            archive.parent.mkdir(parents=True)
            self.archives[app] = archive
            self.build_archive(app)
        real_path = Path
        def temporary_path(value):
            text = str(value)
            return real_path(self.root / text.lstrip("/")) if text.startswith(("/srv/", "/etc/systemd/system")) else real_path(value)
        original_extract = tarfile.TarFile.extractall
        def guarded_extract(archive, *args, **kwargs):
            for member in archive.getmembers():
                p = real_path(member.name)
                if p.is_absolute() or ".." in p.parts or not (member.isfile() or member.isdir()):
                    raise AssertionError("Unsafe special/link/traversal member reached extraction")
            return original_extract(archive, *args, **kwargs)
        self.stack = ExitStack()
        self.addCleanup(self.stack.close)
        for item in [patch.object(release, "HERE", self.here), patch.object(release, "STATE", self.state), patch.object(release, "ARTIFACTS", self.artifacts), patch.object(release, "Path", side_effect=temporary_path), patch.object(release, "run", side_effect=self.command), patch.object(release, "prop", side_effect=self.prop), patch.object(release, "get", return_value=("fixture health", {})), patch.object(release, "verify_retirement", return_value={"status": "retired_origin_verified"}), patch.object(tarfile.TarFile, "extractall", guarded_extract), patch("builtins.print")]:
            self.stack.enter_context(item)

    def prop(self, app, name):
        return str(self.old[app]) if name == "WorkingDirectory" else "101" if name == "MainPID" else "active"

    def command(self, args, timeout=30):
        self.commands.append(args)
        if args[:2] == ["node", "--version"]: return "v20.20.0"
        if args[0] == "git": return self.revision
        return ""

    def build_archive(self, app, extra=None):
        prefix = "apps/" + app + "/"
        contents = {"start.mjs": "// entry fixture\n", prefix + "server.js": '{"distDir":"./.next-release"}', prefix + ".next-release/BUILD_ID": "fixture-" + app, prefix + ".next-release/static/new.js": "new immutable asset\n"}
        with tarfile.open(self.archives[app], "w:gz") as archive:
            for name, text in contents.items():
                data = text.encode(); member = tarfile.TarInfo(name); member.size = len(data); archive.addfile(member, io.BytesIO(data))
            if extra:
                name, kind = extra
                member = tarfile.TarInfo(name); member.type = kind
                if kind in (tarfile.SYMTYPE, tarfile.LNKTYPE): member.linkname = "../../../unrelated"
                if kind == tarfile.REGTYPE:
                    data = b"environment fixture only"; member.size = len(data); archive.addfile(member, io.BytesIO(data))
                else: archive.addfile(member)
        self.artifacts[app] = {"sha256": hashlib.sha256(self.archives[app].read_bytes()).hexdigest(), "buildId": "fixture-" + app, "distDir": ".next-release"}

    def assert_no_service_mutation(self):
        self.assertFalse(any(args[0] == "systemctl" and args[1] in ("start", "stop", "restart", "daemon-reload") for args in self.commands))

    def unsafe(self, name, kind=tarfile.REGTYPE):
        self.build_archive("main", (name, kind))
        with self.assertRaisesRegex(RuntimeError, "[Uu]nsafe|[Ee]nvironment|[Aa]rchive"):
            release.prepare(self.revision)
        self.assert_no_service_mutation()

    def test_prepare_hashes_and_retains_both_apps_before_activation(self):
        release.prepare(self.revision)
        record = release.load("transaction.json")
        self.assertEqual(set(record["apps"]), {"main", "affiliate"})
        for app in ("main", "affiliate"):
            self.assertEqual((self.new[app] / "apps" / app / ".next-release/static/legacy.js").read_text(), "preserved older immutable asset\n")
            self.assertEqual((self.new[app] / "apps" / app / ".next-release/static/new.js").read_text(), "new immutable asset\n")
            self.assertEqual(record["apps"][app]["unitBeforeSha256"], hashlib.sha256((self.state / (app + ".service.before")).read_bytes()).hexdigest())
            self.assertEqual(record["apps"][app]["unitAfterSha256"], hashlib.sha256((self.state / (app + ".service.after")).read_bytes()).hexdigest())
        self.assert_no_service_mutation()

    def test_archive_hash_mismatch_fails_before_extraction(self):
        self.artifacts["main"]["sha256"] = "0" * 64
        with self.assertRaisesRegex(RuntimeError, "hash mismatch"): release.prepare(self.revision)
        self.assertFalse(self.new["main"].exists())
        self.assert_no_service_mutation()

    def test_wrong_revision_stops_before_prepare(self):
        self.revision = "b" * 40
        with self.assertRaisesRegex(RuntimeError, "pinned revision"): release.prepare("a" * 40)
        self.assertFalse(self.state.exists())
        self.assert_no_service_mutation()

    def test_root_environment_file_is_rejected(self): self.unsafe(".env")
    def test_nested_environment_file_is_rejected(self): self.unsafe("apps/main/.env.production")
    def test_symbolic_archive_link_is_rejected(self): self.unsafe("link", tarfile.SYMTYPE)
    def test_hard_archive_link_is_rejected(self): self.unsafe("link", tarfile.LNKTYPE)
    def test_special_archive_fifo_is_rejected(self): self.unsafe("pipe", tarfile.FIFOTYPE)
    def test_parent_archive_traversal_is_rejected(self): self.unsafe("../escape")
    def test_absolute_archive_path_is_rejected(self): self.unsafe("/absolute")

    def test_dangling_release_target_is_explicitly_rejected(self):
        self.new["main"].symlink_to(self.root / "missing-target")
        with self.assertRaisesRegex(RuntimeError, "[Ii]mmutable|[Ss]ymlink|exists"): release.prepare(self.revision)
        self.assertTrue(self.new["main"].is_symlink())
        self.assert_no_service_mutation()

    def test_immutable_asset_path_collision_never_overwrites_content(self):
        (self.old["main"] / "apps/main/.next-release/static/new.js").write_text("different old immutable asset")
        with self.assertRaisesRegex(RuntimeError, "collision"): release.prepare(self.revision)
        self.assertEqual((self.new["main"] / "apps/main/.next-release/static/new.js").read_text(), "new immutable asset\n")
        self.assert_no_service_mutation()

    def test_retained_static_cannot_reintroduce_environment_files(self):
        (self.old["main"] / "apps/main/.next-release/static/.env").write_text("old environment fixture")
        try: release.prepare(self.revision)
        except RuntimeError: pass
        self.assertFalse((self.new["main"] / "apps/main/.next-release/static/.env").exists(), "Old static retention bypasses the archive environment guard")
        self.assert_no_service_mutation()

    def test_retained_static_cannot_follow_a_symbolic_file(self):
        private = self.root / "unrelated-fixture"; private.write_text("outside static tree")
        (self.old["main"] / "apps/main/.next-release/static/linked.js").symlink_to(private)
        try: release.prepare(self.revision)
        except RuntimeError: pass
        self.assertFalse((self.new["main"] / "apps/main/.next-release/static/linked.js").exists(), "Old static retention follows a symlink outside its source tree")
        self.assert_no_service_mutation()

class CapacityBoundaryTests(unittest.TestCase):
    def forecast(self, available=308, anonymous=230, pressure=0, headroom="unlimited"):
        with patch.object(release, "probe", return_value={"availableMiB": available, "sliceHeadroomMiB": headroom, "pressureAvg10": pressure}), patch.object(release, "prop", return_value="101"), patch.object(Path, "read_text", return_value="Pss_Anon: " + str(anonymous * 1024) + " kB\n"):
            return release.forecast(["main", "affiliate"])

    def test_forecast_768_is_not_lowered(self):
        with self.assertRaises(RuntimeError): self.forecast(anonymous=229)
        self.assertEqual(self.forecast()["requiredMiB"], 768)

    def test_pressure_and_cgroup_fail_closed(self):
        with self.assertRaises(RuntimeError): self.forecast(pressure=1)
        with self.assertRaises(RuntimeError): self.forecast(available=1000, headroom=307)

    def test_actual_capacity_failure_is_not_bypassed(self):
        with patch.object(release, "probe", return_value={"passed": False, "requiredMiB": 704}):
            with self.assertRaises(RuntimeError): release.gate()

class BoundedLauncherTests(unittest.TestCase):
    def launch(self, record):
        original = Path.read_text
        def state_text(path, *args, **kwargs):
            return json.dumps(record) if path.name == "transaction.json" else original(path, *args, **kwargs)
        with patch.object(Path, "read_text", state_text), patch("sys.argv", [str(CONTROLLER.with_name("launch.py")), "--revision", "a" * 40]), patch("subprocess.run") as call:
            runpy.run_path(str(CONTROLLER.with_name("launch.py")), run_name="__main__")
            return call

    def test_activation_hard_limit_releases_lock_before_recovery_timer(self):
        call = self.launch({"revision": "a" * 40, "status": "prepared", "apps": {"main": {}, "affiliate": {}}})
        args = call.call_args.args[0]
        self.assertIn("--property=RuntimeMaxSec=180s", args)
        self.assertIn("--property=TimeoutStopSec=10s", args)
        self.assertIn("--property=KillMode=control-group", args)
        self.assertIn("--property=MemorySwapMax=0", args)
        self.assertLess(180 + 10, 240)
        self.assertEqual(args[-1], "activate")
        self.assertTrue(call.call_args.kwargs["check"])

    def test_launcher_rejects_revision_or_app_set_drift(self):
        for record in [{"revision": "b" * 40, "status": "prepared", "apps": {"main": {}, "affiliate": {}}}, {"revision": "a" * 40, "status": "prepared", "apps": {"affiliate": {}}}]:
            with self.subTest(record=record), self.assertRaises(RuntimeError): self.launch(record)

class HealthFingerprintTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.artifacts = {app: {"buildId": "fixture-" + app, "distDir": ".next-release"} for app in ("main", "affiliate")}
        self.body = '<link rel="canonical" href="https://example.invalid/current"/>new selected content fixture-main fixture-affiliate'
        self.ledger = {app + "Checks": [{"path": "/current", "host": release.HOSTS[app][0], "markers": ["new selected content"], "negativeMarkers": ["unsafe-old-shortcut"], "canonical": "https://example.invalid/current"}] for app in ("main", "affiliate")}
        (self.root / "release-urls.json").write_text(json.dumps(self.ledger))
        for app in ("main", "affiliate"):
            runtime = self.root / app / "apps" / app
            (runtime / ".next-release").mkdir(parents=True)
            (runtime / "server.js").write_text('{"distDir":"./.next-release"}')
            (runtime / ".next-release/BUILD_ID").write_text("fixture-" + app)
        for item in [patch.object(release, "HERE", self.root), patch.object(release, "ARTIFACTS", self.artifacts), patch.object(release, "prop", side_effect=lambda app, name: str(self.root / app)), patch.object(release, "get", side_effect=lambda app, path="/", host=None: ("<loc>https://example.invalid/current</loc>" if path == "/sitemap.xml" else self.body, {}))]:
            item.start(); self.addCleanup(item.stop)

    def test_both_runtime_identities_and_retained_host_sitemaps_are_checked(self):
        for app in ("main", "affiliate"):
            result = release.verify(app)
            self.assertEqual(result["buildId"], "fixture-" + app)
            self.assertEqual(result["criticalPages"], 1)
            self.assertEqual(result["hostSitemaps"], len(release.HOSTS[app]))

    def test_negative_marker_blocks_old_shortcut_for_both_apps(self):
        self.body += " unsafe-old-shortcut"
        for app in ("main", "affiliate"):
            with self.subTest(app=app), self.assertRaisesRegex(RuntimeError, "Forbidden"): release.verify(app)

    def test_wrong_build_id_fails_before_http_acceptance(self):
        (self.root / "main/apps/main/.next-release/BUILD_ID").write_text("stale")
        with self.assertRaisesRegex(RuntimeError, "build identity"): release.verify("main")

if __name__ == "__main__":
    unittest.main()
