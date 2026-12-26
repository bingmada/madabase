"""Collect and compare public HTML from two local, unpacked releases. No merchant requests."""
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlsplit
from pathlib import Path
import http.client, json, sys, hashlib, collections
base=Path(__file__).parent
port=int(sys.argv[1])
output=Path(sys.argv[2])
moves=json.loads((base/"moves.json").read_text())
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
        for schema in keys.get("script",[]):
            for retired in moves:
                if retired in schema: raise ValueError(f"Retired schema URL {retired} on {u}")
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
    if set(old)-set(moves) != set(data):raise SystemExit("Unexpected route list change")
    for u,v in moves.items():
        if set(x[0] for x in old[u]['merchants'])-set(x[0] for x in data[v]['merchants']):diff['lostDestination'].append(u)
    for u,row in data.items():
        targets={x.split('#')[0].split('?')[0] for x in row["links"]}
        for v in targets.intersection(moves):diff['retiredLink'].append([u,v])
    allowed=collections.defaultdict(list)
    def fixed_meta(row):return [x for x in row['meta'] if x[0] not in ('description','og:description')]
    def intro_url(k):
        site,slug=k.split(':')
        return "https://"+("pets" if site=="pet" else site)+".madabase.com/guides/"+slug
    intros={intro_url(k) for k in json.loads((base.resolve().parents[2]/"apps/affiliate/config/topic-intros.json").read_text())}
    checks={intro_url(k).replace("/guides//","/") for k in json.loads((base.resolve().parents[2]/"apps/affiliate/config/practical-checks.json").read_text())}
    for u,row in old.items():
        if u in moves:continue
        for k in set(row)|set(data[u]):
            if k=='pageContent':continue
            if k=='links':
                dropped=sorted(set(row[k])-set(data[u][k])-set(moves))
                if dropped:diff[k].append([u,dropped])
            elif row.get(k)!=data[u].get(k):
                if k=="meta" and u in intros and fixed_meta(row)==fixed_meta(data[u]):allowed[k].append(u)
                elif k=="script" and ('/guides/' in u or u in checks) and len(row[k])==len(data[u][k]):allowed[k].append(u)
                else:diff[k].append(u)
    report={'moved':len(moves),'guideUpdates':dict(allowed),'merchantSequencesUnchanged':not diff.get("merchants"),'total':len(data),'comparisons':{k:len(v) for k,v in diff.items()},'changes':diff}
    Path(sys.argv[4]).write_text(json.dumps(report,indent=2))
    print(report['comparisons'])
    if diff:raise SystemExit('Unexpected metadata, link or shopping changes')

    # Stage discovery data with the packages. No network submission until public QA.
    if not diff and (base/"artifact.json").exists() and not (base/"production-receipt.json").exists():
        sys.path.insert(0,str(base.resolve().parents[1]))
        from search_release import stage
        staged=stage(base,old,data)
        assert set(moves.values()) <= set(staged["urls"])
        print("Search candidates",len(staged["urls"]))
