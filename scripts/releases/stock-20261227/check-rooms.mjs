// Use the previously deployed rendered HTML to verify the actual destination,
// independently of the new site code. Never make a retailer request.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadAffiliateTypescript as load} from "../../../apps/affiliate/scripts/lib/load-affiliate-typescript.mjs";
const pages=JSON.parse(readFileSync(process.argv[2]));
const next=JSON.parse(readFileSync(process.argv[3]));
const lib=name=>load('../../lib/'+name+'.ts');
const all=lib("shopping-catalog").allShoppingChoices();
const report={};
for(const [site,scene] of Object.entries(load("../../../shared/room-data.ts").scenes)){
  const host=(site==="pet"?"pets":site)+".madabase.com", origin="https://"+host;
  const choices=all.filter(choice=>choice.site===site);
  const purchases=lib('catalog-purchase').catalogPurchases(site,choices);
  const destinations={};
  for (const choice of choices){
    const purchase=purchases[choice.id];
    assert.equal(Boolean(purchase),choice.retailerLinkProvided,choice.id);
    if(!purchase)continue;
    const {offer,product}=purchase;
    const previous=pages[choice.href].merchants.filter(([url,rel,slug])=>slug===product.slug&&url.replace('B09X8R4PZH','B08KYLR6WG')===offer.url&&rel.includes('sponsored'));
    assert(previous.length,choice.id);
    destinations[product.slug]=createHash("sha256").update(offer.url).digest("hex");
  }
  const spots=scene.spots.map(([slug])=>slug);
  assert.equal(new Set(spots).size,spots.length);
  for(const slug of spots)assert(destinations[slug],slug);
  const paths=scene.resources.map(([, ,path])=>path);
  for(const path of paths){
    assert(next[origin+"/"].links.includes(origin+path),path);
    assert.equal(next[origin+path]?.status,200,path);
  }
  report[host]={site,models:choices.length,purchasable:Object.keys(purchases).length,spots,paths,destinations};
}
assert.equal(all.length,128);
assert.equal(Object.values(report).reduce((sum,row)=>sum+row.purchasable,0),110);
console.log(JSON.stringify(report,null,2));
