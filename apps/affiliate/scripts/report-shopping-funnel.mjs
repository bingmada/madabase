import fs from "node:fs";
import {loadAffiliateTypescript as load} from "./lib/load-affiliate-typescript.mjs";
const [input,start,end]=process.argv.slice(2);
if(!input||!start||!end)throw new Error("Usage: node scripts/report-shopping-funnel.mjs exported-events.json START_ISO END_ISO (read-only JSON export; does not query or change the database)");
console.log(JSON.stringify(load("../../lib/shopping-funnel-report.ts").shoppingFunnelReport(JSON.parse(fs.readFileSync(input,"utf8")),start,end),null,2));
