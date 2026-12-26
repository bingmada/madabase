// Compare directly against a checkout of the preceding deployed revision.
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import {fileURLToPath} from "node:url";
import {loadAffiliateTypescript as load} from "../../../apps/affiliate/scripts/lib/load-affiliate-typescript.mjs";

const current=fileURLToPath(new URL("../../../",import.meta.url));
function snapshot(base) {
  const lib=name=>load(path.resolve(base,"apps/affiliate/lib",name+".ts"));
  const {siteProducts}=lib("content");
  const products=["homeoffice","network","smarthome","baby","pet"].flatMap(siteProducts);
  const choices=["homeoffice","network","smarthome","baby","pet"].flatMap(site=>lib("shopping-catalog").shoppingChoicesForSite(site));
  const catalog=lib("network-catalog").networkCatalog();
  return {products,choices,catalog};
}
const prior=snapshot(process.argv[2]);
const now=snapshot(current);
assert.deepStrictEqual(now,prior);
const choices=JSON.parse(fs.readFileSync(path.resolve(current,"apps/main/lib/shopping-catalog.json"),"utf8"));
assert.equal(choices.length,now.choices.length);
const art=JSON.parse(fs.readFileSync(path.resolve(current,"apps/shared/studio-art.json"),"utf8"));
const hosts={network:"network",homeoffice:"homeoffice",baby:"baby",pet:"pets",smarthome:"smarthome"};
for(const item of choices){
  const slug=item.id.split(":")[1];
  const pathName=now.choices.find(c=>c.id===item.id)?.href;
  if(slug.startsWith("family-"))assert.match(pathName,/^\/guides\/[a-z0-9-]+$/);
  else{
    assert.equal(pathName,"/reviews/"+slug);
    assert(now.products.some(p=>p.site===item.site && p.slug===slug));
  }
  assert.equal(item.href,"https://"+hosts[item.site]+".madabase.com"+pathName);

  if(art[item.id]) for(const app of ["main","affiliate"])assert(fs.existsSync(path.join(current,"apps",app,"public/studio",art[item.id])));
}
console.log(JSON.stringify({identicalToPrecedingRelease:true,checkedProducts:prior.products.length,modelDestinations:choices.length,guideDestinations:choices.filter(c=>c.href.includes('/guides/')).length,networkEntries:prior.catalog.length},null,2));
