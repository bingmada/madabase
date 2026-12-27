"""Check local standalone servers by production host header, without merchant or index requests."""
import collections
import http.client
from html import escape
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit
from xml.etree import ElementTree

here = Path(__file__).resolve().parent
config = json.loads((here / "../../apps/shared/setups/active.json").read_text())
port = int(sys.argv[1])
on = config["through"] > 0
hosts = ["madabase.com", "network.madabase.com", "homeoffice.madabase.com", "smarthome.madabase.com",
         "baby.madabase.com", "pets.madabase.com"]


def get(host, path):
    conn = http.client.HTTPConnection("127.0.0.1", port + int(host != hosts[0]), timeout=45)
    try:
        conn.request("GET", path, headers={"Host": host, "X-Forwarded-Host": host, "X-Forwarded-Proto": "https"})
        resp = conn.getresponse()
        return resp.status, resp.read().decode()
    finally:
        conn.close()


for host in hosts:
    key = host.split(".")[0].replace("pets", "pet")
    site = "" if host == hosts[0] else key
    status, html = get(host, "/setups")
    assert status == (200 if on else 404), (host, status)
    status, xml = get(host, "/sitemap.xml")
    assert status == 200, host
    urls = [x.text for x in ElementTree.fromstring(xml).findall(".//{*}loc")]
    url = "https://" + host + "/setups"
    assert urls.count(url) == int(on), url
    assert not any("/setups#" in x for x in urls)
    status, home = get(host, "/")
    assert status == 200 and ('href="/setups"' in home) == on, host
    if not on:
        assert "u7-outdoor" not in home and "Setup finder" not in home
        continue
    assert '<link rel="canonical" href="' + url + '"' in html and html.count("<h1") == 1
    for row in config["directory"]:
        if row["site"] == site:
            assert 'href="' + row["guide"] + '"' in html, row
    for row in config["cases"]:
        if not site:
            assert "/setups#" + row["id"] + '"' in html, row["id"]
            continue
        if row["site"] != site:
            continue
        assert 'id="' + row["id"] + '"' in html
        assert "https://" + host + row["guide"] in urls, row["guide"]
        code, guide = get(host, row["guide"])
        assert code == 200 and 'href="/setups#' + row["id"] + '"' in guide, row["guide"]
        for choice in row["options"]:
            link = 'href="' + escape(choice["url"]) + '"'
            assert all(link in doc for doc in (guide, html)), (host, row["id"], choice["name"])
            assert choice["asin"] in home, (host, row["id"], "home finder")
    print(host, len(urls), "entries")
print("Local setup checks passed through", config["through"])
