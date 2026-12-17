import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import pg from "pg";
import {activeClickSites, clickReportPeriod, reconcileClickAggregates} from "./lib/click-reconciliation.mjs";

const { Pool } = pg;
const root = path.resolve(new URL("../../..", import.meta.url).pathname);
const args = process.argv.slice(2);
if (args.some(arg => !/^(?:--json|--(?:days|start|end)=.+)$/.test(arg))) throw new Error("Use --json, --days=N, or --start=ISO --end=ISO.");
const value = name => args.find(arg=>arg.startsWith(`--${name}=`))?.slice(name.length+3);
const start = value("start"), end = value("end");
if ((start || end) && value("days")) throw new Error("Choose --days or --start/--end, not both.");
const days = Number(value("days") ?? "7");
const period = clickReportPeriod({start,end,days});
const asJson = args.includes("--json");

if (!process.env.DATABASE_URL) {
  const file = path.join(root,".env.local");
  if (fs.existsSync(file)) {
    const line = fs.readFileSync(file,"utf8").split(/\r?\n/).find(candidate=>candidate.startsWith("DATABASE_URL="));
    if (line) process.env.DATABASE_URL = line.slice("DATABASE_URL=".length).replace(/^['"]|['"]$/g,"");
  }
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required.");
  process.exit(1);
}

const pool = new Pool({connectionString:process.env.DATABASE_URL,options:"-c default_transaction_read_only=on -c statement_timeout=15000 -c lock_timeout=2000"});
let client;
const where = `"createdAt">=($1::timestamptz AT TIME ZONE 'UTC') AND "createdAt"<($2::timestamptz AT TIME ZONE 'UTC') AND site=ANY($3::text[])`;
const values = [period.start,period.end,activeClickSites];
try {
  client = await pool.connect();
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const readOnly = (await client.query("SHOW transaction_read_only")).rows[0].transaction_read_only;
  if (readOnly !== "on") throw new Error("Read-only transaction required.");
  const summary = (await client.query(`SELECT count(*)::int AS clicks,count(DISTINCT "productSlug")::int AS products,count(DISTINCT path)::int AS pages FROM "AffiliateClick" WHERE ${where}`,values)).rows[0];
  const byProduct = (await client.query(`SELECT site,"productSlug",count(*)::int AS clicks FROM "AffiliateClick" WHERE ${where} GROUP BY site,"productSlug" ORDER BY clicks DESC,site,"productSlug" LIMIT 50`,values)).rows;
  const byPosition = (await client.query(`SELECT site,position,count(*)::int AS clicks FROM "AffiliateClick" WHERE ${where} GROUP BY site,position ORDER BY clicks DESC,site,position LIMIT 50`,values)).rows;
  const recent = (await client.query(`SELECT "createdAt" AT TIME ZONE 'UTC' AS "createdAt",site,"productSlug",position,path FROM "AffiliateClick" WHERE ${where} ORDER BY "createdAt" DESC LIMIT 20`,values)).rows;
  const legacy = (await client.query(`SELECT site,path,position,count(*)::int AS clicks FROM "AffiliateClick" WHERE ${where} GROUP BY site,path,position ORDER BY site,path,position LIMIT 5001`,values)).rows;
  if (legacy.length > 5000) throw new Error("Too many legacy capture groups; narrow the reporting window.");
  const measured = (await client.query(`SELECT site,"eventType",count(*)::int AS events FROM "CommerceEvent" WHERE ${where} AND "eventType"='affiliate_click' GROUP BY site,"eventType" ORDER BY site`,values)).rows;
  await client.query("ROLLBACK");
  const report = {
    generatedAt:new Date().toISOString(),period,days:start ? undefined : days,transactionReadOnly:readOnly,activeSites:activeClickSites,
    summary,legacySummaryMeaning:"clicks = raw AffiliateClick records; pages = stored paths, including CJ redirect routes. Neither field is a qualified-visitor or conversion count.",
    clickReconciliation:reconcileClickAggregates(legacy,measured),byProduct,byPosition,recent,
    limits:["The product and position lists are the top 50; recent is the latest 20 records within this same period.","No raw session identifiers, CJ SIDs, IPs or referrers are exported. No database data was changed."],
  };
  if (asJson) console.log(JSON.stringify(report,null,2));
  else {
    console.log(`Raw AffiliateClick records: ${period.start} to ${period.end} (end exclusive)`);
    console.table([summary]);
    console.log("Capture types — different units, not a combined shopping CTR");
    console.table(report.clickReconciliation.bySite);
    console.log("By product (raw records)");console.table(byProduct);
    console.log("By position (raw records)");console.table(byPosition);
    console.log("Most recent within the same period");console.table(recent);
    console.log(report.clickReconciliation.limits.join("\n"));
  }
} catch (error) {
  await client?.query("ROLLBACK").catch(()=>{});
  console.error(JSON.stringify({ok:false,code:error.code??"report_failed",message:error.code ? "Database report failed" : error.message}));
  process.exitCode=1;
} finally {
  client?.release();
  await pool.end();
}
