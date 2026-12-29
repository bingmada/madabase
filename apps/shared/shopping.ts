export type ShoppingChoice = {
  id: string;
  site: string;
  category: string;
  name: string;
  brand: string;
  href: string;
  task: string;
  taskLabel: string;
  priceBand: string;
  summary: string;
  bestFor: string;
  caution: string;
  purchaseCheck: string;
  retailerLinkProvided: boolean;
  revisedAt?: string;
  mesh?: {
    pack?: number;
    packLabel?: string;
    tenGigPorts: number;
    ports: string;
    lanAfterWan: string;
    backhaul: string;
    radio: string;
    source: string;
    checkedAt: string;
  };
  image?: { src: string; alt: string; role: "product" | "diagram" };
  requirements: Array<{ id: string; label: string; field: string; value: string }>;
  attributes: Array<{ key: string; label: string; value: string }>;
};

export const shoppingSiteNames: Record<string, string> = {
  homeoffice: "Home office", network: "Home networking", smarthome: "Smart home", baby: "Baby gear", pet: "Pet care",
};

export const shoppingAttributeLabels: Record<string, string> = {
  size: "Size & fit", capacity: "Listed capacity & limits", connections: "Connections & controls",
  power: "Power & installation", service: "Hub, service & ongoing costs", materials: "Materials & care",
};

export function filterShoppingChoices(choices: ShoppingChoice[], filters: { site?: string; task?: string; query?: string; priceBand?: string; requirement?: string; meshPack?: string; meshTenGig?: string }) {
  const terms = (filters.query ?? "").toLowerCase().trim().split(/\s+/).filter(Boolean);
  return choices.filter(choice => (!filters.site || choice.site === filters.site)
    && (!filters.task || choice.task === filters.task)
    && (!filters.requirement || choice.requirements.some(requirement => requirement.id === filters.requirement))
    && (!filters.priceBand || choice.priceBand === filters.priceBand)
    && (!filters.meshPack || choice.mesh?.pack === Number(filters.meshPack))
    && (!filters.meshTenGig || (choice.mesh !== undefined && choice.mesh.tenGigPorts >= Number(filters.meshTenGig)))
    && terms.every(term => `${choice.name} ${choice.brand} ${choice.taskLabel}`.toLowerCase().includes(term)))
    .sort((a,b)=>Number(b.retailerLinkProvided)-Number(a.retailerLinkProvided));
}

export type ShoppingSelection = {
  site: string; task: string; query: string; requirement: string; priceBand: string;
  meshPack: string; meshTenGig: string; selected: string[]; differences: boolean;
};
const parameterNames = ["shop_site", "shop_task", "shop_q", "shop_need", "shop_price", "shop_pack", "shop_10g", "compare", "differences"];
export function emptyShoppingSelection(initialSite = ""): ShoppingSelection {
  return {site:initialSite,task:"",query:"",requirement:"",priceBand:"",meshPack:"",meshTenGig:"",selected:[],differences:false};
}
export function readShoppingSelection(search: string, choices: ShoppingChoice[], initialSite = ""): ShoppingSelection {
  const query = new URLSearchParams(search), value = emptyShoppingSelection(initialSite);
  const site = query.get("shop_site") ?? "";
  value.site = initialSite || (Object.hasOwn(shoppingSiteNames, site) ? site : "");
  const scoped = choices.filter(c => !value.site || c.site === value.site);
  const task = query.get("shop_task") ?? "";
  value.task = scoped.some(c => c.task === task) ? task : "";
  value.query = (query.get("shop_q") ?? "").slice(0,120);
  const requirement = query.get("shop_need") ?? "";
  value.requirement = scoped.some(c => (!value.task || c.task === value.task) && c.requirements.some(r => r.id === requirement)) ? requirement : "";
  value.priceBand = ["$","$$","$$$","$$$$"].includes(query.get("shop_price") ?? "") ? query.get("shop_price")! : "";
  if(value.task === "mesh") {
    value.meshPack = ["1","2","3"].includes(query.get("shop_pack") ?? "") ? query.get("shop_pack")! : "";
    value.meshTenGig = ["1","2"].includes(query.get("shop_10g") ?? "") ? query.get("shop_10g")! : "";
  }
  const ids = new Set(choices.map(c => c.id));
  value.selected = [...new Set((query.get("compare") ?? "").split(","))].filter(id => ids.has(id)).slice(0,3);
  value.differences = query.get("differences") === "1";
  return value;
}
export function shoppingSelectionSearch(search: string, value: ShoppingSelection): string {
  const query = new URLSearchParams(search);
  parameterNames.forEach(name => query.delete(name));
  const values = [value.site,value.task,value.query,value.requirement,value.priceBand,value.meshPack,value.meshTenGig,value.selected.join(","),value.differences ? "1" : ""];
  values.forEach((text,index) => {if(text)query.set(parameterNames[index],text);});
  return query.toString();
}

export function shoppingComparisonRows(choices: ShoppingChoice[]) {
  const rows = [
    {key:"use",label:"Best fit",values:choices.map(c => c.bestFor)},
    {key:"caution",label:"Check first",values:choices.map(c => c.caution || "Read the model’s fit checks")},
  ];
  if(choices.every(c => c.task === "mesh")) {
    const unknown = "Not established for this exact model";
    rows.push(
      {key:"mesh-pack",label:"Selected pack",values:choices.map(c => c.mesh?.pack ? `${c.mesh.pack} ${c.mesh.pack === 1 ? "unit" : "units"}` : c.mesh?.packLabel ?? unknown)},
      {key:"mesh-ports",label:"Ethernet on the main router",values:choices.map(c => c.mesh?.ports ?? unknown)},
      {key:"mesh-lan",label:"Ports left after WAN",values:choices.map(c => c.mesh?.lanAfterWan ?? unknown)},
      {key:"mesh-radio",label:"Radio bands",values:choices.map(c => c.mesh?.radio ?? unknown)},
      {key:"mesh-backhaul",label:"Node connection",values:choices.map(c => c.mesh?.backhaul ?? unknown)},
    );
  } else {
    for(const [key,label] of Object.entries(shoppingAttributeLabels)) {
      if(choices.some(c => c.attributes.some(a => a.key === key)))rows.push({key,label,values:choices.map(c => c.attributes.find(a => a.key === key)?.value || "Not established in this model’s guide")});
    }
  }
  rows.push({key:"price",label:"Price tier",values:choices.map(c => !c.priceBand ? "Tier not documented" : `${c.priceBand} · check current seller total`)});
  return rows;
}
