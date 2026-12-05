import { NextResponse } from "next/server";

// Same-origin browser API. Only the local Affiliate runtime owns persistence.
// Neither the destination nor forwarded Host can be selected by the payload.
export async function POST(request:Request) {
  const headers={"Cache-Control":"private, no-store"};
  const host=request.headers.get("host")||new URL(request.url).host;
  try {
    const name=new URL(`http://${host}`).hostname, origin=request.headers.get("origin");
    if(!["madabase.com","localhost","127.0.0.1"].includes(name)||(origin&&new URL(origin).host!==host)||request.headers.get("sec-fetch-site")==="cross-site") return NextResponse.json({ok:false},{status:403,headers});
    if(!request.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ok:false},{status:415,headers});
    const reader=request.body?.getReader();if(!reader)return NextResponse.json({ok:false},{status:400,headers});
    let size=0,body="";const decoder=new TextDecoder();
    for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return NextResponse.json({ok:false},{status:413,headers});}body+=decoder.decode(value,{stream:true});}
    body+=decoder.decode();
    const forwarded:Record<string,string>={"content-type":"application/json","x-madabase-collector-host":host,"origin":origin||`http://${host}`};
    for(const key of ["user-agent","referer","dnt","sec-gpc"]) {const value=request.headers.get(key);if(value)forwarded[key]=value;}
    if((request.headers.get("cookie")||"").split("; ").includes("madabase_qa=1"))forwarded.cookie="madabase_qa=1";
    const response=await fetch(`${process.env.MADABASE_AFFILIATE_INTERNAL_ORIGIN||"http://127.0.0.1:3011"}/api/shopping-events`,{method:"POST",headers:forwarded,body,cache:"no-store",signal:AbortSignal.timeout(2500)});
    return NextResponse.json(await response.json(),{status:response.status,headers});
  }catch{return NextResponse.json({ok:true,persisted:false,reason:"collector_unavailable"},{status:202,headers});}
}
