// Aggregates in PostgreSQL; never exports raw session IDs or click records.
import {createRequire} from "node:module";
import path from "node:path";
const [start,end,runtime]=process.argv.slice(2);
if(!start||!end||!Number.isFinite(Date.parse(start))||!Number.isFinite(Date.parse(end))||Date.parse(start)>=Date.parse(end))throw new Error("Usage: report-shopping-production.mjs START_ISO END_EXCLUSIVE_ISO [runtime directory]");
if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL must come from the existing runtime environment");
const require=createRequire(runtime?path.join(path.resolve(runtime),"server.js"):import.meta.url);
const {Client}=require("pg");
const client=new Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:5000,application_name:"madabase_readonly_shopping_report"});
// Prisma timestamps are stored as UTC wall time; the server session may use another timezone.
const base=`WITH e AS (SELECT * FROM "CommerceEvent" WHERE "createdAt">=($1::timestamptz AT TIME ZONE 'UTC') AND "createdAt"<($2::timestamptz AT TIME ZONE 'UTC')), measured AS (SELECT e.*,EXISTS(SELECT 1 FROM e o WHERE o."eventType"='shopping_model_open' AND o."sessionId"=e."sessionId" AND o."channel"=e."channel" AND o."source"=e."source" AND o."device"=e."device" AND o."productSlug"=e."site"||':'||e."productSlug" AND o."createdAt"<=e."createdAt") AS matched FROM e)`;
try{
 await client.connect();await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
 await client.query("SET LOCAL statement_timeout='15000ms'");await client.query("SET LOCAL lock_timeout='1000ms'");
 const coverage=await client.query(`SELECT "releaseId","eventType",COUNT(*)::int AS events,COUNT(DISTINCT "sessionId")::int AS sessions,MIN("createdAt") AT TIME ZONE 'UTC' AS first,MAX("createdAt") AT TIME ZONE 'UTC' AS last FROM "CommerceEvent" WHERE "createdAt">=($1::timestamptz AT TIME ZONE 'UTC') AND "createdAt"<($2::timestamptz AT TIME ZONE 'UTC') GROUP BY 1,2 ORDER BY 1,2`,[start,end]);
 const groups=await client.query(base+` SELECT channel,source,device,COUNT(DISTINCT "sessionId") FILTER(WHERE "eventType"='shopping_view')::int AS "discoverySessions",COUNT(DISTINCT "sessionId") FILTER(WHERE "eventType"='shopping_filter')::int AS "filteredSessions",COUNT(DISTINCT "sessionId") FILTER(WHERE "eventType"='shopping_compare_add')::int AS "comparisonSessions",COUNT(DISTINCT "sessionId") FILTER(WHERE "eventType"='shopping_model_open')::int AS "modelOpenSessions",COUNT(DISTINCT "sessionId") FILTER(WHERE "eventType"='affiliate_click' AND matched)::int AS "retailerClickSessionsAfterModelOpen",COUNT(DISTINCT "sessionId") FILTER(WHERE "eventType"='affiliate_click' AND NOT matched)::int AS "retailerClickSessionsWithoutObservedPriorModelOpen" FROM measured WHERE "eventType" LIKE 'shopping_%' OR "eventType"='affiliate_click' GROUP BY 1,2,3 ORDER BY 1,2,3`,[start,end]);
 // The first decision page view distinguishes internal navigation from a potential
 // landing. A missing referrer is not proof of direct traffic. Do not export IDs.
 const tasks=await client.query(base+`, first_view AS (
   SELECT DISTINCT ON ("sessionId",site,path) "sessionId",site,path,position
   FROM e WHERE "eventType"='decision_view' ORDER BY "sessionId",site,path,"createdAt"
 ), task_events AS (
   SELECT o.*,COALESCE(v.position,'unobserved') AS entry,
   EXISTS(SELECT 1 FROM e c WHERE c."eventType"='affiliate_click'
     AND c."sessionId"=o."sessionId" AND c.site=o.site AND c.channel=o.channel
     AND c.source=o.source AND c.device=o.device AND c.campaign=o.campaign
     AND o."productSlug"=c.site||':'||c."productSlug"
     AND c.path='/reviews/'||c."productSlug" AND c."createdAt">=o."createdAt") AS matched
   FROM e o LEFT JOIN first_view v USING ("sessionId",site,path)
   WHERE o."releaseId" IN ('decision-20261217','decision-20261229')
 )
 SELECT site,path,entry,channel,source,campaign,device,
   count(DISTINCT "sessionId") FILTER(WHERE "eventType"='decision_view')::int AS views,
   count(DISTINCT "sessionId") FILTER(WHERE "eventType"='decision_complete')::int AS completed,
   count(DISTINCT "sessionId") FILTER(WHERE "eventType"='decision_complete' AND position='keep')::int AS kept,
   count(DISTINCT "sessionId") FILTER(WHERE "eventType"='decision_save')::int AS saves,
   count(DISTINCT "sessionId") FILTER(WHERE "eventType" IN ('decision_complete','decision_save'))::int AS "completedOrSaved",
   count(DISTINCT "sessionId") FILTER(WHERE "eventType"='shopping_model_open')::int AS "openedModel",
   count(DISTINCT "sessionId") FILTER(WHERE "eventType"='shopping_model_open' AND matched)::int AS "matchedRetailer",
   count(DISTINCT "sessionId") FILTER(WHERE "eventType"='shopping_model_open' AND matched AND "productSlug"='smarthome:tapo-p110m-energy-monitoring-smart-plug')::int AS "p110mRetailer",
   count(DISTINCT "sessionId") FILTER(WHERE "eventType"='shopping_model_open' AND matched AND "productSlug"='smarthome:tapo-p125m-matter-smart-plug')::int AS "p125mRetailer"
 FROM task_events GROUP BY 1,2,3,4,5,6,7 ORDER BY 1,2,3,4,5,6,7`,[start,end]);
 const decisions=await client.query(base+` SELECT site,path,"eventType",position,"productSlug",count(DISTINCT "sessionId")::int AS sessions
   FROM e WHERE "releaseId" IN ('decision-20261217','decision-20261229') GROUP BY 1,2,3,4,5 ORDER BY 1,2,3,4,5`,[start,end]);
 const daily=await client.query(`SELECT to_char("createdAt",'YYYY-MM-DD') AS day,"eventType",COUNT(*)::int AS events,COUNT(DISTINCT "sessionId")::int AS sessions FROM "CommerceEvent" WHERE "createdAt">=($1::timestamptz AT TIME ZONE 'UTC') AND "createdAt"<($2::timestamptz AT TIME ZONE 'UTC') GROUP BY 1,2 ORDER BY 1,2`,[start,end]);
 await client.query("ROLLBACK");
 console.log(JSON.stringify({generatedAt:new Date().toISOString(),period:{start,end,endExclusive:true,timeZone:"UTC",timestampStorage:"UTC wall time; SQL boundaries and aggregate extrema explicitly converted"},readOnly:true,definitions:{scope:"First-party collected events, not verified humans or US visitors. Collection excludes known automation and QA, but does not prove all traffic human. No orders or revenue inferred.",attribution:"Matched click: same anonymous session, source, channel, device and canonical site:model; model open precedes retailer click within the interval. Direct content landings remain separate. Group participation overlaps and is not a closed conversion funnel.",versions:"Coverage includes release IDs; avoid treating different measurement versions or incomplete dates as directly comparable.",privacy:"Only aggregate counts; no raw sessions, IPs, referrers, search text or calculator answers."},decisionScope:"Session counts. Landing includes missing referrers. Keep unattributed and internal entries separate. Saves count copy success or file requests. Matched retailer requires an open of that exact model before its review-page click. No order, country, or completed download is inferred.",taskSessions:tasks.rows,decisionBreakdown:decisions.rows,coverage:coverage.rows,groups:groups.rows,daily:daily.rows},null,2));
}finally{await client.end();}
