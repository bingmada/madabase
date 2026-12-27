"""Offline simulations. Even a failing test may not post to an external endpoint."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from contextlib import redirect_stdout
from io import StringIO

import search_release as sr


@patch.object(sr.time, "sleep", lambda _: None)
class TransportTests(unittest.TestCase):
    @patch.object(sr.subprocess, "run")
    def test_retry_timed_out_public_get_only(self, run):
        run.side_effect = [
            sr.subprocess.CompletedProcess([], 28, b"partial"),
            sr.subprocess.CompletedProcess([], 0, b"HTTP/2 200\r\n\r\nhtml\n200"),
        ]
        self.assertEqual(sr.request("https://madabase.com/", inspect_headers=True), (200, b"html"))
        self.assertEqual(run.call_count, 2)

    @patch.object(sr.subprocess, "run")
    def test_post_timeout_is_never_retried(self, run):
        run.return_value = sr.subprocess.CompletedProcess([], 28, b"")
        with self.assertRaisesRegex(ValueError, "curl error 28"):
            sr.request(sr.ENDPOINT, {"host": "madabase.com"})
        self.assertEqual(run.call_count, 1)
        self.assertNotIn("--retry", run.call_args[0][0])

    @patch.object(sr.subprocess, "run")
    def test_persistent_get_timeout_is_reported(self, run):
        run.return_value = sr.subprocess.CompletedProcess([], 28, b"")
        with self.assertRaisesRegex(sr.InterruptedRead, "curl error 28"):
            sr.request("https://madabase.com/")
        self.assertEqual(run.call_count, 4)

    @patch.object(sr.subprocess, "run")
    def test_http_error_on_post_cannot_trigger_a_read_retry(self, run):
        run.return_value = sr.subprocess.CompletedProcess([], 0, b"gateway unavailable\n503")
        self.assertEqual(sr.request(sr.ENDPOINT, {"host": "madabase.com"})[0], 503)
        self.assertEqual(run.call_count, 1)

    @patch.object(sr.subprocess, "run")
    def test_failed_public_gateway_is_a_read_failure(self, run):
        run.return_value = sr.subprocess.CompletedProcess([], 0, b"gateway unavailable\n503")
        with self.assertRaisesRegex(sr.InterruptedRead, "HTTP 503"):
            sr.request("https://madabase.com/example")
        self.assertEqual(run.call_count, 4)

    @patch.object(sr.subprocess, "run")
    def test_robots_block_remains_final(self, run):
        run.return_value = sr.subprocess.CompletedProcess([], 0, b"HTTP/2 200\r\nx-robots-tag: noindex\r\n\r\nhtml\n200")
        with self.assertRaisesRegex(ValueError, "indexing disabled"):
            sr.request("https://madabase.com/", inspect_headers=True)
        self.assertEqual(run.call_count, 1)


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.out = self.folder / "search"
        self.host = "network.madabase.com"
        self.home = "https://" + self.host + "/"
        self.rev = "a" * 40
        self.builds = {"main":"main-id","affiliate":"aff-id"}
        self.prod = dict(revision=self.rev, serverHeadVerified=True, packageDigestsVerified=True,
                         activatedAt="2026-12-23T18:00:00+08:00",
                         builds={k:{"buildId":v,"sha256":"f"*64} for k,v in self.builds.items()},
                         origin={"status":"origin-verified","currentPointersVerified":True},
                         public={"failed":0})
        self.qa = dict(mode="public",failed=0,failures=[],checked=10,buildIds=self.builds)
        sr.save(self.folder / "production-receipt.json",self.prod)
        sr.save(self.folder / "public-acceptance.json",self.qa)
        sr.save(self.folder / "artifact.json",{"artifacts":self.prod["builds"]})
        sr.save(self.out / "candidates.json",{"buildIds":self.builds,"urls":[self.home]})
        fake = patch.object(sr,"request",side_effect=self.response)
        fake.start()
        self.addCleanup(fake.stop)
        keys = patch.object(sr,"key_for",return_value=("test-key","https://network.madabase.com/test-key.txt"))
        keys.start()
        self.addCleanup(keys.stop)
        self.calls = []
        self.outcome = 200
        self.live = True
        self.index = True
        self.member = True

    def response(self,url,payload=None,**kw):
        if payload:
            self.calls.append(payload)
            self.assertEqual(url,sr.ENDPOINT)
            self.assertEqual(payload["host"],self.host)
            self.assertEqual(payload["urlList"],[self.home])
            if self.outcome is None:
                raise ValueError("timeout")
            return self.outcome,b""
        if url.endswith("sitemap.xml"):
            target=self.home if self.member else self.home+"unrelated"
            return 200,f"<urlset><url><loc>{target}</loc></url></urlset>".encode()
        build = "main-id" if url=="https://madabase.com/" else "aff-id"
        if not self.live:
            build="different"
        extra='<meta name="robots" content="noindex">' if not self.index else ""
        return 200,f'<link rel="canonical" href="{url}">{extra}{build}'.encode()

    def run_job(self,mode="watch"):
        with redirect_stdout(StringIO()):
            return sr.process(self.folder,mode)

    def test_stage_scope(self):
        def page(u):
            return dict(references=[[None,u]],meta=[],status=200,pageContent="v1")
        old={self.home:page(self.home)}
        stable=self.home+"stable"
        old[stable]=page(stable)
        new={**old, self.home:dict(page(self.home),pageContent="v2"),
             self.home+"hidden":dict(page(self.home+"hidden"),robots="noindex"),
             self.home+"alias":page(self.home),self.home+"?test":page(self.home),
             self.home+"new":page(self.home+"new")}
        staged=sr.stage(self.folder,old,new)
        self.assertEqual(staged["urls"],[self.home,self.home+"new"])
        self.assertFalse(self.calls)

    def test_no_writes_from_failed_qa(self):
        sr.save(self.folder / "public-acceptance.json",dict(self.qa,failed=1))
        with self.assertRaises(ValueError):
            self.run_job()
        self.assertFalse(self.calls)

    def test_bad_build(self):
        self.live=False
        with self.assertRaises(ValueError):
            self.run_job()
        self.assertFalse(self.calls)

    def test_noindex(self):
        self.index=False
        with self.assertRaises(ValueError):
            self.run_job()
        self.assertFalse(self.calls)

    def test_other_host_rejected(self):
        for u in ["https://tools.madabase.com/", "http://madabase.com/","https://madabase.com/?q=a",
                  "https://madabase.com@other.example/", "https://madabase.com/../"]:
            with self.assertRaises(ValueError):
                sr.normalize(u)

    def test_missing_sitemap_membership(self):
        self.member=False
        with self.assertRaises(ValueError):
            self.run_job()
        self.assertFalse(self.calls)

    def test_receipts_and_replay(self):
        self.assertFalse(self.run_job())
        plan = sr.read(self.out / "plan.json")
        for kind,host,url in sr.google_jobs(plan):
            sr.google_record(self.folder,plan,kind,host,"claim")
            with self.assertRaises(ValueError):
                sr.google_record(self.folder,plan,kind,host,"claim")
            with self.assertRaises(ValueError):
                sr.google_record(self.folder,plan,kind,host,"confirm","URL is on Google")
            msg="Indexing requested. URL was added to a priority crawl queue." if kind=="homepage" else url+" Submitted today Success"
            sr.google_record(self.folder,plan,kind,host,"confirm",msg)
        self.assertTrue(self.run_job())
        self.assertTrue(self.run_job("publish"))
        self.assertEqual(len(self.calls),1)
        self.assertEqual(sr.read(self.out/"summary.json")["accepted"],dict(indexnow=1,sitemap=1,homepage=1))

    def test_explicit_quota_refusal_can_be_reclaimed_once_next_day(self):
        self.run_job()
        plan = sr.read(self.out / "plan.json")
        def record(action, *args):
            return sr.google_record(self.folder, plan, "homepage", self.host, action, *args)
        with patch.object(sr, "now", return_value="2026-12-27T02:45:00+00:00"):
            record("claim")
            first = record("block", self.home + " Quota Exceeded. Rejected.", "rejected")
            with self.assertRaises(ValueError):
                record("reclaim-quota")
        with patch.object(sr, "now", return_value="2026-12-28T03:00:00+00:00"):
            second = record("reclaim-quota")
            self.assertEqual(second["previousAttempts"], [first])
            self.assertNotIn("quotaResult", second)
            with self.assertRaises(ValueError):
                record("reclaim-quota")
            record("confirm", "Indexing requested. Added to priority crawl queue.")
            with self.assertRaises(ValueError):
                record("reclaim-quota")

    def test_unknown_or_stale_google_result_cannot_be_requeued(self):
        self.run_job()
        plan = sr.read(self.out / "plan.json")
        def record(action, *args):
            return sr.google_record(self.folder, plan, "homepage", self.host, action, *args)
        with patch.object(sr, "now", return_value="2026-12-27T02:45:00+00:00"):
            record("claim")
            with self.assertRaises(ValueError):
                record("block", "Timeout", "rejected")
            record("block", self.home + " Quota Exceeded elsewhere. No request sent.", "not-sent")
        with patch.object(sr, "now", return_value="2026-12-28T03:00:00+00:00"):
            with self.assertRaises(ValueError):
                sr.google_record(self.folder, dict(plan, revision="b"*40), "homepage", self.host, "reclaim-quota")
            record("reclaim-quota")
            record("block", "Unknown outcome")
        with patch.object(sr, "now", return_value="2026-12-29T03:00:00+00:00"):
            with self.assertRaises(ValueError):
                record("reclaim-quota")

    def test_unknown_outcome_never_replays(self):
        self.outcome=None
        for _ in range(2):
            with self.assertRaises(ValueError):
                self.run_job()
        self.assertEqual(len(self.calls),1)
        self.assertEqual(sr.read(self.out/f"indexnow-{self.host}.json")["status"],"unknown")

    def test_recheck_only_interrupted_url_and_verify_live_build(self):
        a, b = self.home+"a", self.home+"b"
        seen = []
        def flaky(item):
            seen.append(item)
            if item[0] == a and seen.count(item) == 1:
                raise sr.InterruptedRead("interrupted")
        with patch.object(sr, "check_page", side_effect=flaky):
            sr.check_group([a,b], "live")
        self.assertEqual(seen.count((a,"live")), 2)
        self.assertEqual(seen.count((b,"live")), 1)
        self.assertEqual(seen[-1], (self.home,"live"))

    def test_unavailable_or_invalid_page_keeps_batch_unsent(self):
        sr.plan_for(self.folder, self.prod, self.qa)
        for error, attempts in [(sr.InterruptedRead("interrupted"), 2),
                                (ValueError("noindex"), 1)]:
            with patch.object(sr, "check_page", side_effect=error) as check:
                with self.assertRaisesRegex(ValueError, str(error)):
                    sr.submit(self.folder, True)
                self.assertEqual(check.call_count, attempts)
                self.assertFalse(self.calls)
                self.assertFalse((self.out/f"indexnow-{self.host}.json").exists())

    def test_recovered_public_read_posts_once_across_two_runs(self):
        sr.plan_for(self.folder, self.prod, self.qa)
        with patch.object(sr, "check_page", side_effect=[sr.InterruptedRead("TLS"), self.home]) as check:
            sr.submit(self.folder, True)
            sr.submit(self.folder, True)
        self.assertEqual(check.call_count, 2)
        self.assertEqual(len(self.calls), 1)
        self.assertEqual(sr.read(self.out/f"indexnow-{self.host}.json")["http"], 200)

    def test_one_host_preflight_failure_does_not_block_the_next(self):
        other = "https://madabase.com/"
        sr.save(self.out / "candidates.json",dict(buildIds=self.builds,urls=[other,self.home]))
        with self.assertRaisesRegex(ValueError,"Sitemap mismatch for madabase.com"):
            self.run_job()
        self.assertEqual(len(self.calls),1)
        status=sr.read(self.out/"summary.json")
        self.assertEqual(status["accepted"]["indexnow"],1)
        self.assertIn(["indexnow","madabase.com","missing"],status["pending"])

    def test_pending_not_accepted(self):
        self.outcome=202
        with self.assertRaises(ValueError):
            self.run_job()
        self.assertFalse(self.run_job("check"))
        self.assertFalse(sr.read(self.out/"summary.json")["complete"])

    def test_stale_candidate(self):
        sr.save(self.out/"candidates.json",dict(buildIds={"main":"other"},urls=[self.home]))
        with self.assertRaises(ValueError):
            self.run_job()
        self.assertFalse(self.calls)

    def test_different_revision_cannot_reuse_receipts(self):
        self.run_job()
        sr.save(self.folder/"production-receipt.json",dict(self.prod,revision="b"*40))
        with self.assertRaises(ValueError):
            self.run_job()
        self.assertEqual(len(self.calls),1)

    def test_unchanged_release(self):
        sr.save(self.out/"candidates.json",dict(buildIds=self.builds,urls=[]))
        self.assertTrue(self.run_job())
        self.assertFalse(self.calls)

    def test_acceptance_triggers_notification_once_and_leaves_google_pending(self):
        path = self.folder / "production-receipt.json"
        path.unlink()
        with redirect_stdout(StringIO()):
            self.assertFalse(sr.accept_release(self.folder, self.prod))
            self.assertFalse(sr.accept_release(self.folder, self.prod))
        self.assertEqual(sr.read(path), self.prod)
        self.assertEqual(len(self.calls), 1)
        self.assertEqual(sr.read(self.out / "summary.json")["pending"],
                         [["sitemap", self.host, "missing"], ["homepage", self.host, "missing"]])

    def test_acceptance_rejects_bad_artifacts_and_immutable_receipt(self):
        with self.assertRaisesRegex(ValueError, "Cannot replace"):
            sr.accept_release(self.folder, dict(self.prod,revision="b"*40))
        path = self.folder / "production-receipt.json"
        path.unlink()
        self.prod["builds"]["main"]["sha256"] = "e"*64
        with self.assertRaisesRegex(ValueError, "artifacts differ"):
            sr.accept_release(self.folder, self.prod)
        self.assertFalse(path.exists())
        self.assertFalse(self.calls)

    def test_interrupted_acceptance_can_be_recovered_by_watch(self):
        path = self.folder / "production-receipt.json"
        path.unlink()
        self.live = False
        with self.assertRaisesRegex(ValueError, "Unexpected live build"):
            sr.accept_release(self.folder, self.prod)
        self.assertEqual(sr.read(path), self.prod)
        self.assertFalse(self.calls)
        self.live = True
        self.assertFalse(self.run_job())
        self.assertEqual(len(self.calls), 1)

    def test_older_gaps_are_reported_only(self):
        path = self.folder / "production-receipt.json"
        self.assertEqual(sr.earlier_gaps([path], self.folder), [])
        self.assertEqual(sr.earlier_gaps([path], self.folder / "later"), [self.folder.name])
        self.assertFalse(self.calls)
        self.assertFalse(self.run_job())
        self.assertEqual(sr.earlier_gaps([path], self.folder / "later"), [self.folder.name])
        self.assertEqual(len(self.calls), 1)


if __name__=="__main__":
    unittest.main()
