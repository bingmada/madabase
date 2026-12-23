"""Read only affected public Madabase HTML, without navigating to retailers."""
from pathlib import Path
import subprocess,hashlib,collections,json,sys
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit,urljoin
base=Path.cwd()
old,local=[json.loads(Path(p).read_text()) for p in sys.argv[1:]]
release=json.loads((base/"artifact.json").read_text())["artifacts"]["affiliate"]["buildId"]
catalog=json.loads((base/"room-catalog.json").read_text())
changed=[u for u in local if local[u]["merchants"]!=old[u]["merchants"]]
paths=sorted(set(changed)|{"https://"+host+path for host,s in catalog.items() for path in s["paths"]})
definition=(base/"compare-pages.py").read_text()
exec(definition[definition.index("class Page"):definition.index("def fetch")])
def check(u):
    assert urlsplit(u).hostname in catalog and u.startswith("https://") and u in local
    for retry in range(3):
        res=subprocess.run(["curl","-sfS","--max-time","20","--compressed","--user-agent","Madabase release QA bot/1.0",u],capture_output=True)
        if res.returncode: errors=["curl-"+str(res.returncode)];continue
        body=res.stdout.decode()
        p=Page()
        p.feed(body)
        errors=[]
        if release not in body:errors.append("build")
        p.keys['script']=[hashlib.sha256(json.dumps(json.loads(s),sort_keys=True).encode()).hexdigest() for s in p.keys.get('script',[])]
        for key in ["title","meta","references","h1","script"]:
            if p.keys.get(key,[])!=local[u].get(key,[]):errors.append(key)
        if p.merchants!=local[u]["merchants"]:errors.append("merchant")
        if not errors:break
    return {"url":u,"errors":errors,"attempts":retry+1}
with ThreadPoolExecutor(max_workers=3) as pool:results=list(pool.map(check,paths))
report=dict(changedPages=len(changed),checked=len(results),failures=[row for row in results if row["errors"]],results=results)
(base/"public-room-pages.json").write_text(json.dumps(report,indent=2)+"\n")
print(len(paths),len(report["failures"]),report["failures"][:2])
assert not report["failures"]
