"""Read-only rendered acceptance; never follows merchant links or executes analytics JS."""
import argparse
import concurrent.futures
import html
import json
import time, http.client
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

HERE = Path(__file__).resolve().parent
TAGS = {'network.madabase.com':'madabasenet-20','smarthome.madabase.com':'madabasesmart-20','homeoffice.madabase.com':'madabaseoffice-20','baby.madabase.com':'madabasebaby-20','pets.madabase.com':'madabasepets-20'}

setups=json.loads((HERE.parents[2]/'apps/shared/setups/active.json').read_text())
assert setups["through"]==10 and not setups.get('preview')
offers={o["url"]: ("pets" if row["site"]=="pet" else row["site"])+".madabase.com" for row in setups["cases"] for o in row["options"]}
assert len(offers)==200

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.assets, self.jsonld, self.meta = [], [], [], {}
        self.canonical, self.ld = None, False
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a': self.links.append(attrs)
        if tag == 'meta': self.meta[attrs.get('name')] = attrs.get('content', '')
        if tag == 'link' and attrs.get('rel') == 'canonical': self.canonical = attrs.get('href')
        if tag == 'link' and attrs.get('rel') == 'stylesheet': self.assets.append(attrs.get('href', ''))
        if tag == 'script':
            self.ld = attrs.get('type') == 'application/ld+json'
            if attrs.get('src'): self.assets.append(attrs['src'])
    def handle_data(self, data):
        if self.ld: self.jsonld.append(data)
    def handle_endtag(self, tag):
        if tag == 'script': self.ld = False

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--origin-main')
    parser.add_argument('--origin-affiliate')
    parser.add_argument('--full', action='store_true')
    parser.add_argument('--assets', action='store_true')
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    if bool(args.origin_main) != bool(args.origin_affiliate): raise RuntimeError('Both origin bases required')
    origin = bool(args.origin_main)
    artifacts = json.loads((HERE/'artifact.json').read_text())['artifacts']
    ledger = json.loads((HERE/'release-urls.json').read_text())
    critical = ledger['mainChecks'] + ledger['affiliateChecks']
    baseline = json.loads((HERE/'all-urls.json').read_text())
    items = [{**row,'url':'https://'+row['host']+row['path']} for row in critical]
    known = {row['url'] for row in items}
    if args.full:
        items.extend(row for row in baseline if row['url'] not in known)
    def read_only(opener, request, redirect=False):
        assert request.get_method() == "GET"
        for attempt in range(4):
            try:
                with opener.open(request,timeout=25) as response:
                    if redirect:
                        return response.status, response.headers.get("Location")
                    return response.status, response.read(), dict(response.headers)
            except urllib.error.HTTPError as response:
                if redirect:
                    return response.code, response.headers.get("Location")
                raise
            except (OSError, http.client.IncompleteRead) as exc:
                print("Transport error", request.full_url, type(exc).__name__, flush=True)
                if attempt == 3: raise
                time.sleep(attempt+1)
    def get(url):
        parsed = urlsplit(url)
        headers = {'User-Agent':'Madabase release QA/1.0 (read-only; no analytics JavaScript)'}
        target = url
        if origin:
            base = args.origin_main if parsed.hostname == 'madabase.com' else args.origin_affiliate
            target = base.rstrip('/') + parsed.path + (('?' + parsed.query) if parsed.query else '')
            headers.update({'Host':parsed.netloc,'X-Forwarded-Host':parsed.netloc,'X-Forwarded-Proto':'https'})
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({})) if origin else urllib.request.build_opener()
        return read_only(opener, urllib.request.Request(target,headers=headers))
    def check(item):
        errors=[]
        url=item['url']; host=urlsplit(url).hostname
        try:
            status,raw,headers=get(url);body=raw.decode();decoded=html.unescape(body).replace("<!-- -->","");page=Page();page.feed(body)
            errors.extend('marker:'+m for m in item.get('markers',[]) if m not in decoded)
            errors.extend('forbidden:'+m for m in item.get('negativeMarkers',[]) if m in decoded)
            if page.canonical != item.get('canonical',url.split('?')[0]):errors.append('canonical')
            noindex='noindex' in (page.meta.get('robots','')+' '+headers.get('X-Robots-Tag','')).lower()
            if noindex != item.get('noindex',False):errors.append('indexability-changed')
            if host != 'madabase.com' and artifacts['affiliate']['buildId'] not in body:errors.append('build-id')
            for source in page.jsonld:
                try:json.loads(source)
                except ValueError:errors.append('jsonld-syntax')
            merchant_positions=[]
            for link in page.links:
                target=urlsplit(link.get('href',''));query=parse_qs(target.query)
                is_amazon=target.hostname=='amazon.com' or (target.hostname or '').endswith('.amazon.com')
                if link.get('data-commerce-product','').startswith("setup-"):
                    target_host=offers.get(link.get("href"))
                    if target_host is None or host not in (target_host,"madabase.com") or query.get("tag")!=[TAGS[target_host]]:errors.append("project-attribution")
                elif is_amazon and query.get('tag') and query['tag'] != [TAGS.get(host)]:errors.append('attribution')
                if 'data-commerce-product' in link:
                    merchant_positions.append(decoded.find('data-commerce-product="'+link['data-commerce-product']+'"'))
                    if not {'sponsored','nofollow'}.issubset(link.get('rel','').split()):errors.append('purchase-rel')
            if url.endswith('/setups'):
                expected={u for u,h in offers.items() if host in ('madabase.com',h)}
                found=[x['href'] for x in page.links if x.get('data-commerce-product','').startswith('setup-')]
                if set(found)!=expected or len(found)!=len(expected):errors.append('project-inventory')
            if url.endswith('/guides/tapo-p125m-vs-p110m'):
                models=[link['href'] for link in page.links if link.get('href','').startswith('/reviews/')]
                if sorted(models)!=['/reviews/tapo-p110m-energy-monitoring-smart-plug','/reviews/tapo-p125m-matter-smart-plug']:errors.append('exact-model-paths')
            for slug,asin in [('tapo-p110m-energy-monitoring-smart-plug','B0DKG52WQ4'),('tapo-p125m-matter-smart-plug','B0BXMNJDW3')]:
                if url.endswith('/reviews/'+slug):
                    targets=[urlsplit(link['href']).path for link in page.links if link.get('data-commerce-product')==slug and urlsplit(link['href']).hostname=='www.amazon.com']
                    if not targets or set(targets)!={'/dp/'+asin}:errors.append('exact-retail-model')
            if item.get('noMerchantCta') and merchant_positions:errors.append('paused-purchase-cta')
            if item.get('scopeBeforeMerchant'):
                positions=[decoded.find(m) for m in item['markers']]
                if not merchant_positions or max(positions)>=min(merchant_positions):errors.append('scope-after-cta')
            if not page.meta.get('description'):errors.append('missing-description')
            return {'url':url,'status':status,'cache':headers.get('CF-Cache-Status'),'errors':sorted(set(errors)),'assets':page.assets if args.assets and url in known else []}
        except Exception as exc:return {'url':url,'errors':[str(exc)],'assets':[]}
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:results=list(pool.map(check,items))
    membership=[]
    for previous in json.loads((HERE/'sitemap-before.json').read_text()):
        host=previous['host'];errors=[]
        try:
            status,raw,headers=get('https://'+host+'/sitemap.xml')
            normalize=lambda u: u[:-1] if urlsplit(u).path == '/' else u
            actual={normalize(n.text) for n in ET.fromstring(raw).findall('s:url/s:loc',{'s':'http://www.sitemaps.org/schemas/sitemap/0.9'})}
            baseline={normalize(u) for u in previous['urls']}
            expected=baseline-set(json.loads((HERE/'new-moves.json').read_text()))
            added=sorted(actual-expected);removed=sorted(expected-actual)
            if added or removed:errors.append('sitemap-membership-changed')
            if any('/search' in u for u in actual):errors.append('search-in-sitemap')
            membership.append({'host':host,'urls':len(actual),'plannedMerges':len(baseline-expected),'added':added,'removed':removed,'errors':errors})
        except Exception as exc:membership.append({'host':host,'errors':[str(exc)]})
    redirect_results=[]
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl): return None
    def verify_redirect(row):
        url=row['url']; parsed=urlsplit(url); target=url; headers={'User-Agent':'Madabase release QA'}; errors=[]
        if origin:
            base=args.origin_main if parsed.hostname=='madabase.com' else args.origin_affiliate
            target=base.rstrip('/')+parsed.path
            headers.update({'Host':parsed.netloc,'X-Forwarded-Host':parsed.netloc,'X-Forwarded-Proto':'https'})
        try:
            opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect()) if origin else urllib.request.build_opener(NoRedirect())
            status,location=read_only(opener, urllib.request.Request(target,headers=headers), redirect=True)
            if location and location.startswith('/'): location='https://'+parsed.netloc+location
            if status!=row['status'] or location!=row['location']:errors.append('redirect-mismatch')
            return dict({'url':url,'status':status,'location':location,'errors':errors})
        except Exception as exc:return dict({'url':url,'errors':[str(exc)]})
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        redirect_results=list(pool.map(verify_redirect,ledger.get('redirectChecks',[])))
    asset_results=[]
    if args.assets:
        assets={('https://'+urlsplit(row['url']).netloc+asset) if asset.startswith('/') else asset for row in results for asset in row['assets'] if '/_next/static/' in asset}
        for url in sorted(assets):
            try:
                status,body,headers=get(url)
                asset_results.append({'url':url,'status':status,'errors':[] if body else ['empty-asset']})
            except Exception as exc:asset_results.append({'url':url,'errors':[str(exc)]})
    for row in results:row.pop('assets',None)
    failures=[r for r in results+membership+asset_results+redirect_results if r['errors']]
    output={'mode':'origin' if origin else 'public','full':args.full,'buildIds':{a:v['buildId'] for a,v in artifacts.items()},'checked':len(results),'sitemaps':membership,'redirects':redirect_results,'assetsChecked':len(asset_results),'failed':len(failures),'failures':failures,'results':results,'assets':asset_results,'retailerLinksFollowed':False,'javascriptExecuted':False}
    Path(args.output).write_text(json.dumps(output,indent=2)+'\n')
    print(json.dumps({k:output[k] for k in ['mode','full','checked','assetsChecked','failed','failures']}),flush=True)
    raise SystemExit(bool(failures))
if __name__=='__main__':main()
