// Use the manifest that belongs to the active release. Keep raw sessions inside Postgres.
import fs from "node:fs";
import {createRequire} from "node:module";
import path from "node:path";
const [start,end,runtime]=process.argv.slice(2);
if(!(Date.parse(start)<Date.parse(end))||![start,end].every(t=>/Z$/.test(t)))throw Error("Expected UTC bounds, inclusive start and exclusive end");
const read=name=>JSON.parse(fs.readFileSync(new URL(name+".json",import.meta.url)));
const mapping=read("sku-index"), build=read("artifact").artifacts.affiliate.buildId;
const {Client}=createRequire(runtime?path.resolve(runtime,'server.js'):import.meta.url)("pg");
if(!process.env.DATABASE_URL)throw Error("Existing app DB required");
const client=new Client({connectionString:process.env.DATABASE_URL,application_name:"madabase_sku_read_only",connectionTimeoutMillis:5000});
try{
 await client.connect();
 await client.query("BEGIN READ ONLY");
 await client.query("SET LOCAL statement_timeout='15000ms'");
 const results=await client.query(`
  WITH product AS (SELECT key AS slug,value->>0 AS asin,value->>1 AS tracking FROM jsonb_each($3::jsonb))
  SELECT e.site,e.path,e."releaseId",e.position,e.channel,e.source,e.campaign,e.device,p.asin,p.tracking,
    COUNT(DISTINCT e."sessionId") FILTER(WHERE e."eventType"='cta_view')::int AS exposed,
    COUNT(DISTINCT e."sessionId") FILTER(WHERE e."eventType"='affiliate_click')::int AS clicked
  FROM "CommerceEvent" e JOIN product p ON p.slug=e."productSlug"
  WHERE e."createdAt">=($1::timestamptz AT TIME ZONE 'UTC') AND e."createdAt"<($2::timestamptz AT TIME ZONE 'UTC')
    AND e."eventType" IN ('cta_view','affiliate_click')
    AND ((e.site='main' AND e."releaseId"='shopping-20261229' AND e.position LIKE 'setup-%')
      OR (e.site<>'main' AND e.market='us' AND e."releaseId" IN ($4,'fit-20261229') AND e.merchant IN ('Amazon US','Amazon')))
  GROUP BY 1,2,3,4,5,6,7,8,9,10 ORDER BY clicked DESC,exposed DESC
 `,[start,end,JSON.stringify(mapping),build]);
 await client.query('ROLLBACK');
 console.log(JSON.stringify({start,end,build,unit:"Unique sessions per row. Main records clicks only. Do not sum overlapping groups or infer orders. Legacy click logs excluded.",rows:results.rows},null,2));
}finally{await client.end()}
