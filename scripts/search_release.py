"""Madabase post-release search notifications. Run locally, never during build."""
import argparse
import datetime as dt
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib.parse import urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
RELEASES = ROOT / "scripts/releases"
HOSTS = ("madabase.com", "network.madabase.com", "smarthome.madabase.com",
         "homeoffice.madabase.com", "baby.madabase.com", "pets.madabase.com")
ENDPOINT = "https://api.indexnow.org/indexnow"


def require(ok, why):
    if not ok:
        raise ValueError(why)


def read(path):
    return json.loads(path.read_text())


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, path)


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def normalize(url):
    u = urlsplit(url)
    require(u.scheme == "https" and u.netloc in HOSTS and not u.query and not u.fragment
            and re.fullmatch(r"/[a-z0-9_/-]*", u.path or "/") and "//" not in u.path,
            "Unexpected discovery URL: " + url)
    return "https://" + u.netloc + (u.path or "/")


class InterruptedRead(ValueError):
    """Only a transient failure fetching a public resource, never a submission."""


def request(url, payload=None, *, inspect_headers=False):
    # Retry only read-only preflights. POST timeouts are recorded for reconciliation.
    if payload is not None:
        require(url == ENDPOINT, "Unexpected submission endpoint")
    else:
        require(urlsplit(url).netloc in HOSTS and url.startswith("https://"), "Unexpected origin")
    cmd = ["curl", "-q", "--proto", "=https", "--max-time", "35", "--silent",
           "--show-error", "--compressed", "--user-agent", "Madabase-release-verification/1.0",
           "--write-out", "\n%{http_code}"]
    if payload is None:
        cmd += ["--connect-timeout", "12"]
        if inspect_headers:
            cmd += ["--include"]
    else:
        cmd += ["-H", "Content-Type: application/json; charset=utf-8", "--data-binary", "@-"]
    # A stream to stdout cannot be rewound. Never combine a partial response
    # with the HTML and canonical from a successful retry.
    attempts = 4 if payload is None else 1
    for attempt in range(attempts):
        p = subprocess.run(cmd + [url], capture_output=True,
                           input=json.dumps(payload).encode() if payload is not None else None)
        transient = p.returncode in (6, 7, 16, 18, 28, 35, 52, 55, 56, 92)
        if p.returncode == 0:
            transient = p.stdout.rsplit(b"\n", 1)[-1] in (b"408", b"500", b"502", b"503", b"504")
        if not transient or attempt + 1 == attempts:
            break
        print(urlsplit(url).netloc, "retrying interrupted GET", attempt + 1, flush=True)
        time.sleep(2 ** attempt)
    if payload is None and transient:
        reason = f"curl error {p.returncode}" if p.returncode else "HTTP " + p.stdout.rsplit(b"\n", 1)[-1].decode()
        raise InterruptedRead(f"{reason} for {url}")
    require(p.returncode == 0, f"curl error {p.returncode} for {urlsplit(url).netloc}")
    body, status = p.stdout.rsplit(b"\n", 1)
    if inspect_headers:
        while body.startswith(b"HTTP/"):
            head, delim, body = body.partition(b"\r\n\r\n")
            require(delim, "Invalid headers")
            require(not re.search(br"^x-robots-tag:.*\b(noindex|none)\b", head, re.I | re.M),
                    "Search indexing disabled by header: " + url)
    return int(status), body


def get(url):
    status, body = request(url)
    require(status == 200, f"GET {urlsplit(url).netloc} returned {status}")
    return body


def key_for(host):
    folder = ROOT / "apps" / ("main" if host == HOSTS[0] else "affiliate") / "public"
    keys = [p.stem for p in folder.glob("*.txt") if re.fullmatch("[a-zA-Z0-9-]{8,128}", p.stem)
            and p.read_text().strip() == p.stem]
    require(len(keys) == 1, "Expected one published IndexNow ownership file")
    key = keys[0]
    location = "https://" + host + "/" + key + ".txt"
    require(get(location).decode().strip() == key, f"Ownership mismatch for {host}")
    return key, location


def sitemap(host):
    raw = get(f"https://{host}/sitemap.xml")
    root = ElementTree.fromstring(raw)
    require(root.tag.split("}")[-1] == "urlset", f"Unexpected sitemap for {host}")
    urls = {normalize(e.text.strip()) for e in root.findall("{*}url/{*}loc")}
    require(urls and all(urlsplit(u).netloc == host for u in urls), f"Sitemap mismatch for {host}")
    return urls


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.blocked = False

    def handle_starttag(self, tag, attributes):
        a = dict(attributes)
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical.append(normalize(a["href"]))
        if tag == "meta" and a.get("name", "").lower() in ("robots", "googlebot", "bingbot"):
            self.blocked |= bool(re.search(r"\b(noindex|none)\b", a.get("content", ""), re.I))


def check_page(item):
    url, expected = item
    status, raw = request(url, inspect_headers=True)
    require(status == 200, "Page unavailable: " + url)
    body = raw.decode()
    p = Metadata()
    p.feed(body)
    require(p.canonical == [url] and not p.blocked, f"Check canonical or robots for {url}")
    require(expected and expected in body, "Unexpected live build at " + url)
    return url


def check_group(urls, expected):
    """Revisit isolated transport failures after the rest of a batch has passed."""
    def first_pass(item):
        try:
            check_page(item)
        except InterruptedRead:
            return item
        return None

    pending = []
    with ThreadPoolExecutor(max_workers=3) as pool:
        for item in pool.map(first_pass, [(u, expected) for u in urls]):
            if item:
                pending.append(item)
                if len(pending) > 8:
                    raise InterruptedRead(f"Too many interrupted reads on {urlsplit(item[0]).netloc}")
    if pending:
        host = urlsplit(pending[0][0]).netloc
        print(host, "rechecking interrupted public reads", len(pending), flush=True)
        for item in pending:
            check_page(item)
        # Confirm the deployment is still current after a delayed pass.
        if not any(u == f"https://{host}/" for u, _ in pending):
            check_page((f"https://{host}/", expected))


def verified_release(folder, prod=None):
    if prod is None:
        prod = read(folder / "production-receipt.json")
    qa = read(folder / "public-acceptance.json")
    require(re.fullmatch("[0-9a-f]{40}", prod["revision"]), "Bad revision")
    require(prod.get("serverHeadVerified") is True and prod.get("packageDigestsVerified") is True
            and prod["origin"].get("currentPointersVerified") is True, "Incomplete release evidence")
    require(prod["origin"]["status"] == "origin-verified" and qa["mode"] == "public"
            and qa["failed"] == 0 and not qa["failures"] and qa["checked"] > 0
            and prod["public"]["failed"] == 0, "Release has not passed production checks")
    require({k: v["buildId"] for k,v in prod["builds"].items()} == qa["buildIds"],
            "Build ID mismatch")
    return prod, qa


def activated_at(prod):
    timestamp = dt.datetime.fromisoformat(prod["activatedAt"].replace("Z", "+00:00"))
    require(timestamp.tzinfo is not None, "Include a time zone in activatedAt")
    return timestamp


def accept_release(folder, prod):
    """Persist the deployment before the first network call so watch can recover."""
    verified_release(folder, prod)
    activated_at(prod)
    actual = read(folder / "artifact.json")["artifacts"]
    require(set(prod["builds"]) == set(actual) == {"main", "affiliate"} and all(
        actual[k]["buildId"] == b["buildId"] and actual[k]["sha256"] == b["sha256"]
        for k, b in prod["builds"].items()), "Release artifacts differ from production")
    path = folder / "production-receipt.json"
    if path.exists():
        require(read(path) == prod, "Cannot replace an existing production receipt")
    else:
        save(path, prod)
    try:
        return process(folder, "publish")
    finally:
        # Acceptance is durable even when a search endpoint is unavailable.
        # Only the new managed runtime branches participate in automatic rotation.
        if prod.get("branch") == "runtime/" + folder.name:
            try:
                subprocess.run([sys.executable, str(ROOT / "scripts/runtime_release.py"),
                                "retain", folder.name, "--apply"], check=True)
            except (OSError, subprocess.CalledProcessError) as exc:
                print("Runtime retention pending. Inspect npm run release:retain before retrying.",
                      exc, file=sys.stderr)


def earlier_gaps(paths, current):
    # A fast follow-up deployment must not silently bury unfinished notifications.
    # Never send against an older build. Report it for reconciliation only.
    gaps = []
    for path in paths:
        out = path.parent / "search"
        if path.parent == current or not out.is_dir():
            continue
        try:
            plan = read(out / "plan.json")
            if plan["revision"] == read(path)["revision"] and summary(path.parent, plan)["complete"]:
                continue
        except (OSError, ValueError, KeyError):
            pass
        gaps.append(path.parent.name)
    return sorted(gaps)


def submit(folder, send=False):
    prod, qa = verified_release(folder)
    out = folder / "search"
    plan = read(out / "plan.json")
    require(plan["revision"] == prod["revision"], "Plan belongs to another release")
    urls = sorted(set(normalize(u) for u in plan["urls"]))
    require(len(urls) == len(plan["urls"]), "Duplicate URLs")
    jobs = {h: [u for u in urls if urlsplit(u).netloc == h] for h in HOSTS}
    failures = []
    for host, group in jobs.items():
        if not group:
            continue
        receipt = out / ("indexnow-" + host + ".json")
        require(len(group) <= 10000, "Split a larger batch before submission")
        if receipt.exists():
            prior = read(receipt)
            require(prior["revision"] == prod["revision"] and prior["urls"] == group, "Batch mismatch")
            print(host, "preserved", prior["status"], flush=True)
            continue
        try:
            require(set(group) <= sitemap(host), "Outside live sitemap: " + host)
            key, location = key_for(host)
            expected = qa["buildIds"]["main" if host == HOSTS[0] else "affiliate"]
            check_group(group, expected)
            print(host, len(group), "preflight passed", flush=True)
            if not send:
                continue
            row = dict(revision=prod["revision"], host=host, urls=group, endpoint=ENDPOINT,
                       status="unknown", startedAt=now(), ownershipVerified=True)
            save(receipt, row)
            status, _ = request(ENDPOINT, dict(host=host, key=key, keyLocation=location, urlList=group))
            row.update(http=status, finishedAt=now(), status={200:"accepted",202:"pending"}.get(status,"rejected"))
            save(receipt, row)
            print(host, status, row["status"], flush=True)
        except (ValueError, OSError, ElementTree.ParseError) as exc:
            print(host, "notification incomplete:", str(exc), flush=True)
            failures.append(f"{host}: {exc}")
    if failures:
        raise ValueError("; ".join(failures))
    if send:
        require(all(read(out / ("indexnow-" + h + ".json"))["status"] == "accepted"
                    for h, group in jobs.items() if group), "Unverified IndexNow receipts")


def fingerprint(row):
    keys = ["title", "meta", "references", "script", "h1", "links", "merchants", "pageContent"]
    raw = json.dumps([row.get(k) for k in keys], sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(raw.encode()).hexdigest()


def eligible(url, row):
    refs = [target for language, target in row["references"] if language is None]
    flags = [row.get("robots") or ""] + [v for k, v in row["meta"]
                                       if k in ("robots", "googlebot", "bingbot")]
    return (row["status"] == 200 and len(refs) == 1 and normalize(refs[0]) == url
            and not re.search(r"\b(noindex|none)\b", " ".join(flags), re.I))


def stage(folder, old, new, extra=()):
    """Local-only. Bind the change list to the artifacts, never send from a build."""
    ids = {k: v["buildId"] for k, v in read(folder / "artifact.json")["artifacts"].items()}
    require(old and new, "Empty page comparison")
    changed = set()
    for raw, row in new.items():
        if urlsplit(raw).query or urlsplit(raw).fragment:
            continue
        url = normalize(raw)
        if not eligible(url, row):
            continue
        before = old.get(raw)
        if before:
            require(("pageContent" in before) == ("pageContent" in row),
                    "Generate both snapshots with the same comparator")
        if (not before or not eligible(url, before) or fingerprint(row) != fingerprint(before)
                or url in extra):
            changed.add(url)
    require(set(extra) <= changed, "Extra links must be canonical and verified")
    draft = {"buildIds": ids, "urls": sorted(changed)}
    destination = folder / "search/candidates.json"
    if (folder / "search/plan.json").exists():
        require(read(destination) == draft, "Release already has a submission plan")
    else:
        save(destination, draft)
    return draft


def live_guard(qa, hosts):
    """Detect unmatched deployments even if the local receipt has not arrived."""
    def guard(host):
        build = qa["buildIds"]["main" if host == HOSTS[0] else "affiliate"]
        check_page(("https://" + host + "/", build))
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(guard, hosts))


def plan_for(folder, prod, qa):
    path = folder / "search/plan.json"
    draft = read(folder / "search/candidates.json")
    require(draft["buildIds"] == qa["buildIds"], "Candidates do not match the release")
    urls = sorted({normalize(u) for u in draft["urls"]})
    require(len(urls) == len(draft["urls"]), "Duplicate candidate")
    hosts = [h for h in HOSTS if any(urlsplit(u).netloc == h for u in urls)]
    if path.exists():
        plan = read(path)
        require(plan["revision"] == prod["revision"] and plan["urls"] == urls and
                set(plan["hosts"]) == set(hosts), "Immutable submission plan mismatch")
        return plan
    require(not list(path.parent.glob("indexnow-*.json")) and not list(path.parent.glob("gsc-*.json")),
            "Do not reuse an earlier receipt directory")
    plan = dict(revision=prod["revision"], previous=prod.get("priorRuntime"), urls=urls,
                hosts=hosts, preparedAt=now())
    save(path, plan)
    return plan


def google_jobs(plan):
    for host in plan["hosts"]:
        home = "https://" + host + "/"
        yield "sitemap", host, home + "sitemap.xml"
        if home in plan["urls"]:
            yield "homepage", host, home


def google_record(folder, plan, kind, host, action, evidence="", quota_result=None):
    target = next((url for k, h, url in google_jobs(plan) if (k, h) == (kind, host)), None)
    require(target, "No such Google job")
    path = folder / "search" / f"gsc-{kind}-{host}.json"
    row = dict(revision=plan["revision"], url=target, kind=kind)
    if quota_result is not None:
        require(action == "block" and kind == "homepage" and target in evidence
                and "Quota Exceeded" in evidence and quota_result in ("rejected","not-sent"),
                "Only document explicit daily quota failures or requests never sent")
    if action == "reclaim-quota":
        prior = read(path)
        require(kind == "homepage" and all(prior.get(k) == v for k,v in row.items())
                and prior.get("status") == "blocked"
                and prior.get("quotaResult") in ("rejected","not-sent")
                and target in prior.get("evidence","") and "Quota Exceeded" in prior["evidence"],
                "Only a confirmed quota rejection or an unsent request is eligible")
        last = dt.datetime.fromisoformat(prior["recordedAt"])
        start = now()
        require(last.tzinfo is not None and dt.datetime.fromisoformat(start) - last >= dt.timedelta(days=1),
                "Wait at least a day after recording the quota limit")
        history = prior.pop("previousAttempts", [])
        row.update(status="in_progress", startedAt=start, previousAttempts=[*history,prior])
    elif action == "claim":
        require(not path.exists(), "Already claimed. Reconcile existing receipt before proceeding.")
        row.update(status="in_progress", startedAt=now())
    else:
        prior = read(path)
        require(all(prior[k] == v for k,v in row.items()) and prior["status"] in ("in_progress","blocked"),
                "Different or already confirmed job")
        require(evidence.strip(), "Supply the actual GSC confirmation")
        row.update(prior)
        if action == "confirm":
            if kind == "sitemap":
                require("Success" in evidence and target in evidence and "Submitted" in evidence,
                        "Missing sitemap submission and read-back")
            else:
                require("Indexing requested" in evidence and "priority crawl queue" in evidence,
                        "An existing indexed status is not a new crawl receipt")
        row.update(status="confirmed" if action=="confirm" else "blocked",
                   evidence=evidence, recordedAt=now())
        row.pop("quotaResult", None)
        if quota_result is not None:
            row["quotaResult"] = quota_result
    save(path, row)
    return row


def summary(folder, plan):
    out = folder / "search"
    pending = []
    counts = {"indexnow":0, "sitemap":0, "homepage":0}
    for host in plan["hosts"]:
        path = out / f"indexnow-{host}.json"
        urls = [u for u in plan["urls"] if urlsplit(u).netloc == host]
        item = read(path) if path.exists() else {}
        if (item.get("revision")==plan["revision"] and item.get("host")==host
                and item.get("endpoint")==ENDPOINT and item.get("ownershipVerified")
                and item.get("urls")==urls and item.get("http")==200 and item.get("status")=="accepted"):
            counts["indexnow"] += len(urls)
        else:
            pending.append(["indexnow",host,item.get("status","missing")])
    for kind,host,url in google_jobs(plan):
        path = out / f"gsc-{kind}-{host}.json"
        item = read(path) if path.exists() else {}
        if (item.get("revision")==plan["revision"] and item.get("kind")==kind and
                item.get("url")==url and item.get("status")=="confirmed" and item.get("evidence")):
            counts[kind] += 1
        else:
            pending.append([kind,host,item.get("status","missing")])
    return dict(revision=plan["revision"],complete=not pending,accepted=counts,
                submittedUrls=len(plan["urls"]),pending=pending)


def process(folder, mode):
    prod,qa = verified_release(folder)
    if mode in ("watch", "publish"):
        live_guard(qa, HOSTS)
    plan = plan_for(folder, prod, qa)
    result = summary(folder,plan)
    if mode in ("watch","publish") and not result["complete"]:
        try:
            submit(folder, True)
        finally:
            result = summary(folder,plan)
            save(folder / "search/summary.json",result)
    path = folder / "search/summary.json"
    if not path.exists() or read(path)!=result:
        save(path, result)
    print(folder.name, json.dumps(result,ensure_ascii=False))
    return result["complete"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action",choices=["accept","stage","watch","publish","check","claim","confirm","block","reclaim-quota"])
    parser.add_argument("release",nargs="?")
    parser.add_argument("--receipt",type=Path,help="Verified production receipt for accept (default: stdin)")
    parser.add_argument("--before",type=Path)
    parser.add_argument("--after",type=Path)
    parser.add_argument("--also",action="append",default=[])
    parser.add_argument("--kind",choices=("sitemap","homepage"))
    parser.add_argument("--host",choices=HOSTS)
    parser.add_argument("--evidence",default="")
    parser.add_argument("--quota-result",choices=("rejected","not-sent"))
    args = parser.parse_args()
    require(not args.quota_result or args.action == "block", "Quota result applies to block only")
    gaps = []
    if args.action == "watch":
        require(not args.release,"Watch automatically selects the latest verified deployment")
        folders = list(RELEASES.glob("*/production-receipt.json"))
        require(folders, "No production receipt in this workspace")
        folder = max(folders,key=lambda p:activated_at(read(p))).parent
        gaps = earlier_gaps(folders, folder)
        if gaps:
            print("Earlier releases need receipt reconciliation (no resubmission):",
                  ", ".join(gaps), file=sys.stderr)
    else:
        require(args.release and re.fullmatch("[a-zA-Z0-9_-]+",args.release), "Expected a release directory name")
        folder = RELEASES / args.release
    require(folder.is_dir() and folder.resolve().parent==RELEASES.resolve(),"Invalid release folder")
    # One local worker at a time, including the time spent sending to IndexNow.
    with (folder/"artifact.json").open() as lock:
        fcntl.flock(lock,fcntl.LOCK_EX | fcntl.LOCK_NB)
        if args.action == "accept":
            require(args.receipt or not sys.stdin.isatty(), "Provide --receipt or pipe the verified receipt")
            prod = read(args.receipt) if args.receipt else json.load(sys.stdin)
            if not accept_release(folder, prod):
                return 2
        elif args.action == "stage":
            require(args.before and args.after, "Need both local HTML snapshots")
            result=stage(folder,read(args.before),read(args.after),args.also)
            print("Staged",len(result["urls"]),"URLs. No network writes.")
        elif args.action in ("claim","confirm","block","reclaim-quota"):
            prod,qa=verified_release(folder)
            plan=plan_for(folder,prod,qa)
            require(args.host and args.kind, "Need --host and --kind")
            if args.action=="reclaim-quota":
                current=max(RELEASES.glob("*/production-receipt.json"), key=lambda p:activated_at(read(p)))
                require(current.parent == folder, "Do not reopen a superseded release")
            if args.action in ("claim","reclaim-quota"):
                live_guard(qa,[args.host])
            print(json.dumps(google_record(folder,plan,args.kind,args.host,args.action,args.evidence,args.quota_result)))
            save(folder / "search/summary.json",summary(folder,plan))
        elif not process(folder,args.action) or gaps:
            return 2
    return 0


if __name__=="__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError, ElementTree.ParseError) as exc:
        print("Search notification incomplete:",exc,file=sys.stderr)
        sys.exit(1)
