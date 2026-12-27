"""Verify what a reader actually sees in each new answer and each merged guide."""
from pathlib import Path
from urllib.parse import urlsplit
from concurrent.futures import ThreadPoolExecutor
from html import unescape
from collections import defaultdict
import re,json,urllib.request,sys,time

folder=Path(__file__).resolve().parent
config=folder.parents[2]/"apps/affiliate/config"
port=int(sys.argv[1]) if len(sys.argv)>1 else 0
def read(p):return json.loads(p.read_text())
expected=defaultdict(dict)
def url(key):
    site,slug=key.split(":")
    return "https://"+("pets" if site=="pet" else site)+".madabase.com"+(slug if slug.startswith("/") else "/guides/"+slug)
for k,v in read(config/"topic-intros.json").items():expected[url(k)]["lead"]=v
for k,v in read(config/"practical-checks.json").items():expected[url(k)]["case"]=v
moves=read(folder/"moves.json")
roles={"vs-alternatives":"comparison","compatibility-and-fit-guide":"fit","setup-and-daily-workflow":"workflow","ownership-cost-and-maintenance":"ownership"}
for src,dst in moves.items():
    name=next(r for suffix,r in roles.items() if src.endswith("-"+suffix))
    expected[dst].setdefault("checks",[]).append(name)
assert len(moves)==90 and len(set(moves.values()))==61
notes=read(config/"reader-decisions.json")
assert len(notes)==250
for k,v in notes.items():
    key=url(k)
    expected[moves.get(key,key)].setdefault("edits",[]).append(v)
for k,v in read(config/"task-comparisons.json").items():
    expected[url(k)]["task"]=v["title"]
build=read(folder/'artifact.json')['artifacts']['affiliate']['buildId']
def validate(u,body):
    want=expected[u]
    assert build in body,"wrong build"
    visible=unescape(re.sub(r'<script\b.*?</script>', '',body.replace("<!-- -->",""),flags=re.DOTALL))
    if 'lead' in want:assert want['lead'] in visible,"edited introduction missing"
    if 'case' in want:
        title,example,path,cta=want['case']
        assert all(q in visible for q in [title,example,'href="'+path+'"',cta]),'missing worked example or next link'
    for edit in want.get("edits",[]):
        assert edit["heading"] in visible and edit["body"] in visible,"new editorial section missing"
        if "example" in edit:
            assert edit["example"]["title"] in visible and all(p in visible for p in edit["example"]["paragraphs"]), "missing example"
    if "task" in want:assert want["task"] in visible,"missing comparison"
    for name in want.get('checks',[]):
        assert visible.count('id="check-'+name+'"')==1 and 'href="#check-'+name+'"' in visible,'missing section '+name
    return dict(url=u,edits=len(want.get("edits",[])),secondPass="task" in want,sections=want.get('checks',[]),intro='lead' in want,example='case' in want)
def check(u):
    p=urlsplit(u)
    req=urllib.request.Request('http://127.0.0.1:'+str(port+1)+p.path if port else u,headers={'Host':p.netloc,'User-Agent':'Madabase release QA'})
    for n in range(4):
        try:
            with urllib.request.urlopen(req,timeout=25) as response: return validate(u,response.read().decode())
        except Exception as e:
            if n==3 or isinstance(e,AssertionError):return dict(url=u,error=str(e))
            time.sleep(n+1)
with ThreadPoolExecutor(max_workers=3) as pool: rows=list(pool.map(check,sorted(expected)))
report=dict(edits=sum(r.get("edits",0)for r in rows),secondPass=sum(r.get("secondPass",0)for r in rows),checked=len(rows),sections=sum(len(r.get("sections",[])) for r in rows),examples=sum(bool(r.get("example")) for r in rows),intros=sum(bool(r.get("intro")) for r in rows),failed=[r for r in rows if r.get("error") is not None])
print(str(report)[:650])
(folder/("local-topics.json" if port else "public-topics.json")).write_text(json.dumps(dict(report,results=rows),indent=2)+"\n")
assert not report['failed'] and report['edits']==250 and report['secondPass']==81 and report['sections']==90 and report['examples']==63 and report['intros']==149
