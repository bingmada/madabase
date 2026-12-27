"""Synthetic QA requests; never records these tests as shopping traffic."""
import argparse,json,urllib.request,urllib.error
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--main',required=True);p.add_argument('--affiliate',required=True);p.add_argument('--output',required=True);a=p.parse_args();out=[]
base={'eventType':'shopping_model_open','sessionId':'12345678-1234-4234-8234-123456789012','site':'main','path':'/','releaseId':'shopping-20261205','device':'desktop','channel':'direct','source':'direct','campaign':'','productSlug':'network:tp-link-deco-be63-wifi-7-mesh','merchant':'','position':'card'}
for origin,host,site in [(a.main,'madabase.com','main'),(a.affiliate,'network.madabase.com','network')]:
 for name,changes,extra in [('qa',{},{}),('invalid-model',{'productSlug':'network:invented'},{}),('cross-origin',{}, {'Origin':'https://evil.test'}),('private-query',{'path':'/?q=secret'}, {})]:
  payload={**base,'site':site,**changes};headers={'Host':host,'Origin':'https://'+host,'Referer':'https://'+host+'/?madabase-qa=release','Content-Type':'application/json','User-Agent':'Madabase release QA',**extra}
  request=urllib.request.Request(origin+'/api/shopping-events',data=json.dumps(payload).encode(),headers=headers)
  try:
   with urllib.request.urlopen(request,timeout=10)as response:status=response.status;body=json.load(response)
  except urllib.error.HTTPError as response:status=response.code;body=json.load(response)
  out.append({'host':host,'case':name,'status':status,'body':body})
identifier="setup-"+json.loads((Path(__file__).resolve().parents[3]/"apps/shared/setups/active.json").read_text())["cases"][0]["options"][0]["asin"].lower()
for path,place,item,valid in [("/", "setup-entry",identifier,True),("/setups","setup-finder",identifier,True),("/search","setup-search",identifier,True),("/setups","setup-search",identifier,False),("/setups","setup-finder","setup-b000000000",False)]:
 payload={**base,"eventType":"affiliate_click","path":path,"position":place,"productSlug":item}
 req=urllib.request.Request(a.main+"/api/shopping-events",data=json.dumps(payload).encode(),headers={"Host":"madabase.com","Origin":"https://madabase.com","Referer":"https://madabase.com"+path+"?madabase-qa=release","Content-Type":"application/json","DNT":"1","User-Agent":"Madabase QA bot/1.0"})
 try:
  with urllib.request.urlopen(req,timeout=15)as response:status=response.status;body=json.load(response)
 except urllib.error.HTTPError as response:status=response.code;body=json.load(response)
 out.append(dict(host="madabase.com",case="qa" if valid else "bad-slot-or-item",event="affiliate_click",position=place,status=status,body=body))
for site,slug,event,position,model,expected in [
 ('network','deco-be63-ethernet-backhaul-setup','decision_view','landing','',200),
 ('network','deco-be63-ethernet-backhaul-setup','decision_complete','adjust','',200),
 ('network','deco-be63-ethernet-backhaul-setup','decision_save','link','',200),
 ('network','deco-be63-ethernet-backhaul-setup','decision_complete','p125m','',400),
 ('smarthome','tapo-p125m-vs-p110m','decision_complete','keep','',200),
 ('smarthome','tapo-p125m-vs-p110m','shopping_model_open','tapo-choice','smarthome:tapo-p110m-energy-monitoring-smart-plug',200),
 ('smarthome','tapo-p125m-vs-p110m','shopping_model_open','tapo-choice','smarthome:tapo-p125m-matter-smart-plug',200),
 ('smarthome','tapo-p125m-vs-p110m','shopping_model_open','tapo-choice','smarthome:aqara-hub-m3',400)]:
 host=site+'.madabase.com'
 origin=('https://'+host if a.affiliate.startswith('https://') else a.affiliate)
 payload={**base,'site':site,'releaseId':'decision-20261217','path':'/guides/'+slug,'eventType':event,'position':position,'productSlug':model}
 request=urllib.request.Request(origin+'/api/shopping-events',data=json.dumps(payload).encode(),headers={'Host':host,'Origin':'https://'+host,'Referer':'https://'+host+'/?madabase-qa=release','Content-Type':'application/json','User-Agent':'Madabase release QA'})
 try:
  with urllib.request.urlopen(request,timeout=15) as response:status=response.status;body=json.load(response)
 except urllib.error.HTTPError as response:status=response.code;body=json.load(response)
 out.append({'host':host,'case':'qa' if expected==200 else 'wrong-choice','event':event,'position':position,'model':model,'status':status,'body':body})
passed=all(v['status']==(200 if v['case']=='qa'else 403 if v['case']=='cross-origin'else 400)for v in out)and all(v['body'].get('persisted')is False and v['body'].get('validated')for v in out if v['case']=='qa')
Path(a.output).write_text(json.dumps({'passed':passed,'results':out},indent=2)+'\n');print(json.dumps({'passed':passed,'results':out}));assert passed
