"""Verify every approved product against both the prior site and the local build."""
import json
from collections import Counter
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

here = Path(__file__).resolve().parent
repo = here.parents[2]
def load(path):
    return json.loads((repo / path).read_text())

active = load("apps/shared/setups/active.json")
checks = load("scripts/scenarios/detail-review.json")
reviewed = {r["asin"]: r for r in checks}
tags = load("apps/affiliate/config/amazon-associates.json")["trackingIds"]
prior = set(load(here / "previous-asins.json"))
seen = set()
sites = Counter()
assert active["through"] == 10 and not active.get("preview") and len(active["cases"]) == 100
assert len(reviewed) == len(checks) == 200 and len(prior) == 453
for case in active["cases"]:
    site = case["site"]
    assert len(case["options"]) == 2
    for product in case["options"]:
        asin = product["asin"]
        assert asin not in seen and asin not in prior, asin
        row = reviewed[asin]
        assert row["site"] == site and row["model"] == product["name"] and row["checkedOn"] == product["verified"]
        assert row["matched"] is True and row["availabilityNotice"] is False
        url = urlsplit(product["url"])
        assert url.scheme == "https" and url.netloc == "www.amazon.com" and url.path == "/dp/" + asin
        assert parse_qs(url.query, keep_blank_values=True)["tag"] == [tags[site]]
        seen.add(asin)
        sites[site] += 1
assert sites == {s:40 for s in tags} and seen == set(reviewed)
print("Amazon US: 200 reviewed, 0 reused,", len(prior | seen), "unique US destinations")
