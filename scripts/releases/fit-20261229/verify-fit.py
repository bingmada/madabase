"""Compare 1,072 captured routes with the last published placement list and the original pages."""
import json,hashlib,collections,sys,gzip
from pathlib import Path
from urllib.parse import urlsplit,parse_qs,urljoin
from lxml import html
here=Path(__file__).resolve().parent
old=here.parent/'direct-20261227'
load=lambda f:json.loads(f.read_text())
save=lambda n,v:(here/(n+'.json')).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
prev=Path(sys.argv[1]);local=Path(sys.argv[2])
prior=load(old/'purchase-digests.json')
tags={r['asin']:r['trackingId'] for r in load(old/'us-link-review.json')}
catalog={r['asin']:r for r in load(old/'us-link-review.json')}
files={b:load(b/'web.json') for b in [prev,local]}
docs=lambda b,k:html.fromstring(gzip.decompress((b/files[b][k]['file']).read_bytes()).decode())
targets=lambda d:[(a.get('href'),a.get('data-commerce-product'),a.get('data-commerce-position'))for a in d.xpath('//a[@data-commerce-product]')if urlsplit(a.get('href')).hostname=='www.amazon.com']
digest=lambda r:hashlib.sha256(json.dumps(sorted(i[0]for i in r),separators=(',',':')).encode()).hexdigest()
out={}; located=collections.defaultdict(set);was=collections.defaultdict(set);ids={};cnt=collections.Counter();extras=collections.Counter()
allowed={'category-task','guide-task-fit'}
urls={r['url']for r in load(here/'all-urls.json')}
urls={k+'/' if not urlsplit(k).path else k for k in urls}
print(len(urls),'canonical URLs')
errors=[]
for k,hash0 in prior.items():
 a=docs(prev,k);b=docs(local,k)
 links=targets(a);new=targets(b)
 assert digest(links)==hash0,k
 assert files[local][k]['status']==200
 assert not collections.Counter(links)-collections.Counter(new),k
 for x,slug,slot in links:was[urlsplit(x).path[4:]].add(k)
 for x,slug,slot in new:
  asin=urlsplit(x).path[4:];tag=tags[asin]
  assert parse_qs(urlsplit(x).query)['tag']==[tag]
  assert slug and slot
  assert ids.setdefault(slug,[asin,tag])==[asin,tag]
  cnt[asin]+=1;located[asin].add(k)
 for x,slug,slot in (collections.Counter(new)-collections.Counter(links)).elements():
  extras[slot]+=1
  assert slot in allowed,k
 out[k]=digest(new)
 for expr in ['//h1','//title','//link[@rel="canonical"]/@href','//meta[@name="robots"]/@content','//meta[@name="description"]/@content','//link[@rel="alternate"]/@href']:
  def extract(d):
   return [' '.join(i.text_content().split())if hasattr(i,'text_content')else i for i in d.xpath(expr)]
  if extract(a)!=extract(b):errors.append([k,expr])
 for dest in b.xpath('//a/@href'):
  if dest.startswith(('/guides/','/categories/','/reviews/'))and dest not in a.xpath('//a/@href'):
   u=urljoin(k,dest).split('#')[0]
   if u not in prior:errors.append([k,'broken link '+u])
 for node in b.xpath('//script[@type="application/ld+json"]'):json.loads(node.text)
assert len(cnt)==len(tags)==656 and len(prior)==1072
for asin,paths in located.items():
 catalog[asin]['placements']=cnt[asin]
 if len(paths & urls)<2:errors.append([asin,sorted(paths)])
assert sum(len(l)==1 for l in was.values())==271
stats=dict(linkParity=not errors,asins=len(cnt),pages=len(prior),placements=sum(cnt.values()),newByPosition=extras,previousSingle=sum(len(l)==1 for l in was.values()),nowSingle=sum(len(l)==1 for l in located.values()),minimumMapped=min(len(l&urls)for l in located.values()),changes=errors)
print(str(stats)[:650])
save('catalog-parity',stats)
save('sku-index',ids)
save('purchase-digests',out)
save('us-link-review',list(catalog.values()))
save('paths',{a:dict(previous=sorted(was[a]),current=sorted(located[a]))for a in cnt})
assert not errors
