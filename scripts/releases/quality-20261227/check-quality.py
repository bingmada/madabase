"""Offline gate. Source records and locally signed-off runtime evidence must agree."""
from pathlib import Path
import json,re
here=Path(__file__).resolve().parent
def read(name):return json.loads((here/(name+'.json')).read_text())
art=read("artifact")["artifacts"]
ids={k:v["buildId"] for k,v in art.items()}
audit=read("catalog-parity")
records=read('us-link-review')
expected={r["asin"] for r in records}
assert len(records)==len(expected)==len({r["original"] for r in records})==656
assert {r["original"]:r["asin"] for r in records if r["original"]!=r["asin"]}==read("substitutions")
assert all(r["placements"]>0 and re.fullmatch("[A-Z0-9]{10}",r["asin"]) for r in records)
assert sum(r["placements"]for r in records)==audit["placements"]==sum(audit["byId"].values())
assert len(read('purchase-digests'))==audit['urlsChecked']
root=here.parents[2]
blocks=json.loads((root/'apps/affiliate/config/amazon-offer-blocks.json').read_text())["blocks"]
assert not (expected & {r["asin"]for r in blocks})
options=[o for item in json.loads((root/'apps/shared/setups/active.json').read_text())['cases']for o in item['options']]
assert len(options)==len({o['asin'] for o in options})==200
assert set(o["asin"] for o in options)<=expected
articles=read('article-decisions')
assert len(articles)==len({r['url'] for r in articles})==250
assert {r["url"]:r["target"] for r in articles if r["action"]=="merge"}==read("new-moves")
assert all(a['current']<.5 for a in articles) and not audit['currentOver50']
assert read("local-topics")["edits"]==250 and read("local-topics")["secondPass"]==81
assert ids==read("local-acceptance")["buildIds"]==read("search/candidates")["buildIds"]
assert not read('local-purchases')['failed'] and read('local-purchases')['asins']==656
assert read('local-purchases')['buildIds']==ids and read('local-purchases')['placements']==audit['placements']
assert ids==read('local-interaction')['buildIds']
assert read('local-interaction')['passed']
assert not read('seo-parity')['changes']
assert read('local-rooms')['passed'] and read('local-api-acceptance')['passed']
assert not any(read(name)['failed'] for name in ['local-topics','local-studio','local-acceptance','local-field'])
print('Checked 656 US destinations, 250 article decisions, setup links, block list and build-specific acceptance results.')
