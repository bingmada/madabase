"""Track only the unchanged smart-home page for the current release.
Check both intermediate snapshots and the original unsent request before use.
"""
import argparse
import datetime as dt
import fcntl
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
import search_release as sr

CURRENT = "7092336fcda4b438c1f060a537e73c71322a3c4b"
INTERMEDIATE = "1a3c83a1b46bb89e6c7f7bd94026900caa471050"
PREVIOUS = "1e65dc8cf4714a8a523c2bd164dc21b93f8f31b6"
HOSTS = ("smarthome.madabase.com",)


def eligible(host, prior, fingerprints, when, current_jobs):
    url = f"https://{host}/"
    sr.require(host in HOSTS and url not in current_jobs, "Duplicate or unrelated homepage")
    sr.require(prior.get("revision") == PREVIOUS and prior.get("kind") == "homepage"
               and prior.get("url") == url and prior.get("status") == "blocked"
               and prior.get("quotaResult") == "not-sent" and url in prior["evidence"]
               and "Quota Exceeded" in prior["evidence"], "No verified unsent task")
    sr.require(fingerprints["public"] == fingerprints["current"] == fingerprints["previous"]
               and len(fingerprints["public"]) == 64, "Homepage changed")
    sr.require(when - dt.datetime.fromisoformat(prior["recordedAt"]) >= dt.timedelta(days=1),
               "Wait at least 24 hours")


def run(args):
    prod, qa = sr.verified_release(HERE)
    receipts = sorted(sr.RELEASES.glob("*/production-receipt.json"),
                      key=lambda p: sr.activated_at(sr.read(p)), reverse=True)
    old = HERE.parent / "quality-20261227"
    middle = HERE.parent / "stock-20261227"
    sr.require([p.parent for p in receipts[:3]] == [HERE, middle, old] and
               prod["revision"] == CURRENT and prod["priorRuntime"] == INTERMEDIATE
               and sr.verified_release(middle)[0]["revision"] == INTERMEDIATE
               and sr.verified_release(middle)[0]["priorRuntime"] == PREVIOUS
               and sr.verified_release(old)[0]["revision"] == PREVIOUS, "Release changed")
    current = sr.plan_for(HERE, prod, qa)
    public = sr.read(HERE / "public-content.json")
    sr.require(not public["failures"] and public["buildIds"] == qa["buildIds"]
               and public["checked"] == 1072, "Public content not verified")
    endpoint = "https://smarthome.madabase.com/"
    last = sr.read(middle / "public-content.json")["homes"][endpoint]
    sr.require(last["public"] == last["current"] == last["previous"] == public["homes"][endpoint]["current"] == public["homes"][endpoint]["public"], "Smart home changed")
    sr.require(endpoint not in current["urls"] and endpoint not in sr.read(middle / "search/plan.json")["urls"], "Existing notification plan")
    name = "gsc-homepage-smarthome.madabase.com.json"
    for ledger in (middle/"search", middle/"search/carried/search", HERE/"search"):
        sr.require(not (ledger / name).exists(), "Another claim or receipt exists")
    folder = HERE / "search" / "carried"
    if args.action == "check":
        for host in HOSTS:
            path = folder / "search" / f"gsc-homepage-{host}.json"
            print(host, sr.read(path)["status"] if path.exists() else "not claimed")
        return
    host = args.host
    sr.require(host in HOSTS, "Specify one carried homepage")
    url = f"https://{host}/"
    prior = sr.read(old / "search" / f"gsc-homepage-{host}.json")
    sr.require(url in sr.read(old / "search/plan.json")["urls"], "No prior job")
    eligible(host, prior, public["homes"][url], dt.datetime.fromisoformat(sr.now()), current["urls"])
    sr.require(not (HERE / "search" / f"gsc-homepage-{host}.json").exists(), "Duplicate receipt")
    # Only a ledger for this exact URL. This directory has no IndexNow plan.
    job = dict(revision=CURRENT, hosts=[host], urls=[url])
    if args.action == "claim":
        # No second claim. If interrupted, retain the first claim as unresolved.
        sr.require(not (folder / "search" / f"gsc-homepage-{host}.json").exists(), "Already claimed")
        sr.live_guard(qa, sr.HOSTS)
    else:
        sr.require(url in args.evidence, "Record the exact URL")
    result = sr.google_record(folder, job, "homepage", host, args.action, args.evidence, args.quota_result)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("check", "claim", "confirm", "block"))
    parser.add_argument("--host", choices=HOSTS)
    parser.add_argument("--evidence", default="")
    parser.add_argument("--quota-result", choices=("rejected","not-sent"))
    with (HERE / "artifact.json").open() as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        run(parser.parse_args())
