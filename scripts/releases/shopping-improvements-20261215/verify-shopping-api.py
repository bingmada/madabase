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
passed=all(v['status']==(200 if v['case']=='qa'else 403 if v['case']=='cross-origin'else 400)for v in out)and all(v['body'].get('persisted')is False and v['body'].get('validated')for v in out if v['case']=='qa')
Path(a.output).write_text(json.dumps({'passed':passed,'results':out},indent=2)+'\n');print(json.dumps({'passed':passed,'results':out}));assert passed
