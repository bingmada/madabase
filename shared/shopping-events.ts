export const shoppingRelease = "shopping-20261229";
export const decisionRelease = "decision-20261229";
export const shoppingEventTypes = ["affiliate_click", "shopping_view", "shopping_filter", "shopping_compare_add", "shopping_compare_remove", "shopping_compare_clear", "shopping_model_open", "shopping_more", "decision_complete", "decision_save", "decision_view"] as const;
export type ShoppingEventType = typeof shoppingEventTypes[number];
export const eventRelease = (type:ShoppingEventType, position:string) =>
  type.startsWith("decision_") || position==="tapo-choice" ? decisionRelease : shoppingRelease;
export const automationAgent = /bot\b|crawler|spider|headless|lighthouse|pagespeed|prerender|preview|facebookexternalhit|slurp|madabase.*\bqa\b/i;
export const journeyHosts: Record<string, string> = {main:"madabase.com",homeoffice:"homeoffice.madabase.com",network:"network.madabase.com",smarthome:"smarthome.madabase.com",baby:"baby.madabase.com",pet:"pets.madabase.com"};
export type JourneyEntry = {channel:string;source:string;campaign:string};
export type JourneySession = {id:string;last:number;entry:JourneyEntry};
export function journeyEntry(referrer: string, search: string): JourneyEntry {
  const query = new URLSearchParams(search);
  const safe = (v:string|null) => v && /^[a-z0-9_-]{1,64}$/i.test(v) ? v.toLowerCase() : "";
  const utmSource=safe(query.get("utm_source")), medium=safe(query.get("utm_medium"));
  let host=""; try {host=new URL(referrer).hostname.toLowerCase();} catch { /* Direct. */ }
  const source=utmSource || (/^(www\.)?(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host) ? host.replace(/^www\./,"").split(".")[0] : /(^|\.)pinterest\.[a-z.]+$/.test(host) ? "pinterest" : /(^|\.)facebook\.com$/.test(host) ? "facebook" : /(^|\.)instagram\.com$/.test(host) ? "instagram" : "");
  const channel=/^(cpc|ppc|paid|paid_social)$/.test(medium)?"paid":["google","bing","duckduckgo","search"].includes(source)?"search":["pinterest","facebook","instagram"].includes(source)||medium==="social"?"social":host&&!/(^|\.)madabase\.com$/.test(host)?"referral":"direct";
  return {channel,source:source||(channel==="referral"?"other":"direct"),campaign:safe(query.get("utm_campaign"))};
}
export function validJourneySession(value: unknown, now: number): value is JourneySession {
  const s=value as JourneySession|undefined;
  return Boolean(s && /^[a-f0-9-]{36}$/.test(s.id) && Number.isFinite(s.last) && s.last<=now && now-s.last<1800000 && s.entry && ["direct","search","social","referral","paid"].includes(s.entry.channel) && /^[a-z0-9_-]{1,64}$/i.test(s.entry.source) && /^(?:[a-z0-9_-]{1,64})?$/i.test(s.entry.campaign));
}
export function shoppingPage(path: string) {
  if (path==="/") return {pageType:"home",market:"us"};
  if (path==="/setups") return {pageType:"setups",market:"us"};
  if (path==="/search") return {pageType:"search",market:"us"};
  const m=/^\/(?:(en-gb|en-ca|de-de|nl-nl)\/)?(guides|reviews|best|tools|compatibility|categories)\/([a-z0-9-]+)\/?$/.exec(path);
  return m ? {pageType:m[2],market:({"en-gb":"gb","en-ca":"ca","de-de":"de","nl-nl":"nl"} as Record<string,string>)[m[1]]??"us"} : undefined;
}
