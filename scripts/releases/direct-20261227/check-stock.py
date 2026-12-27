"""Verify that the stock review, production comparison and local acceptance use the same destinations."""
import json
from pathlib import Path
from collections import Counter

folder = Path(__file__).resolve().parent
root = folder.parents[2]
def read(stem):
    return json.loads((folder / (stem + '.json')).read_text())

if not __debug__:
    raise SystemExit("Run checks with Python assertions enabled")

old = json.loads((folder.parent / 'stock-20261227/us-link-review.json').read_text())
expected = {p['asin']:p for p in old}
items = read('us-link-review')
stock = read('stock-audit')
review = stock['items']
swaps = read('substitutions')
catalog = read('catalog-parity')
assert stock['deliveryZip']=='10001' and stock['market']=='Amazon US'
assert len(review)==len({p['original'] for p in review})==25
previous_seller={r['asin']for r in json.loads((folder.parent / 'stock-20261227/stock-audit.json').read_text())['items']if r['decision']=='seller'}
assert {p['original'] for p in review}=={k for k,v in expected.items() if k in previous_seller}
assert all(p['decision']=='substitute' and p['addToCart'] and p['buyNow'] and p['seller'] and 'in stock' in p['availability'].lower() and p['observation'] for p in review)
assert {p['original']:p['asin'] for p in review if p['decision']=='substitute'}==swaps
assert len(items)==len(expected)==len({p['asin'] for p in items})==656
assert {p['original']for p in items}==set(expected)
assert set(swaps.values()).isdisjoint(expected)
assert sum(r['placements']for r in review)==116 and len({u for r in review for u in r['pages']})==44
for p in items+review:
    k=p['original']
    assert p['asin']==swaps.get(k,k)
    assert p['trackingId']==expected[k]['trackingId'] and p['placements']==expected[k]['placements']
tags=Counter()
for p in items:
    tags[p['trackingId']]+=p['placements']
assert len(tags)==5 and dict(tags)==catalog['byId']
assert catalog['changedPlacements']==sum(r['placements'] for r in review if r['decision']=='substitute')
blocked=json.loads((root/'apps/affiliate/config/amazon-offer-blocks.json').read_text())['blocks']
assert {p['asin'] for p in items}.isdisjoint(r['asin'] for r in blocked)
options=[o for row in json.loads((root/'apps/shared/setups/active.json').read_text())['cases'] for o in row['options']]
assert len(options)==len({r['asin']for r in options})==200
assert {r['asin']for r in options}<={r['asin']for r in items}
ids={k:v['buildId']for k,v in read('artifact')['artifacts'].items()}
assert all(read(k)['buildIds']==ids for k in ('local-acceptance','local-interaction','local-purchases','search/candidates'))
assert read('local-interaction')['passed'] and len(read('local-interaction')['checks'])==50
assert read('local-interaction')['setupClicks']==400
assert not any(read(k)['failed'] for k in ('local-acceptance','local-studio','local-topics','local-field','local-purchases'))
assert read('local-api-acceptance')['passed'] and read('local-rooms')['passed']
assert read('local-purchases')['placements']==sum(tags.values())==2548
assert read('local-purchases')['byAsin']=={r['asin']:r['placements']for r in items}
assert read('local-purchases')['pages']==len(read('purchase-digests'))==1072
assert not read('seo-parity')['changes'] and read('seo-parity')['total']==read('local-acceptance')['checked']
assert set(read('search/candidates')['urls'])=={r['url']for r in read('seo-parity')['approved']}
print('Verified',len(items),'US links,',len(review),'stock checks,',len(swaps),'substitutions and local regression evidence.')
