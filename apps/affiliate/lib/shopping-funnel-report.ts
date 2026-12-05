type Event={eventType:string;sessionId:string;site:string;path:string;productSlug:string;position:string;channel:string;source:string;device:string;createdAt:Date|string};
export function shoppingFunnelReport(events:readonly Event[],start:string,end:string) {
  const from=Date.parse(start),until=Date.parse(end);if(!Number.isFinite(from)||!Number.isFinite(until)||from>=until)throw new Error("Use a valid start-inclusive, end-exclusive interval");
  const rows=events.filter(e=>{const at=new Date(e.createdAt).getTime();return at>=from&&at<until;}).sort((a,b)=>+new Date(a.createdAt)-+new Date(b.createdAt));
  const groups=new Map<string,{dimensions:object;views:Set<string>;filters:Set<string>;compares:Set<string>;opens:Set<string>;matched:Set<string>;unmatched:Set<string>}>();
  const opens=new Map<string,number>();
  for(const e of rows){
    if(!e.eventType.startsWith("shopping_")&&e.eventType!=="affiliate_click")continue;
    const dimensions={channel:e.channel,source:e.source,device:e.device};const key=JSON.stringify(dimensions);
    const g=groups.get(key)??{dimensions,views:new Set<string>(),filters:new Set<string>(),compares:new Set<string>(),opens:new Set<string>(),matched:new Set<string>(),unmatched:new Set<string>()};
    if(e.eventType==="shopping_view")g.views.add(e.sessionId);
    if(e.eventType==="shopping_filter")g.filters.add(e.sessionId);
    if(e.eventType==="shopping_compare_add")g.compares.add(e.sessionId);
    if(e.eventType==="shopping_model_open"){g.opens.add(e.sessionId);opens.set(`${key}:${e.sessionId}:${e.productSlug}`,+new Date(e.createdAt));}
    if(e.eventType==="affiliate_click"){
      const opened=opens.get(`${key}:${e.sessionId}:${e.site}:${e.productSlug}`);
      if(opened!==undefined&&opened<=+new Date(e.createdAt))g.matched.add(e.sessionId);else g.unmatched.add(e.sessionId);
    }
    groups.set(key,g);
  }
  return {period:{start,end,endExclusive:true},definitions:{session:"Anonymous first-party browser session shared across Madabase hosts, renewed on measured interaction and expired after 30 minutes. Cookies blocked: cross-page linking may be incomplete. Older releases used tab sessions; compare matching collection versions only.",events:"Unique participation per event/model/position and browser session; repeated actions are not action counts. No raw search text or calculator answers.",scope:"Source, channel and coarse device are entry context, not verified humans or US location. Market identifies content edition, not visitor country. QA, known automation, DNT and GPC are excluded at collection.",attribution:"A matched retailer-click session has a preceding model-open event for the same canonical site:model in this interval and entry context. Direct content landings and clicks without that observed step remain separate. These are not orders or revenue."},groups:[...groups.values()].map(g=>({...g.dimensions,discoverySessions:g.views.size,filteredSessions:g.filters.size,comparisonSessions:g.compares.size,modelOpenSessions:g.opens.size,retailerClickSessionsAfterModelOpen:g.matched.size,retailerClickSessionsWithoutObservedPriorModelOpen:g.unmatched.size}))};
}
