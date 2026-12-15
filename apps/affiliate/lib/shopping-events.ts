import { journeyHosts, shoppingEventTypes, shoppingPage, shoppingRelease, type ShoppingEventType } from "../../../shared/shopping-events";
import type { ShoppingChoice } from "../../shared/shopping";

export function validateShoppingEvent(body: unknown, host:string, choices:readonly ShoppingChoice[]) {
  if(!body||typeof body!=="object") return;
  const b=body as Record<string,unknown>;
  const field=(key:string,max:number)=>typeof b[key]==="string"&&(b[key] as string).length<=max ? b[key] as string : "";
  const site=field("site",20), path=field("path",220), page=shoppingPage(path);
  const local=host==="localhost"||host==="127.0.0.1";
  const type=field("eventType",40) as ShoppingEventType;
  if(!page||!journeyHosts[site]||(!local&&journeyHosts[site]!==host)||!shoppingEventTypes.includes(type)||field("releaseId",80)!==shoppingRelease) return;
  const sessionId=field("sessionId",40),device=field("device",10),channel=field("channel",10),source=field("source",64),campaign=field("campaign",64);
  if(!/^[a-f0-9-]{36}$/.test(sessionId)||!["desktop","mobile","tablet"].includes(device)||!["direct","search","social","referral","paid"].includes(channel)||!/^[a-z0-9_-]{1,64}$/i.test(source)||(campaign&&!/^[a-z0-9_-]{1,64}$/i.test(campaign))) return;
  const productSlug=field("productSlug",180),position=field("position",100);
  const scoped=site==="main"?choices:choices.filter(c=>c.site===site);
  if(["shopping_compare_add","shopping_compare_remove","shopping_model_open"].includes(type)) {
    if(!scoped.some(c=>c.id===productSlug)||!["card","comparison","image","title"].includes(position)) return;
  } else if(productSlug) return;
  if(type==="shopping_filter") {
    const [filter,value,...extra]=position.split(":");
    if(extra.length||!value) return;
    const values:Record<string,string[]>={category:["all",...Object.keys(journeyHosts).filter(s=>s!=="main")],task:["all",...scoped.map(c=>c.task)],requirement:["all",...scoped.flatMap(c=>c.requirements.map(r=>r.id))],price:["all","$","$$","$$$","$$$$"],"mesh-pack":["all","1","2","3"],"mesh-10g":["all","1","2"],query:["entered","cleared"],reset:["all"]};
    if(!values[filter]?.includes(value)) return;
  } else if(["shopping_view","shopping_compare_clear","shopping_more"].includes(type)&&position!=="browser") return;
  return {eventType:type,sessionId,site,path,...page,releaseId:shoppingRelease,device,channel,source,campaign,productSlug,merchant:"",position};
}
