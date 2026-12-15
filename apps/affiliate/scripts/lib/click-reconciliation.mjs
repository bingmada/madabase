// Native Node module: production reporting must not require the TypeScript dev
// dependency. The recognized-route contract is checked against commercePage.
export const activeClickSites = ["homeoffice", "network", "smarthome", "baby", "pet"];
const contentRoute = /^\/(?:(en-gb|en-ca|de-de|nl-nl)\/)?(guides|reviews|best|tools|compatibility|categories|products)\/([a-z0-9-]+)\/?$/;

export function legacyClickCapture(row) {
  if (row.position === "cj-redirect" || row.path.startsWith("/go/cj/")) return "cj_redirect";
  return contentRoute.test(row.path) ? "browser_button" : "other";
}

export function clickReportPeriod({start, end, days = 7, now = new Date()}) {
  if (Boolean(start) !== Boolean(end)) throw new Error("Supply both --start and --end.");
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error("--days must be an integer between 1 and 365.");
  const until = end ? Date.parse(end) : now.getTime();
  const from = start ? Date.parse(start) : until - days * 86_400_000;
  if (!Number.isFinite(from) || !Number.isFinite(until) || from >= until) throw new Error("Use a valid start-inclusive/end-exclusive period.");
  if ((start && !/(?:Z|[+-]\d{2}:\d{2})$/i.test(start)) || (end && !/(?:Z|[+-]\d{2}:\d{2})$/i.test(end))) {
    throw new Error("Explicit timestamps require Z or a numeric timezone offset.");
  }
  if (until - from > 365 * 86_400_000) throw new Error("The reporting window cannot exceed 365 days.");
  return {start: new Date(from).toISOString(), end: new Date(until).toISOString(), endExclusive: true};
}

export function reconcileClickAggregates(legacy, measured) {
  const bySite = new Map(activeClickSites.map(site => [site, {site, legacyBrowserButtonEvents: 0, cjRedirectRequests: 0, otherLegacyRecords: 0, measuredButtonSessionRecords: 0}]));
  for (const row of legacy) {
    const target = bySite.get(row.site);
    if (!target) continue;
    if (!Number.isSafeInteger(row.clicks) || row.clicks < 0) throw new Error("Invalid legacy aggregate count.");
    const kind = legacyClickCapture(row);
    target[kind === "cj_redirect" ? "cjRedirectRequests" : kind === "browser_button" ? "legacyBrowserButtonEvents" : "otherLegacyRecords"] += row.clicks;
  }
  for (const row of measured) {
    const target = bySite.get(row.site);
    if (!target || row.eventType !== "affiliate_click") continue;
    if (!Number.isSafeInteger(row.events) || row.events < 0) throw new Error("Invalid measured aggregate count.");
    target.measuredButtonSessionRecords += row.events;
  }
  const rows = [...bySite.values()];
  const totals = {legacyBrowserButtonEvents: 0, cjRedirectRequests: 0, otherLegacyRecords: 0, measuredButtonSessionRecords: 0};
  for (const row of rows) for (const key of Object.keys(totals)) totals[key] += row[key];
  return {
    definitions: {
      legacyBrowserButtonEvents: "Legacy client-posted records on recognized content routes. Repeated clicks can create several rows; client eligibility differs from the session funnel.",
      cjRedirectRequests: "Server requests to a CJ redirect. Historical rows lack the content-page path, session and market; they do not establish a visible CTA or a human visitor.",
      otherLegacyRecords: "Legacy records outside the comparable content routes; kept separate rather than inferred to be button clicks.",
      measuredButtonSessionRecords: "CommerceEvent affiliate_click rows, deduplicated per anonymous session, page, release, product and position. Use the matching page/CTA session denominator for rates.",
    },
    totals,
    bySite: rows,
    limits: [
      "Compare the same absolute time window and active sites. Raw click events, redirect requests and button-session records are different units; equality is not required.",
      "A difference is not an exact count of missing events. Historical CJ redirects cannot be assigned to content sessions or markets from these rows.",
      "No historical records were deleted, backfilled, classified as confirmed bots or relabelled as orders.",
    ],
  };
}
