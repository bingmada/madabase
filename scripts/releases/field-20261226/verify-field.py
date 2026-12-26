"""Check rendered field notes and calculators, using only Madabase URLs."""
from pathlib import Path
from urllib.parse import urlsplit
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
from html import unescape
import json, re, sys, urllib.request, time
root = Path(__file__).resolve().parent
port = int(sys.argv[1]) if len(sys.argv)>1 else 0
def read(name):
    return json.loads((root/name).read_text())
if port:
    urls = sorted(set(x["url"] for x in read("all-urls.json")))
else:
    local = read("local-field.json")["results"]
    urls = sorted(set(r["url"] for r in local if r.get("case") or r.get("tools")) |
                  {next(r["url"] for r in local if r.get("note") and urlsplit(r["url"]).hostname == h)
                   for h in {urlsplit(r["url"]).hostname for r in local if r.get("note")}})
expected = {} if port else {r["url"]:r for r in local}
def check(url):
    p = urlsplit(url)
    host = p.hostname
    assert host in {"madabase.com","baby.madabase.com","network.madabase.com","pets.madabase.com","homeoffice.madabase.com","smarthome.madabase.com"}
    prefix = "http://127.0.0.1:"+str(port+int(host!="madabase.com")) if port else "https://"+host
    req = urllib.request.Request(prefix+(p.path or "/"), headers={"Host":host,"User-Agent":"Madabase QA/1.0"})
    for k in range(3):
        try:
            with urllib.request.urlopen(req,timeout=22) as response:
                body = response.read().decode()
            assert 'class="mb-story' not in body or body.count('class="mb-story')==1
            title = re.search(r'<h2 id="(?:house-case|example-title)">(.*?)</h2>', body)
            result = dict(url=url, case=unescape(title[1]) if title else None,
                          tools=body.count('class="mb-work"'),note='class="mb-save"' in body)
            assert result["tools"]<=1 or host=="madabase.com"
            if p.path in ("","/"):
                assert result["tools"] == (5 if host=="madabase.com" else 1)
            if not port: assert result == expected[url]
            return result
        except Exception as exc:
            if k==2: return {"url":url,"error":str(exc) or "marker mismatch"}
            time.sleep(1)
with ThreadPoolExecutor(max_workers=3) as pool: rows=list(pool.map(check,urls))
cases=Counter(x["case"] for x in rows if x.get("case"))
summary=dict(checked=len(rows),cases=len(cases),casePages=sum(cases.values()),
             toolPages=sum(bool(x.get("tools")) for x in rows),notePages=sum(bool(x.get("note")) for x in rows),
             failed=[x for x in rows if "error" in x])
print(summary)
out=root/("local-field.json" if port else "public-field.json")
out.write_text(json.dumps(dict(**summary,results=[x for x in rows if any([x.get("tools"),x.get("note"),x.get("case"),x.get("error")])]),indent=2)+"\n")
assert not summary["failed"] and len(cases)==30
