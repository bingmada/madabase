"""Compare every rendered Amazon placement with the approved list. No retailer requests."""
import argparse,hashlib,json,time,gzip,subprocess,collections
from html.parser import HTMLParser
from urllib.parse import urlsplit,parse_qs
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
folder=Path(__file__).resolve().parent
read=lambda s:json.loads((folder/(s+'.json')).read_text())
p=argparse.ArgumentParser()
p.add_argument('--local',type=Path,help='Directory with unpacked HTML checks')
args=p.parse_args()
known=read('purchase-digests')
tags={r['asin']:r['trackingId'] for r in read('us-link-review')}
art=read('artifact')['artifacts']
hosts={'network':'madabasenet-20','smarthome':'madabasesmart-20','baby':'madabasebaby-20','pets':'madabasepets-20','homeoffice':'madabaseoffice-20'}
if args.local:cache=json.loads((args.local/'web.json').read_text())
class Links(HTMLParser):
 def __init__(self):
  super().__init__()
  self.links=[]
 def handle_starttag(self,tag,attrs):
  if tag!='a':return
  a=dict(attrs)
  href=a.get('href','')
  u=urlsplit(href)
  if u.hostname not in ('amazon.com','amzn.com','amzn.to') and not (u.hostname or '').endswith('.amazon.com'):return
  assert u.netloc=='www.amazon.com' and u.scheme=='https' and u.path.startswith('/dp/')
  asin=u.path[4:]
  assert parse_qs(u.query,keep_blank_values=True).get('tag')==[tags[asin]]
  assert {'sponsored','nofollow','noopener'}<=set(a['rel'].split()) and a['target']=='_blank' and a.get('data-commerce-product')
  self.links.append(href)
def check(k):
 url=urlsplit(k)
 site=url.hostname.split('.')[0]
 assert url.scheme=='https' and url.hostname in ['madabase.com',*[h+'.madabase.com'for h in hosts]]
 for n in range(1 if args.local else 3):
  try:
   if args.local:
    row=cache[k];assert row['status']==200
    html=gzip.decompress((args.local/row['file']).read_bytes()).decode()
   else:
    res=subprocess.run(['curl','-q','--compressed','--proto','=https','--connect-timeout','7','--max-time','25','--silent','--fail','--user-agent','Madabase QA/1.0 (read only)','-w','%{http_code}',k],capture_output=True)
    assert res.returncode==0 and res.stdout[-3:]==b'200','HTTP transport or status'
    html=res.stdout[:-3].decode()
   assert art['main' if site=='madabase'else'affiliate']['buildId'] in html,'Unexpected build'
   parser=Links();parser.feed(html)
   assert hashlib.sha256(json.dumps(sorted(parser.links),separators=(',',':')).encode()).hexdigest()==known[k],'Purchase URLs changed'
   products=[urlsplit(h).path[4:]for h in parser.links]
   assert site=='madabase'or all(tags[id]==hosts[site]for id in products)
   return products,None
  except Exception as exc:
   err=str(exc)[:120]or type(exc).__name__
   if not args.local and n<2:time.sleep(n+1)
 return [],[k,err]
with ThreadPoolExecutor(max_workers=4)as pool:results=list(pool.map(check,known))
counts=collections.Counter(i for row,e in results for i in row)
errors=[e for row,e in results if e]
report=dict(mode='local'if args.local else 'public',pages=len(results),placements=sum(counts.values()),asins=len(counts),failed=errors,byAsin=counts,buildIds={k:v['buildId']for k,v in art.items()})
print({k:v for k,v in report.items()if k not in ['byAsin','failed']},len(errors),errors[:2])
(folder/(report['mode']+'-purchases.json')).write_text(json.dumps(report,indent=2)+'\n')
assert not errors and counts=={r['asin']:r['placements'] for r in read('us-link-review')}
