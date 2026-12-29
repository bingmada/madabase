import rows from "@/config/fit-directory.json";
import { Disclosure } from "../../shared/setups/BrandLink";
import type { SiteKey } from "@/lib/types";
import { AffiliateButton } from "./AffiliateButton";
type Item = typeof rows[number]["items"][number];
function Model({site,item,position}:{site:SiteKey;item:Item;position:string}) {
  return <li>
    <div><strong>{item.name}</strong><br/><a href={item.path}>Read the fit checks →</a></div>
    <AffiliateButton site={site} product={{name:item.name,slug:item.slug,asin:item.asin,specs:{}}}
      offer={{merchant:"Amazon US",url:item.href,label:"Amazon US",priceNote:""}} position={position} resolveCreatorsListing={false} appearance="card"/>
  </li>;
}
export function PartsShelf({site,category}:{site:SiteKey;category:string}) {
  const groups=rows.filter(row=>row.site===site && row.category===category);
  if(!groups.length)return null;
  return <section className="parts-shelf" id="by-task">
    <h2>Shop by task</h2><Disclosure/>
    {groups.map(group=><details key={group.title} open={groups.length===1}>
      <summary>{group.title} <small>({group.items.length})</small></summary>
      <p>{group.note}</p>
      <ul>{group.items.map(item=><Model site={site} key={item.asin} item={item} position="category-task"/>)}</ul>
    </details>)}
  </section>;
}
const related: Record<string,[string,string,string]> = {
  "breast-milk-storage-bags-buying-guide":["B08H9QJVNZ","Pumping away from home?","For an occasional manual session, check shield fit and whether you need a separate collection bottle. Keep your current pump if the only problem is freezer space."],
  "2-5g-vs-10g-switch-for-home-nas-guide":["B09M7KSZB2","One uplink and four wired endpoints","Count the NAS, the router and every client. This five-port example fits one NAS and three clients with an uplink. Check their interfaces before paying for 10G."],
  "rfid-feeder-vs-microchip-feeder-guide":["B00O0UIPTY","Separate access from portion control","This option covers a prepared bowl. It won’t dispense the next meal. Check the chip type and watch for a second cat reaching around the first."]
};
export function guidePart(site: SiteKey, slug: string) {
  if(!Object.hasOwn(related,slug))return null;
  const [asin,title,note]=related[slug];
  const item=rows.filter(row=>row.site===site).flatMap(row=>row.items).find(x=>x.asin===asin);
  return item ? { item, title, note } : null;
}
export function RelatedPart({site,slug}:{site:SiteKey;slug:string}) {
  const part = guidePart(site, slug);
  if (!part) return null;
  const { item, title, note } = part;
  return <aside id="guide-related-part" className="parts-shelf"><h2>{title}</h2><p>{note}</p><Disclosure/><ul><Model site={site} item={item} position="guide-task-fit"/></ul></aside>;
}
