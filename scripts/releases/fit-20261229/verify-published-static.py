"""Compare the CDN's decompressed scripts and CSS with the extracted release."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit,unquote
import hashlib,json,subprocess,sys
base=Path(__file__).resolve().parent
dist=Path(sys.argv[1])
assets=json.loads((base/'local-acceptance.json').read_text())['assets']
def check(row):
    u=urlsplit(row["url"])
    app="main" if u.hostname=="madabase.com" else "affiliate"
    path=unquote(u.path).split("/_next/")[1]
    assert path.startswith("static/") and ".." not in path
    file=dist/app/"apps"/app/".next-release"/path
    ref=file.read_bytes()
    for n in range(3):
        r=subprocess.run(["curl","--silent","--show-error","--max-time","22","--compressed","-f",row["url"]],capture_output=True)
        if r.returncode==0 and r.stdout==ref: break
    return dict(url=row["url"],matches=r.returncode==0 and r.stdout==ref,attempts=n+1,sha256=hashlib.sha256(r.stdout).hexdigest(),curlStatus=r.returncode)
with ThreadPoolExecutor(max_workers=5) as pool:
    rows=list(pool.map(check,assets))
s=dict(checked=len(rows),failed=[r["url"] for r in rows if not r["matches"]])
print(s)
(base/"public-asset-integrity.json").write_text(json.dumps(dict(**s,results=rows),indent=2)+"\n")
assert not s["failed"]
