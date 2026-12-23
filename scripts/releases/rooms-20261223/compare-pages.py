"""Collect and compare public HTML from two local, unpacked releases. No merchant requests."""
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlsplit
from pathlib import Path
import http.client, json, sys, hashlib, collections
base=Path(__file__).parent
port=int(sys.argv[1])
output=Path(sys.argv[2])
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.keys=collections.defaultdict(list)
        self.links=set()
        self.capture=None
        self.merchants=[]
        self.article=False
        self.ignore=False
        self.content=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="main":self.article=True
        if tag in ("script","style","noscript"):self.ignore=True
        if self.article and tag=="a":self.content.append(a.get("href",""))
        if tag in ('title','h1') or (tag=='script' and a.get('type')=='application/ld+json'):
            self.capture=tag
            self.keys[tag].append('')
        if tag=='link' and a.get('rel') in ('canonical','alternate'):
            self.keys['references'].append([a.get('hreflang'),a.get('href')])
        if tag=='meta' and (a.get('name') in ('description','robots','googlebot','msvalidate.01','p:domain_verify','impact-site-verification') or a.get('property','').startswith('og:')):
            self.keys['meta'].append([a.get('name',a.get('property')),a.get('content',a.get('value'))])
        if tag=='a' and a.get('href'):
            self.links.add(a['href'])
            if 'data-commerce-product' in a or 'sponsored' in a.get('rel',''):
                self.merchants.append([a.get('href'),a.get('rel'),a.get('data-commerce-product')])
    def handle_endtag(self,tag):
        if tag=="main":self.article=False
        if tag in ("script","style","noscript"):self.ignore=False
        if tag==self.capture:self.capture=None
    def handle_data(self,data):
        if self.article and not self.ignore and data.strip():self.content.append(" ".join(data.split()))
        if self.capture:self.keys[self.capture][-1]+=data
def fetch(u):
    url=urlsplit(u)
    conn=http.client.HTTPConnection('127.0.0.1',port+(url.hostname!='madabase.com'),timeout=45)
    try:
        conn.request('GET',(url.path or '/')+('?' + url.query if url.query else ''),headers={'Host':url.netloc,'X-Forwarded-Host':url.netloc,'X-Forwarded-Proto':'https','User-Agent':'Madabase studio local QA'})
        res=conn.getresponse()
        p=Page()
        p.feed(res.read().decode())
        keys=dict(p.keys)
        keys['script']=[hashlib.sha256(json.dumps(json.loads(s),sort_keys=True).encode()).hexdigest() for s in keys.get('script',[])]
        return dict(keys,pageContent=hashlib.sha256(json.dumps(p.content).encode()).hexdigest(),status=res.status,robots=res.getheader('X-Robots-Tag'),links=sorted(set(urljoin(u,x) for x in p.links)),merchants=p.merchants)
    finally:conn.close()
urls=list(dict.fromkeys([x['url'] for x in json.loads((base/'all-urls.json').read_text())]+['https://'+x['host']+x['path'] for t in ['mainChecks','affiliateChecks'] for x in json.loads((base/'release-urls.json').read_text())[t]]))
with ThreadPoolExecutor(max_workers=3) as pool:
    data=dict(zip(urls,pool.map(fetch,urls)))
output.write_text(json.dumps(data))
print(len(data),collections.Counter(r['status'] for r in data.values()))
if len(sys.argv)>3:
    old=json.loads(Path(sys.argv[3]).read_text())
    diff=collections.defaultdict(list)
    authorized=collections.defaultdict(set)
    counts=collections.Counter()
    network_spots=json.loads((base/'room-catalog.json').read_text())['network.madabase.com']['spots']
    extra_detail={f'https://network.madabase.com/reviews/{slug}' for slug in network_spots}
    for u,row in old.items():
        page=urlsplit(u)
        if page.path.startswith(('/reviews/','/guides/')):
            authorized[page.netloc].update(map(tuple,row['merchants']))
    for u,row in old.items():
        for k in set(row)|set(data[u]):
            if k=='pageContent':continue  # A content delta feeds discovery, not metadata parity.
            if k=='links':
                dropped=sorted(set(row[k])-set(data[u][k]))
                if dropped:diff[k].append([u,dropped])
            elif k=='merchants':
                before=collections.Counter(map(tuple,row[k]))
                after=collections.Counter(map(tuple,data[u][k]))
                added=after-before
                page=urlsplit(u)
                eligible=page.path in ('','/') or page.path.startswith(('/categories/','/best/'))
                if u in extra_detail:
                    # One second placement of the identical existing product, never an alternative.
                    eligible=sum(added.values())==1 and set(added)<=set(before)
                    if not eligible:diff['networkPrimary'].append(u)
                if before-after or (added and (not eligible or set(added)-authorized[page.netloc])):
                    diff[k].append(u)
                if added:counts[page.netloc]+=sum(added.values())
            elif row.get(k)!=data[u].get(k):
                diff[k].append(u)
    report={'sameModelMerchantAdditions':counts,'total':len(data),'comparisons':{k:len(v) for k,v in diff.items()},'changes':diff}
    Path(sys.argv[4]).write_text(json.dumps(report,indent=2))
    print(report['comparisons'])

    # Stage discovery data with the packages. No network submission until public QA.
    if not diff and (base/"artifact.json").exists() and not (base/"production-receipt.json").exists():
        sys.path.insert(0,str(base.resolve().parents[1]))
        from search_release import stage
        staged=stage(base,old,data)
        print("Search candidates",len(staged["urls"]))
