"""Compare user-facing studio asset bytes to local files, using all six hostnames."""
from pathlib import Path
from urllib.parse import urlsplit
from concurrent.futures import ThreadPoolExecutor
import hashlib,sys,json,subprocess,time
base=Path(__file__).resolve().parent
root=base.parents[2]
dest=Path(sys.argv[1])
port=int(sys.argv[2]) if len(sys.argv)>2 else 0
def verify(pair):
    url,file=pair
    u=urlsplit(url)
    cmd=["curl","--max-time","22","--fail","-sS","--compressed","--user-agent","Madabase release QA"]
    if port:
        cmd+=["--noproxy","*","-H","Host: "+u.hostname,"http://127.0.0.1:"+str(port+(u.hostname!="madabase.com"))+u.path]
    else:cmd.append(url)
    for _ in range(3):
        r=subprocess.run(cmd,capture_output=True)
        if not r.returncode: break
        time.sleep(1)
    return dict(url=url,size=len(r.stdout),ok=r.returncode==0 and r.stdout==file.read_bytes(),sha256=hashlib.sha256(r.stdout).hexdigest())
pairs=[]
for site in ("","network","smarthome","homeoffice","baby","pets"):
    host=(site+"." if site else "")+"madabase.com"
    files=root/"apps"/("affiliate" if site else "main")/"public"/"studio"
    names=["grotesk.woff2","manrope.woff2","plex.woff2"]
    if not site:names+=["house-800.webp","house-1536.webp","day-800.webp","day-1536.webp"]
    else:names+=[("pet" if site=="pets" else site)+".webp"]
    if port:names=[f.name for f in files.iterdir() if f.suffix in (".webp",".woff2")]
    pairs.extend(("https://"+host+"/studio/"+name,files/name) for name in sorted(names))
with ThreadPoolExecutor(max_workers=4) as pool:
    results=list(pool.map(verify,pairs))
failures=[r["url"] for r in results if not r["ok"]]
report=dict(checked=len(results),failed=len(failures),failures=failures)
print(report)
dest.write_text(json.dumps(dict(**report,assets=results),indent=2)+"\n")
assert not failures
