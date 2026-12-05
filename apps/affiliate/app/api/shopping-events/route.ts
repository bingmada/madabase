import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { automationAgent } from "../../../../../shared/shopping-events";
import { hasQaParameters } from "../../../../../shared/analytics-traffic";
import { validateShoppingEvent } from "@/lib/shopping-events";
import { allShoppingChoices } from "@/lib/shopping-catalog";
import { getAffiliatePrisma, hasDatabaseUrl } from "@/lib/db";

const headers={"Cache-Control":"private, no-store"};
let catalog:ReturnType<typeof allShoppingChoices>|undefined;
export async function POST(request:Request) {
  let requestHost=request.headers.get("host")||new URL(request.url).host;
  // Next's patched fetch normalizes Host. Accept the Main collector's fixed
  // host only on the loopback listener; never trust this header on public hosts.
  const internalHost=request.headers.get("x-madabase-collector-host");
  if(/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(requestHost)&&internalHost&&/^(madabase\.com|localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?)$/.test(internalHost))requestHost=internalHost;
  let host:string;
  try {
    host=new URL(`https://${requestHost}`).hostname;
    const origin=request.headers.get("origin");
    if(request.headers.get("sec-fetch-site")==="cross-site"||(origin&&new URL(origin).host!==requestHost)) return NextResponse.json({ok:false,reason:"origin_mismatch"},{status:403,headers});
  } catch {return NextResponse.json({ok:false},{status:400,headers});}
  if(!request.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ok:false},{status:415,headers});
  const reader=request.body?.getReader(); let size=0,raw="";
  if(!reader) return NextResponse.json({ok:false},{status:400,headers});
  const decoder=new TextDecoder();
  for(;;) {const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return NextResponse.json({ok:false},{status:413,headers});}raw+=decoder.decode(value,{stream:true});}
  raw+=decoder.decode(); let body:unknown;try{body=JSON.parse(raw);}catch{return NextResponse.json({ok:false},{status:400,headers});}
  const payload=validateShoppingEvent(body,host,catalog??=(allShoppingChoices()));
  if(!payload) return NextResponse.json({ok:false,reason:"invalid_event"},{status:400,headers});
  let qa=host==="localhost"||host==="127.0.0.1"||host.endsWith(".localhost")||(request.headers.get("cookie")||"").split("; ").includes("madabase_qa=1");
  try{qa ||=hasQaParameters(new URL(request.headers.get("referer")||request.url).search);}catch{ /* No referrer. */ }
  if(qa||automationAgent.test(request.headers.get("user-agent")||"")||request.headers.get("dnt")==="1"||request.headers.get("sec-gpc")==="1") return NextResponse.json({ok:true,persisted:false,validated:true,reason:qa?"qa_visit":"excluded_traffic"},{headers});
  if(!hasDatabaseUrl()) return NextResponse.json({ok:true,persisted:false,reason:"database_unavailable"},{status:202,headers});
  const id=createHash("sha256").update(JSON.stringify([payload.sessionId,payload.site,payload.path,payload.releaseId,payload.eventType,payload.productSlug,payload.position])).digest("hex");
  try{await getAffiliatePrisma().commerceEvent.upsert({where:{id},update:{},create:{id,...payload}});return NextResponse.json({ok:true,persisted:true},{headers});}
  catch{console.error("shopping_event_not_persisted",{site:payload.site,eventType:payload.eventType});return NextResponse.json({ok:true,persisted:false,reason:"persistence_failed"},{status:202,headers});}
}
