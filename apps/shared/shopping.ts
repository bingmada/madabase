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

export function filterShoppingChoices(choices: ShoppingChoice[], filters: { site?: string; task?: string; query?: string; priceBand?: string; requirement?: string }) {
  const terms = (filters.query ?? "").toLowerCase().trim().split(/\s+/).filter(Boolean);
  return choices.filter(choice => (!filters.site || choice.site === filters.site)
    && (!filters.task || choice.task === filters.task)
    && (!filters.requirement || choice.requirements.some(requirement => requirement.id === filters.requirement))
    && (!filters.priceBand || choice.priceBand === filters.priceBand)
    && terms.every(term => `${choice.name} ${choice.brand} ${choice.taskLabel}`.toLowerCase().includes(term)))
    .sort((a,b)=>Number(b.retailerLinkProvided)-Number(a.retailerLinkProvided));
}
