import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';
const types=['content_view','cta_view','affiliate_click','shopping_view','shopping_filter','shopping_compare_add','shopping_compare_remove','shopping_compare_clear','shopping_model_open','shopping_more','decision_complete','decision_save','decision_view'];
const apply=process.argv.includes('--apply'),verify=process.argv.includes('--verify-rollback');
if(!apply&&!verify&&!process.argv.includes('--check'))throw Error('Explicit --check, --apply or --verify-rollback required');
const runtime=process.argv.find(x=>x.startsWith('--runtime='))?.slice(10);
if(!runtime||!/^\/srv\/madabase-affiliate\/releases\/[A-Za-z0-9_-]+$/.test(runtime))throw Error('Pinned current runtime required');
let url=fs.readFileSync('/etc/madabase/runtime.env','utf8').split(/\r?\n/).find(x=>x.startsWith('DATABASE_URL='))?.slice(13).trim();
if(!url)throw Error('Existing database environment required');if([34,39].includes(url.charCodeAt(0))&&url.at(-1)===url[0])url=url.slice(1,-1);
const require=createRequire(import.meta.url),{Client}=require(require.resolve('pg',{paths:[runtime]}));const c=new Client({connectionString:url,connectionTimeoutMillis:5000,application_name:'madabase_shopping_schema'});
const same=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
try{await c.connect();await c.query(apply||verify?'BEGIN':'BEGIN READ ONLY');await c.query("SET LOCAL lock_timeout='2000ms'");await c.query("SET LOCAL statement_timeout='15000ms'");
 const before=(await c.query(`SELECT pg_get_constraintdef(oid) AS definition,convalidated AS validated FROM pg_constraint WHERE conrelid='"CommerceEvent"'::regclass AND conname='CommerceEvent_type_check'`)).rows;
 if(before.length!==1||!before[0].validated)throw Error('Expected one validated existing type constraint');
 const allowed=[...before[0].definition.matchAll(/'([^']+)'/g)].map(m=>m[1]);if(!same(allowed,types.slice(0,10))&&!same(allowed,types))throw Error('Unexpected existing constraint; review drift before changing');
 if(apply&&!same(allowed,types)){
  const sql=fs.readFileSync(new URL('../../../prisma/migrations/20261217030000_decision_event_types/migration.sql',import.meta.url),'utf8');await c.query(sql);
  const registry=await c.query("SELECT to_regclass('public._prisma_migrations') AS relation");if(registry.rows[0].relation){const name='20261217030000_decision_event_types';if(!(await c.query('SELECT 1 FROM "_prisma_migrations" WHERE migration_name=$1 AND finished_at IS NOT NULL',[name])).rowCount)await c.query('INSERT INTO "_prisma_migrations" (id,checksum,finished_at,migration_name,started_at,applied_steps_count) VALUES ($1,$2,NOW(),$3,NOW(),1)',[crypto.randomUUID(),crypto.createHash('sha256').update(sql).digest('hex'),name]);}
 }
 const after=(await c.query(`SELECT pg_get_constraintdef(oid) AS definition,convalidated AS validated FROM pg_constraint WHERE conrelid='"CommerceEvent"'::regclass AND conname='CommerceEvent_type_check'`)).rows[0];
 const expanded=same([...after.definition.matchAll(/'([^']+)'/g)].map(m=>m[1]),types)&&after.validated;
 if((apply||verify)&&!expanded)throw Error('Expanded allowlist required');
 if(verify)for(const type of types)await c.query('INSERT INTO "CommerceEvent" (id,"eventType","sessionId",site,path,"pageType",market,"releaseId",device,channel,source,campaign,"productSlug",merchant,position) VALUES ($1,$2,$3,\'main\',\'/\',\'home\',\'us\',\'schema-qa-rollback\',\'desktop\',\'direct\',\'qa\',\'\',\'\',\'\',\'browser\')',[crypto.randomUUID(),type,crypto.randomUUID()]);
 await c.query(apply?'COMMIT':'ROLLBACK');console.log(JSON.stringify({mode:apply?'apply':verify?'verify-rollback':'read-only-check',beforeAllowed:allowed,expanded,validated:after.validated,verifiedEventTypes:verify?types.length:0,applicationRowsCommitted:0,applicationRowsDeleted:0}));if(!expanded&&!apply)process.exitCode=2;
}catch(e){await c.query('ROLLBACK').catch(()=>{});console.error(JSON.stringify({ok:false,code:e.code??null,message:e.message}));process.exitCode=1;}finally{await c.end();}
