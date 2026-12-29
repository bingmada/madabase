import {loadAffiliateTypescript as load} from "../../../apps/affiliate/scripts/lib/load-affiliate-typescript.mjs";
import assert from "node:assert/strict";
const {extraModels}=load("../../../shared/setups/catalog.ts");
const {projectChoice}=load("../../../shared/setups/project-choice.ts");
const {readShoppingSelection,shoppingSelectionSearch,emptyShoppingSelection,filterShoppingChoices}=load("../../../shared/shopping.ts");
const {allShoppingChoices}=load("../../lib/shopping-catalog.ts");
const {validateShoppingEvent}=load("../../lib/shopping-events.ts");
const {shoppingRelease,journeyHosts}=load("../../../../shared/shopping-events.ts");
const standard=allShoppingChoices(),extra=extraModels(),projects=extra.map(x=>projectChoice(x)),all=[...standard,...projects];
assert.equal(new Set(all.map(x=>x.id)).size,328);
assert.equal(new Set(extra.map(x=>x.asin)).size,200);
for (const c of projects){
 const r=c.requirements[0].id;
 const state={...emptyShoppingSelection(c.site),task:c.task,requirement:r,selected:[c.id,standard[0].id]};
 assert.deepEqual(readShoppingSelection("?"+shoppingSelectionSearch("",state),all),state);
 assert(filterShoppingChoices(all,state).includes(c));
 assert(!filterShoppingChoices(all,{...state,priceBand:"$"}).includes(c));
 for(const site of ["main",c.site])for(const [eventType,position,productSlug] of [["shopping_compare_add","card",c.id],["shopping_filter","task:"+c.task,""],["shopping_filter","requirement:"+r,""]]){
  assert(validateShoppingEvent({site,eventType,position,productSlug,path:"/",releaseId:shoppingRelease,source:"direct",device:"mobile",channel:"direct",campaign:"",merchant:"",sessionId:"12345678-1234-4234-8234-123456789012"},journeyHosts[site],standard),[c.id,position].join(" "));
 }
}
console.log("200 project models and 128 catalog models, task and comparison round trips, 1200 event validation checks passed.");
