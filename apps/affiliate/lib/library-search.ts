import {searchContent,type SearchEntry} from "../../shared/content-search";
import {entryTopic,topicsForSite} from "./discovery-topics";
import {siteSearchIndex} from "./site-search";
import type {SiteKey} from "./types";

export type LibraryResult = {items:SearchEntry[];total:number;topics:Array<{id:string;label:string}>};
export function librarySearch(site:SiteKey, filters:{category?:string;query?:string;kind?:string;topic?:string;limit?:number} = {}):LibraryResult {
  const entries=siteSearchIndex(site).filter(entry=>!filters.category||entry.category===filters.category);
  const topics=topicsForSite(site).filter(topic=>entries.some(entry=>entryTopic(entry)===topic.id)).map(({id,label})=>({id,label}));
  if(entries.some(entry=>entryTopic(entry)==="other"))topics.push({id:"other",label:"Other questions"});
  const results=searchContent(entries,filters.query??"",{kind:filters.kind??""}).filter(entry=>!filters.topic||entryTopic(entry)===filters.topic);
  // Search full text on the server; send only the results a reader requested.
  const items=results.slice(0,Math.min(300,Math.max(12,filters.limit??12))).map(entry=>({site:entry.site,kind:entry.kind,title:entry.title,summary:entry.summary,href:entry.href,category:entry.category}));
  return {items,total:results.length,topics};
}
