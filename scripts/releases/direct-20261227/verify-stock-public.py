"""Compare public HTML to the locally approved build. Do not make requests to retailers."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit
import os,sys,json,hashlib,gzip,collections,subprocess,time,datetime
here=Path(__file__).resolve().parent
read=lambda s:json.loads((here/(s+'.json')).read_text())
cache=Path(sys.argv[1]); cache.mkdir(exist_ok=True)
local=Path(sys.argv[2])
prep=json.loads((local/'web.json').read_text())
art=read('artifact')['artifacts']
ids={app:r['buildId']for app,r in art.items()}
tags={r['asin']:r['trackingId']for r in read('us-link-review')}
review=read('stock-audit')['items']
homes={'https://'+r['host']+'/'for r in read('sitemap-before')}
changed=set(read('search/candidates')['urls'])
records=sorted({u for r in review for u in r['pages']}|changed|homes)
expected=read('purchase-digests')
allowed={urlsplit(u).netloc for u in homes}
ns={'__file__':str(here/'compare-pages.py'),'__name__':'page'}
src=(here/'compare-pages.py').read_text()
exec(src[:src.index('base=Path')] + src[src.index('class Page'):src.index('def fetch(')],ns)
def parse(body):
    page=ns['Page']()
    page.feed(body)
    page.close()
    return page
def get(k):
    u=urlsplit(k)
    assert u.scheme=='https' and u.netloc in allowed and not u.query and k in expected
    build=ids['main' if u.netloc=='madabase.com' else 'affiliate']
    target=cache/(hashlib.sha256(k.encode()).hexdigest()+'.gz')
    old=gzip.decompress((local/prep[k]['file']).read_bytes()).decode()
    assert build in old
    baseline=parse(old)
    for i in range(4):
        try:
            if target.exists(): body=gzip.decompress(target.read_bytes()).decode()
            else:
                res=subprocess.run(['curl','-q','--proto','=https','--compressed','--silent','--connect-timeout','8','--max-time','23','--fail','--user-agent','Madabase public QA (read only)','-w','%{http_code}',k],capture_output=True)
                assert not res.returncode and res.stdout[-3:]==b'200',f'curl {res.returncode}, response {res.stdout[-3:]}'
                body=res.stdout[:-3].decode()
            assert build in body,'unexpected public build'
            page=parse(body)
            for attr in ['content','keys','merchants','links']:
                assert getattr(page,attr)==getattr(baseline,attr),'Mismatch '+attr
            links=sorted(href for href,rel,slug in page.merchants if href.startswith('https://www.amazon.com/dp/'))
            assert hashlib.sha256(json.dumps(links,separators=(',',':')).encode()).hexdigest()==expected[k], 'Purchase URLs changed'
            asins=[urlsplit(h).path[4:]for h in links]
            if not target.exists():target.write_bytes(gzip.compress(body.encode(),compresslevel=1))
            return dict(url=k,status=200,buildId=build,asins=asins)
        except Exception as exc:
            err=str(exc)[:110]
            if i<3:time.sleep(i+1)
    return dict(url=k,error=err)
with ThreadPoolExecutor(4)as pool:
    result=[]
    for n,r in enumerate(pool.map(get,records)):
        result.append(r)
        if n%20==0 or r.get('error'):print(n+1,len(records),r['url'],r.get('error','OK'),flush=True)
bad=[r for r in result if 'error'in r]
counts=collections.Counter(i for r in result for i in r.get('asins',[]))
scope={v['asin']:v['placements']for v in review}
account=collections.Counter()
for v in review:account[v['trackingId']]+=counts[v['asin']]
mismatch=[i for i,n in scope.items() if counts[i]!=n]
report=dict(mode='public',checked=len(records),checkedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),buildIds=ids,changed=len(changed),homes=len(homes),trackedAsins=len(scope),trackedPlacements=sum(account.values()),byTrackingId=account,failed=bad,mismatched=mismatch,allPlacements=sum(counts.values()),results=result)
(here/'public-stock.json').write_text(json.dumps(report,indent=2)+'\n')
print({k:v for k,v in report.items() if k not in ('results','failed')},len(bad))
assert not bad and not mismatch and not set(counts).intersection(read('substitutions'))
assert sum(account.values())==116 and len(scope)==25
