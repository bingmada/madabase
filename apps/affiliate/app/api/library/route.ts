import {NextResponse} from "next/server";
import {librarySearch} from "@/lib/library-search";
import {searchSites} from "@/lib/site-search";
import type {SiteKey} from "@/lib/types";

export async function GET(request:Request) {
  const query=new URL(request.url).searchParams;
  const site=query.get("site") as SiteKey;
  const text=query.get("q")??"",kind=query.get("kind")??"",category=query.get("category")??"",topic=query.get("topic")??"";
  const limit=Number(query.get("limit")??12);
  const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex"};
  if(!searchSites.includes(site)||text.length>120||!["","guide","product","comparison","tool","topic"].includes(kind)||!/^[-a-z0-9]{0,60}$/.test(category)||!/^[-a-z0-9]{0,60}$/.test(topic)||!Number.isInteger(limit)||limit<12||limit>300)return NextResponse.json({error:"Invalid library filters"},{status:400,headers});
  return NextResponse.json(librarySearch(site,{query:text,kind,category,topic,limit}),{headers});
}
