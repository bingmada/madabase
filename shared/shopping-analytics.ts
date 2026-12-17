import { isQaVisit } from "./analytics-traffic";
import { automationAgent, journeyEntry, journeyHosts, shoppingPage, eventRelease, validJourneySession, type JourneySession, type ShoppingEventType } from "./shopping-events";

let fallback: JourneySession | undefined;
const sent=new Set<string>(), pending=new Set<string>();
export function analyticsExcluded() {
  return typeof window==="undefined" || isQaVisit() || navigator.webdriver || automationAgent.test(navigator.userAgent) || navigator.doNotTrack==="1" || (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true;
}
// Anonymous first-party browser session, shared only across Madabase hosts.
// No raw referrer, search text, account or device fingerprint is stored.
export function shoppingSession(): JourneySession {
  const now=Date.now(); let session=fallback;
  try {
    const cookie=document.cookie.split("; ").find(c=>c.startsWith("madabase_journey="));
    const stored=cookie?JSON.parse(decodeURIComponent(cookie.slice("madabase_journey=".length))):null;
    if(validJourneySession(stored,now)) session=stored;
  } catch { /* Memory remains available when cookies are blocked. */ }
  if(!validJourneySession(session,now)) session={id:crypto.randomUUID(),last:now,entry:journeyEntry(document.referrer,location.search)};
  session.last=now; fallback=session;
  if(Object.values(journeyHosts).includes(location.hostname)) {
    try {document.cookie=`madabase_journey=${encodeURIComponent(JSON.stringify(session))}; Domain=madabase.com; Path=/; Max-Age=1800; SameSite=Lax; Secure`;} catch { /* Optional cookie. */ }
  }
  return session;
}
export function trackShopping(eventType: ShoppingEventType, position: string, productId="") {
  if(analyticsExcluded()) return;
  const site=Object.entries(journeyHosts).find(([,host])=>host===location.hostname)?.[0];
  // Local preview is a validation endpoint only; it never writes analytics.
  const local=location.hostname==="localhost"||location.hostname==="127.0.0.1";
  if(!site&&!local || !shoppingPage(location.pathname)) return;
  const session=shoppingSession();
  const payload={eventType,sessionId:session.id,site:site??"main",path:location.pathname,releaseId:eventRelease(eventType,position),device:/iPad|Tablet|Android(?!.*Mobile)/i.test(navigator.userAgent)?"tablet":/Mobile|iPhone/i.test(navigator.userAgent)?"mobile":"desktop",...session.entry,productSlug:productId,merchant:"",position};
  const key=JSON.stringify([session.id,payload.site,payload.path,eventType,productId,position]);
  if(sent.has(key)||pending.has(key)) return;
  pending.add(key);
  const clarity=(window as Window & {clarity?:(...args:string[])=>void}).clarity;
  clarity?.("set","shopping_context",`${position}${productId?`:${productId}`:""}`);
  clarity?.("event",eventType);
  void fetch("/api/shopping-events",{method:"POST",headers:{"content-type":"application/json"},keepalive:true,body:JSON.stringify(payload)}).then(async response=>{
    const result=await response.json(); if(response.ok&&result.persisted) sent.add(key);
  }).catch(()=>{ /* Analytics never blocks navigation. */ }).finally(()=>pending.delete(key));
}
