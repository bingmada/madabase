"""Check server-rendered purchases and QA-only event validation. No retail navigation."""
from pathlib import Path
from html.parser import HTMLParser
import sys,json,hashlib,uuid,urllib.request,urllib.error
from concurrent.futures import ThreadPoolExecutor

here=Path(__file__).resolve().parent
inventory=json.loads((here/"room-catalog.json").read_text())
port=int(sys.argv[2]) if len(sys.argv)>2 else None
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[]
        self.pins=0
        self.release=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="html":self.release=a.get("data-commerce-release")
        if tag=="button" and a.get("class")=="pickDot":self.pins+=1
        if tag=="a":self.links.append(a)

def check(host):
    spec=inventory[host]
    origin="https://"+host
    address="http://127.0.0.1:"+str(port) if port else origin
    headers={"Host":host,"Origin":origin,"Referer":origin+"/?madabase-qa=release",
             "User-Agent":"Madabase QA bot/1.0","DNT":"1","Content-Type":"application/json"}
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({})) if port else urllib.request.build_opener()
    def request(path,body=None):
        query=urllib.request.Request(address+path,headers=headers,data=None if body is None else json.dumps(body).encode())
        try:
            with opener.open(query,timeout=20) as response:return response.status,response.read().decode()
        except urllib.error.HTTPError as error:return error.code,error.read().decode()
    status,html=request("/?madabase-qa=release")
    assert status==200,(host,status)
    page=Page()
    page.feed(html)
    assert page.pins==len(spec["spots"]) and page.release,(host,page.pins,page.release)
    for path in spec["paths"]:assert any(a["href"]==path for a in page.links),path
    links=[a for a in page.links if a.get("data-commerce-position") in ("room-feature","catalog-card")]
    for link in links:
        slug=link["data-commerce-product"]
        assert spec["destinations"][slug]==hashlib.sha256(link["href"].encode()).hexdigest(),slug
        assert link["target"]=="_blank" and set(link["rel"].split()) >= {"sponsored","nofollow","noopener","noreferrer"}
    hero=[a for a in links if a["data-commerce-position"]=="room-feature"]
    assert len(hero)==1 and hero[0]["data-commerce-product"]==spec["spots"][0] and len(links)>1,host
    checks=[]
    for api in ["affiliate-clicks","commerce-events"]:
        for position,link,bad in [("room-feature",hero[0],False),("catalog-card",links[-1],False),("catalog-comparison",links[-1],False),("room-feature",hero[0],True)]:
            payload=dict(site=spec["site"],eventId=str(uuid.uuid4()),sessionId=str(uuid.uuid4()),market="us",path="/",
                         device="mobile",channel="direct",source="direct",releaseId=page.release,eventType="cta_view",
                         productSlug="qa-unpublished-model" if bad else link["data-commerce-product"],
                         merchant=link["data-commerce-merchant"],position=position)
            status,body=request("/api/"+api,payload)
            result=json.loads(body)
            if bad:assert status==400 and not result["ok"],(host,status,result)
            else:assert status==200 and result.get("validated") and result.get("persisted")==False and result.get("reason")=="qa_visit",(host,status,result)
            checks.append([api,position,"invalid" if bad else "qa",status])
    return dict(host=host,pins=page.pins,verifiedLinks=len(links),checks=checks)
with ThreadPoolExecutor(max_workers=3) as pool:rows=list(pool.map(check,inventory))
result=dict(passed=True,mode="local" if port else "public",sites=rows)
Path(sys.argv[1]).write_text(json.dumps(result,indent=2)+"\n")
print(len(rows),"homes,",sum(r["pins"] for r in rows),"spots,",sum(len(r["checks"]) for r in rows),"API checks")
