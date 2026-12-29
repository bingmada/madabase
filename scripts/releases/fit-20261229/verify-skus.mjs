import {loadAffiliateTypescript as load} from "../../../apps/affiliate/scripts/lib/load-affiliate-typescript.mjs";
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const items=JSON.parse(readFileSync(new URL('./sku-index.json',import.meta.url)));
const merchants=JSON.parse(readFileSync(new URL('./merchants.json',import.meta.url)));
const {publishedCommerceInventory}=load('../../lib/commerce-inventory.ts');
const inventory=publishedCommerceInventory();
const {setups}=load('../../../shared/setups/catalog.ts');
const siteTags={"madabasebaby-20":"baby","madabasepets-20":"pet","madabasenet-20":"network","madabasesmart-20":"smarthome","madabaseoffice-20":"homeoffice"};
const mismatch=[];
for(const [slug,[asin,tag]] of Object.entries(items)){
 const site=siteTags[tag];
 const rows=inventory.filter(i=>i.slug===slug&&site===i.site);
 const pass=slug.startsWith("setup-")?setups.some(r=>r.site===site&&r.options.some(o=>o.asin===asin&&slug==='setup-'+asin.toLowerCase())):
 rows.some(r=>r.offers.some(o=>merchants[slug].length===1 && merchants[slug][0]===o.merchant && new URL(o.url,'https://madabase.com').pathname==='/dp/'+asin));
 if(!pass)mismatch.push({slug,asin,hit:rows.map(r=>[r.asin,r.offers.map(o=>o.merchant)])});
}
console.log("SKU identities",Object.keys(items).length,"mismatches",mismatch.length,JSON.stringify(mismatch.slice(0,5)));
assert.equal(mismatch.length,0);
