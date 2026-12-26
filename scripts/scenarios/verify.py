"""Read-only US product link checks. Emit one JSON receipt per request on stdout."""
import concurrent.futures
import datetime
import json
import subprocess
import sys
import time
from html.parser import HTMLParser
from urllib.parse import urlsplit


class Product(HTMLParser):
    def __init__(self):
        super().__init__()
        self.model = self.title = self.canonical = ""
        self.stock = set()
        self.script = None
        self.in_title = False
        self.page_title = ""

    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self.in_title = not self.page_title.strip()
        a = dict(attrs)
        if tag == "meta" and a.get("property") == "og:title":
            self.title = a.get("content", "")
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href", "")
        if tag == "script" and a.get("type") == "application/ld+json":
            self.script = ""

    def handle_data(self, text):
        if self.in_title:
            self.page_title += text
        if self.script is not None:
            self.script += text

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag != "script" or self.script is None:
            return
        text, self.script = self.script, None
        try:
            data = json.loads(text)
        except ValueError:
            return
        for node in (data if isinstance(data, list) else data.get("@graph", [data])):
            if not isinstance(node, dict) or node.get("@type") not in ("Product", "ProductGroup"):
                continue
            self.model = node.get("name", "")
            offers = node.get("offers", [])
            for offer in (offers if isinstance(offers, list) else [offers]):
                if isinstance(offer, dict) and offer.get("availability"):
                    self.stock.add(offer["availability"].split("/")[-1])


def request(row):
    url = row["url"]
    result = {"url": url, "at": datetime.datetime.now(datetime.timezone.utc).isoformat(), "ok": False}
    try:
        response = subprocess.run([
            "curl", "--silent", "--show-error", "--compressed", "--location", "--max-redirs", "4",
            "--proto", "=https", "--proto-redir", "=https", "--max-time", "30", "--retry", "1",
            "-A", "Madabase editorial link check", "-w", "\n%{http_code} %{url_effective}", url,
        ], capture_output=True, timeout=75, check=True)
        body, _, meta = response.stdout.rpartition(b"\n")
        status, dest = meta.decode().split(" ", 1)
        doc = Product()
        doc.feed(body.decode("utf8", "replace"))
        actual = " ".join((doc.model or doc.title).split())
        if row.get("evidence") == "manufacturer-title":
            actual = " ".join(doc.page_title.split())
        final = urlsplit(dest)
        match = (final.netloc == urlsplit(url).netloc and
                 (final.path == urlsplit(url).path or (final.netloc == "store.ui.com" and
                  final.path.endswith("/products/" + url.split("/")[-1]))))
        ok = (status == "200" and match and doc.canonical == url and actual == " ".join(row["identity"].split())
              and (not doc.stock or "InStock" in doc.stock))
        result.update(status=status, final=dest, canonical=doc.canonical, name=actual,
                      availability=sorted(doc.stock), ok=ok)
    except Exception as exc:
        result["error"] = str(exc)
    time.sleep(0.45)
    return result


paused = set()


def verify(row):
    host = urlsplit(row["url"]).netloc
    if host in paused:
        return {"url": row["url"], "ok": False, "error": "Host paused after HTTP 429"}
    result = request(row)
    if "error" in result or result.get("status") in {"502", "503", "504"}:
        time.sleep(3)
        result = request(row)
    if result.get("status") == "429":
        paused.add(host)
    return result


if __name__ == "__main__":
    items = json.load(sys.stdin)
    failed = 0
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        for receipt in pool.map(verify, items):
            print(json.dumps(receipt, ensure_ascii=False), flush=True)
            failed += not receipt["ok"]
    sys.exit(1 if failed else 0)
