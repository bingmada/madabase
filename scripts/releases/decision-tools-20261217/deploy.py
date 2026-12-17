"""Publish the authorized Main + Affiliate shopping remediation and decision tools as one recoverable transaction. No server build or retired-service change. Shopping allowlist expansion is checked separately."""
import urllib.error
import html, argparse, fcntl, hashlib, json, os, re, shutil, signal, subprocess, tarfile, time, urllib.request
from pathlib import Path
HERE=Path(__file__).resolve().parent
STATE=Path('/var/tmp/madabase-decision-tools-20261217')
CAPACITY=HERE.parent/'checkpoint-20261027'/'check-release-capacity.mjs'
ARTIFACTS=json.loads((HERE/'artifact.json').read_text())['artifacts']
HOSTS={'main':['madabase.com'],'affiliate':['network.madabase.com','smarthome.madabase.com','homeoffice.madabase.com','baby.madabase.com','pets.madabase.com']}
PORTS={'main':3008,'affiliate':3011,'test':3009}
WATCHDOG='madabase-decision-tools-20261217-recovery'
def run(args,timeout=30):return subprocess.check_output(args,text=True,stderr=subprocess.STDOUT,timeout=timeout).strip()
def unit(app):return 'madabase-'+app+'.service'
def prop(app,name):return run(['systemctl','show',unit(app),'--property='+name,'--value'])
def save(name,data):
 path=STATE/name;temp=path.with_suffix('.tmp');temp.write_text(json.dumps(data,indent=2)+'\n');temp.chmod(0o600);os.replace(temp,path)
def load(name):return json.loads((STATE/name).read_text())
def probe():
 p=subprocess.run(['node',str(CAPACITY),'--candidate-mib=512'],capture_output=True,text=True,timeout=10)
 data=json.loads(p.stdout)
 if p.returncode not in [0,1]:raise RuntimeError('Capacity probe failed')
 return data
def forecast(apps):
 capacity=probe();reclaimed=0
 for app in apps:
  pid=prop(app,'MainPID')
  if not pid.isdigit() or int(pid)<=0:raise RuntimeError('No running baseline '+app)
  value=re.search(r'^Pss_Anon:\s+(\d+) kB$',Path('/proc/'+pid+'/smaps_rollup').read_text(),re.M)
  if not value:raise RuntimeError('Anonymous-memory evidence unavailable')
  reclaimed+=int(value[1])/1024
 projected=capacity['availableMiB']+reclaimed
 headroom=capacity['sliceHeadroomMiB']
 if projected<768 or capacity['pressureAvg10']>=1 or (headroom!='unlimited' and headroom+reclaimed<768):raise RuntimeError('Insufficient forecast; no service stopped')
 return {'capacity':capacity,'reclaimedAnonymousMiB':reclaimed,'projectedMiB':projected,'requiredMiB':768}
def gate():
 result=probe()
 if not result['passed']:raise RuntimeError('Actual capacity gate failed: '+json.dumps(result))
 return result
def get(app,path='/',host=None):
 host=host or HOSTS.get(app,['test.madabase.com'])[0]
 request=urllib.request.Request('http://127.0.0.1:'+str(PORTS[app])+path,headers={'Host':host,'X-Forwarded-Host':host,'X-Forwarded-Proto':'https','User-Agent':'Madabase discovery release QA/1.0'})
 with urllib.request.urlopen(request,timeout=6) as r:
  body=r.read().decode(errors='replace')
  if r.status!=200:raise RuntimeError('HTTP health failure '+app+path)
  return body,dict(r.headers)
def ready(app):
 deadline=time.monotonic()+20
 while True:
  try:return get(app)
  except Exception:
   if time.monotonic()>=deadline:raise
   time.sleep(.5)
def verify(app):
 ledger=json.loads((HERE/'release-urls.json').read_text())
 expected=ARTIFACTS[app]['buildId']
 runtime=Path(prop(app,'WorkingDirectory'))/'apps'/app
 dist=ARTIFACTS[app]['distDir']
 if dist!='.next-release' or '"distDir":"./'+dist+'"' not in (runtime/'server.js').read_text():raise RuntimeError('Runtime dist configuration mismatch '+app)
 if (runtime/dist/'BUILD_ID').read_text().strip()!=expected:raise RuntimeError('Runtime build identity mismatch '+app)
 count=0
 for check in ledger[app+'Checks']:
  body,headers=get(app,check['path'],check['host'])
  if not all(marker in html.unescape(body).replace('<!-- -->','') for marker in check['markers']):raise RuntimeError('Content fingerprint failed '+check['path'])
  if any(marker in html.unescape(body) for marker in check.get('negativeMarkers',[])):raise RuntimeError('Forbidden content fingerprint '+check['path'])
  if check.get('canonical') and 'rel="canonical" href="'+check['canonical']+'"' not in body:raise RuntimeError('Canonical failed '+check['path'])
  if expected not in body and app=='affiliate':raise RuntimeError('Build identity failed '+check['path'])
  count+=1
 for host in HOSTS[app]:
  get(app,host=host);body,_=get(app,'/sitemap.xml',host)
  if '<loc>' not in body or '/search' in body:raise RuntimeError('Sitemap failed '+host)
 return {'criticalPages':count,'hostSitemaps':len(HOSTS[app]),'buildId':expected}
def verify_shopping_api():
 results=[]
 for app,host,site in [('main','madabase.com','main'),('affiliate','network.madabase.com','network'),('affiliate','smarthome.madabase.com','smarthome')]:
  payload={'eventType':'shopping_model_open','sessionId':'12345678-1234-4234-8234-123456789012','site':site,'path':'/','releaseId':'shopping-20261205','device':'desktop','channel':'direct','source':'direct','campaign':'','productSlug':'network:tp-link-deco-be63-wifi-7-mesh','merchant':'','position':'card'}
  if site=='network':payload.update(eventType='decision_complete',path='/guides/deco-be63-ethernet-backhaul-setup',releaseId='decision-20261217',productSlug='',position='keep')
  if site=='smarthome':payload.update(path='/guides/tapo-p125m-vs-p110m',releaseId='decision-20261217',productSlug='smarthome:tapo-p125m-matter-smart-plug',position='tapo-choice')
  request=urllib.request.Request('http://127.0.0.1:'+str(PORTS[app])+'/api/shopping-events',data=json.dumps(payload).encode(),headers={'Host':host,'Origin':'https://'+host,'Referer':'https://'+host+'/?madabase-qa=release','Content-Type':'application/json','User-Agent':'Madabase release QA'})
  with urllib.request.urlopen(request,timeout=8) as response: data=json.load(response)
  if not data.get('validated') or data.get('persisted') is not False or data.get('reason')!='qa_visit':raise RuntimeError('QA collector validation failed '+app)
  results.append({'app':app,**data})
 return results
def install(app,suffix):
 target=Path('/etc/systemd/system')/unit(app);temporary=target.with_suffix('.service.journey-tmp')
 shutil.copyfile(STATE/(app+'.service.'+suffix),temporary);temporary.chmod(0o644);os.replace(temporary,target)
def retarget_unit(config,old,new):
 if Path(old).parent!=Path(new).parent:raise RuntimeError('Runtime release roots differ')
 lines=config.splitlines(keepends=True)
 for field in ['WorkingDirectory','ReadWritePaths']:
  expected=field+'='+old
  matches=[index for index,line in enumerate(lines) if line.rstrip('\r\n')==expected]
  if len(matches)!=1:raise RuntimeError('Unit drift '+field)
  index=matches[0];ending=lines[index][len(lines[index].rstrip('\r\n')):]
  lines[index]=field+'='+new+ending
 return ''.join(lines)
def switch_current_pointers(record,restore=False):
 for app,paths in record['apps'].items():
  pointer=paths.get('currentSymlink')
  if not pointer:continue
  path=Path(pointer['path']);destination=pointer['previousTarget'] if restore else paths['new']
  resolved_destination=(path.parent/destination).resolve()
  if path.is_symlink() and path.resolve()==resolved_destination:continue
  expected=Path(paths['new'] if restore else paths['old']).resolve()
  if not path.is_symlink() or path.resolve()!=expected:raise RuntimeError('Current pointer drift '+app)
  temporary=path.with_name('.current-decision-tools-20261217-tmp')
  if temporary.exists() or temporary.is_symlink():raise RuntimeError('Current pointer staging already exists '+app)
  temporary.symlink_to(destination);os.replace(temporary,path)
def verify_retirement():
 results=[]
 for host in ['tools.madabase.com','test.madabase.com','style.madabase.com','wellness.madabase.com','costumes.madabase.com']:
  request=urllib.request.Request('http://127.0.0.1/',headers={'Host':host,'User-Agent':'Madabase release retirement QA'})
  try:
   with urllib.request.urlopen(request,timeout=6) as r: status=r.status
  except urllib.error.HTTPError as error:status=error.code
  if status!=410:raise RuntimeError('Retirement response changed '+host+' '+str(status))
  results.append({'host':host,'status':status})
 return {'status':'retired_origin_verified','method':'read-only origin response; no retirement replay','results':results}
def prepare(revision):
 if not re.fullmatch(r'[0-9a-f]{40}',revision):raise RuntimeError('Explicit source commit required')
 if not run(['node','--version']).startswith('v20.'):raise RuntimeError('Node 20 required')
 run(['node',str(HERE.parent/'checkpoint-20261027'/'commerce-schema.mjs'),'--check','--runtime='+prop('affiliate','WorkingDirectory')],timeout=25)
 if run(['git','-C',str(HERE.parents[2]),'rev-parse','HEAD'])!=revision:raise RuntimeError('Git checkout is not the pinned revision')
 run(['node',str(HERE/'shopping-schema.mjs'),'--check','--runtime='+prop('affiliate','WorkingDirectory')],timeout=25)
 retirement=verify_retirement()
 if STATE.exists():raise RuntimeError('State exists; inspect prior transaction')
 STATE.mkdir(mode=0o700)
 record={'revision':revision,'status':'preparing','apps':{}}
 for app in ['main','affiliate']:
  if prop(app,'ActiveState')!='active':raise RuntimeError('Baseline inactive '+app)
  old=prop(app,'WorkingDirectory');get(app)
  archive=HERE.parents[2]/'apps'/app/'.release'/(app+'-runtime.tgz')
  digest=hashlib.sha256(archive.read_bytes()).hexdigest()
  if digest!=ARTIFACTS[app]['sha256']:raise RuntimeError('Archive hash mismatch '+app)
  target=Path('/srv/madabase-'+app+'/releases/decision-tools-20261217-'+revision)
  if target.exists() or target.is_symlink():raise RuntimeError('Immutable release exists '+app)
  with tarfile.open(archive) as tar:
   for member in tar.getmembers():
    name=Path(member.name)
    if name.is_absolute() or '..' in name.parts or not (member.isfile() or member.isdir()) or any(part == '.env' or part.startswith('.env.') for part in name.parts):raise RuntimeError('Unsafe archive member')
   target.mkdir(parents=True);tar.extractall(target)
  if not (target/'start.mjs').is_file():raise RuntimeError('Runtime entry missing')
  old_static=list((Path(old)/'apps'/app).glob('.next*/static'));new_static=list((target/'apps'/app).glob('.next*/static'))
  if len(old_static)!=1 or len(new_static)!=1:raise RuntimeError('Static roots ambiguous')
  for static,base in [(old_static[0],Path(old)),(new_static[0],target)]:
   current=static
   while current!=base:
    if current.is_symlink():raise RuntimeError('Unsafe static root '+str(static))
    current=current.parent
  retained=0
  for file in old_static[0].rglob('*'):
   if file.is_symlink() or not (file.is_file() or file.is_dir()) or any(part == '.env' or part.startswith('.env.') for part in file.relative_to(old_static[0]).parts):raise RuntimeError('Unsafe retained static asset '+str(file))
   if file.is_file() and not any(x.startswith('._') for x in file.parts):
    destination=new_static[0]/file.relative_to(old_static[0])
    if destination.exists():
     if hashlib.sha256(file.read_bytes()).digest()!=hashlib.sha256(destination.read_bytes()).digest():raise RuntimeError('Static resource path/hash collision '+str(destination))
    else:destination.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(file,destination);retained+=1
  run(['chown','-R','madabase:madabase',str(target)])
  config=(Path('/etc/systemd/system')/unit(app)).read_text()
  after=retarget_unit(config,old,str(target))
  (STATE/(app+'.service.before')).write_text(config)
  (STATE/(app+'.service.after')).write_text(after)
  record['apps'][app]={'old':old,'new':str(target),'sha256':digest,'retainedAssets':retained,'unitBeforeSha256':hashlib.sha256(config.encode()).hexdigest(),'unitAfterSha256':hashlib.sha256(after.encode()).hexdigest(),'baselinePid':prop(app,'MainPID'),'runtimeHashes':{str(file.relative_to(target)):hashlib.sha256(file.read_bytes()).hexdigest() for file in [target/'start.mjs',target/'apps'/app/'server.js',target/'apps'/app/'.next-release'/'BUILD_ID']}}
  pointer=Path('/srv/madabase-'+app+'/current')
  if pointer.exists() or pointer.is_symlink():
   if not pointer.is_symlink() or pointer.resolve()!=Path(old).resolve():raise RuntimeError('Baseline current pointer drift '+app)
   record['apps'][app]['currentSymlink']={'path':str(pointer),'previousTarget':os.readlink(pointer)}
 save('retirement-infra.json',retirement)
 record['status']='prepared';save('transaction.json',record);print(json.dumps(record),flush=True)
def recover_locked():
 record=load('transaction.json')
 if record['status'] in ['origin-verified','rolled-back']:return
 errors=[]
 for app in ['affiliate','main']:
  try:run(['systemctl','stop',unit(app)])
  except Exception as error:errors.append(str(error))
 for app in ['main','affiliate']:
  try:install(app,'before')
  except Exception as error:errors.append(str(error))
 try:switch_current_pointers(record,restore=True)
 except Exception as error:errors.append(str(error))
 try:run(['systemctl','daemon-reload'])
 except Exception as error:errors.append(str(error))
 for app in ['main','affiliate']:
  try:run(['systemctl','start',unit(app)]);ready(app)
  except Exception as error:errors.append(str(error))
 record.update(status='rollback-failed' if errors else 'rolled-back',rolledBackAt=time.time(),recoveryErrors=errors);save('transaction.json',record)
 if errors:raise RuntimeError('Recovery needs attention: '+'; '.join(errors))

def recover():
 with (STATE/'activation.lock').open('a') as lock:
  fcntl.flock(lock,fcntl.LOCK_EX);recover_locked()
def rollback():
 with (STATE/'activation.lock').open('a') as lock:
  fcntl.flock(lock,fcntl.LOCK_EX)
  record=load('transaction.json')
  if record['status']=='origin-verified':
   record['status']='manual-rollback-requested';save('transaction.json',record)
  recover_locked()

def activate():
 # Launch only inside the bounded transient service described in README; it exits
 # before the independent recovery timer, releasing the activation lock on a hang.
 with (STATE/'activation.lock').open('a') as lock:
  fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
  record=load('transaction.json')
  if record['status']!='prepared':raise RuntimeError('Expected prepared transaction')
  if load('retirement-infra.json')['status']!='retired_origin_verified':raise RuntimeError('Retired proxy/services gate not passed')
  apps=['main','affiliate']
  for retired in ['test','tools','wellness']:
   if prop(retired,'ActiveState')=='active':raise RuntimeError('Retired service still active '+retired)
  for app in ['main','affiliate']:
   paths=record['apps'][app]
   if prop(app,'WorkingDirectory')!=paths['old'] or prop(app,'MainPID')!=paths['baselinePid'] or prop(app,'ActiveState')!='active':raise RuntimeError('Production changed after prepare')
   for suffix,key in [('before','unitBeforeSha256'),('after','unitAfterSha256')]:
    if hashlib.sha256((STATE/(app+'.service.'+suffix)).read_bytes()).hexdigest()!=paths[key]:raise RuntimeError('Prepared unit drift '+app)
   if hashlib.sha256((Path('/etc/systemd/system')/unit(app)).read_bytes()).hexdigest()!=paths['unitBeforeSha256']:raise RuntimeError('Live unit drift '+app)
   for relative,digest in paths['runtimeHashes'].items():
    if hashlib.sha256((Path(paths['new'])/relative).read_bytes()).hexdigest()!=digest:raise RuntimeError('Prepared runtime drift '+app)
  measured=forecast(apps)
  run(['systemd-run','--unit='+WATCHDOG,'--on-active=240s','--timer-property=AccuracySec=1s','--property=RuntimeMaxSec=240','--property=MemoryMax=128M','--property=MemorySwapMax=0','--property=Restart=no','/usr/bin/python3',str(Path(__file__).resolve()),'recover'])
  def interrupted(signum,frame):raise RuntimeError('Release interrupted')
  signal.signal(signal.SIGTERM,interrupted);signal.signal(signal.SIGINT,interrupted)
  try:
   record.update(status='switching',startedAt=time.time(),forecast=measured,retiredServicesLeftStopped=True);save('transaction.json',record)
   for app in apps:run(['systemctl','stop',unit(app)])
   record['gates']={};record['verification']={}
   for app in ['main','affiliate']:
    record['gates'][app]=gate();save('transaction.json',record)
    install(app,'after');run(['systemctl','daemon-reload']);run(['systemctl','start',unit(app)]);ready(app)
    record['verification'][app]=verify(app);save('transaction.json',record)
   record['shoppingApi']=verify_shopping_api();save('transaction.json',record)
   switch_current_pointers(record)
   record.update(status='origin-verified',completedAt=time.time(),currentPointersVerified=True);save('transaction.json',record);print(json.dumps(record),flush=True)
  except BaseException:
   recover_locked();raise
  finally:
   if load('transaction.json')['status'] in ['origin-verified','rolled-back']:subprocess.run(['systemctl','stop',WATCHDOG+'.timer'],capture_output=True,timeout=10)
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('action',choices=['prepare','activate','recover','rollback']);parser.add_argument('--revision');args=parser.parse_args()
 if args.action=='prepare':prepare(args.revision)
 elif args.action=='activate':activate()
 elif args.action=='rollback':rollback()
 else:recover()
