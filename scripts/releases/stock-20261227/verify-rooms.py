"""Check server-rendered purchases and QA-only event validation. No retail navigation."""
from pathlib import Path
from html.parser import HTMLParser
import sys,json,hashlib,uuid,urllib.request,urllib.error
from concurrent.futures import ThreadPoolExecutor
import time, http.client

def qa_response(opener, query):
    # Only read-only pages and synthetic nonpersisting QA events in this test.
    if query.data is not None:
        assert "madabase-qa=release" in query.get_header("Referer", "")
    for attempt in range(4):
        try:
            with opener.open(query,timeout=22) as response:
                return response.status,response.read().decode()
        except urllib.error.HTTPError as error:
            return error.code,error.read().decode()
        except (OSError, http.client.IncompleteRead) as exc:
            print("Transport error", query.full_url, type(exc).__name__, flush=True)
            if attempt==3: raise
            time.sleep(attempt+1)

here=Path(__file__).resolve().parent
inventory=json.loads((here/"room-catalog.json").read_text())
port=int(sys.argv[2]) if len(sys.argv)>2 else None
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[]
        self.pins=[]
        self.release=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="html":self.release=a.get("data-commerce-release")
        if tag=="a" and a.get("class")=="pickDot":self.pins.append(a.get("href"))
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
        return qa_response(opener,query)
    status,html=request("/?madabase-qa=release")
    assert status==200,(host,status)
    page=Page()
    page.feed(html)
    assert page.pins==["/reviews/"+slug for slug in spec["spots"]] and page.release,(host,page.pins,page.release)
    for path,slug in zip(page.pins,spec["spots"]):
        status,html=request(path+"?madabase-qa=release")
        details=Page()
        details.feed(html)
        assert status==200 and details.release==page.release,(host,path,status)
        products=[a for a in details.links if a.get("data-commerce-product")]
        assert products and products[0]["data-commerce-product"]==slug,(host,path,"wrong primary model")
        offer=products[0]
        assert offer.get("data-first-viewport-affiliate")=="true",(host,path,"missing primary purchase button")
        assert hashlib.sha256(offer["href"].encode()).hexdigest()==spec["destinations"][slug],(host,path,"wrong merchant")
        assert offer["target"]=="_blank" and "sponsored" in offer["rel"].split(),path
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
    status, body = request("/setups?madabase-qa=release")
    projects = Page()
    projects.feed(body)
    choices = [a for a in projects.links if a.get("data-commerce-position") == "setup-project"]
    assert status == 200 and len(choices) == 40 and projects.release == page.release
    for api in ["affiliate-clicks", "commerce-events"]:
        for path, link in [("/setups", choices[0]), ("/search", choices[-1])]:
            event = dict(site=spec["site"], eventId=str(uuid.uuid4()), sessionId=str(uuid.uuid4()),
                         market="us", path=path, device="mobile", channel="direct", source="direct",
                         releaseId=page.release, eventType="affiliate_click", productSlug=link["data-commerce-product"],
                         merchant=link["data-commerce-merchant"], position="setup-project" if path == "/setups" else "setup-search")
            status, body = request("/api/" + api, event)
            result = json.loads(body)
            assert status == 200 and result.get("validated") and result.get("persisted") is False and result.get("reason") == "qa_visit", (host, path, api, status, result)
            checks.append([api, path, "qa", status])
    return dict(host=host,pins=len(page.pins),productPages=page.pins,verifiedLinks=len(links),checks=checks)
with ThreadPoolExecutor(max_workers=3) as pool:rows=list(pool.map(check,inventory))
main="http://127.0.0.1:"+str(port-1) if port else "https://madabase.com"
req=urllib.request.Request(main+"/?madabase-qa=release",headers={"Host":"madabase.com","User-Agent":"Madabase QA bot/1.0"})
opener=urllib.request.build_opener(urllib.request.ProxyHandler({})) if port else urllib.request.build_opener()
house=Page()
house_status,html=qa_response(opener,req)
assert house_status==200
house.feed(html)
featured=[a["href"] for a in house.links if "st-pin" in a.get("class","").split()]
assert sorted(featured)==sorted("https://"+h+"/reviews/"+s["spots"][0] for h,s in inventory.items()),featured
for host in inventory:assert any(a["href"]=="https://"+host+"/" for a in house.links),host
result=dict(housePins=featured,passed=True,mode="local" if port else "public",sites=rows)
Path(sys.argv[1]).write_text(json.dumps(result,indent=2)+"\n")
print(len(rows),"homes,",sum(r["pins"] for r in rows),"spots,",sum(len(r["checks"]) for r in rows),"API checks")
