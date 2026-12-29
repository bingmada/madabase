// Exercise every server-rendered retailer control with local styles and fonts.
// A document listener captures native anchor activations before any outbound navigation.
// The hydrated popup tests exercise the JS journey separately.
const { chromium } = require("playwright");
const fs = require("node:fs"), path = require("node:path"), z = require("node:zlib");
const assert = require("node:assert/strict");
const dir = process.argv[2], web = JSON.parse(fs.readFileSync(dir+"/web.json"));
const tags = Object.fromEntries(require("./us-link-review.json").map(r=>[r.asin,r.trackingId]));
const builds = require("./local-acceptance.json").buildIds;
const report={ builds, mode:"offline rendered HTML, native anchor activation with navigation cancelled", checks:[], exceptions:[] };
const pages=Object.keys(require("./purchase-digests.json"));
async function check(browser,app,width) {
  const context=await browser.newContext({offline:true, reducedMotion:"reduce", viewport:{width,height:844}, serviceWorkers:"block"});
  const p=await context.newPage();
  await context.route("**/*",route=>route.abort());
  const root=path.resolve(__dirname,"../../../apps",app,".release/runtime/apps",app);
  const read=(file)=>fs.readFileSync(root+file);
  const result={app,width,activated:0,reachable:0,asins:new Set(),positions:{},routes:0};
  let sheets;
  for (const url of pages){
    if ((new URL(url).hostname==="madabase.com")!==(app==="main")) continue;
    const html=z.gunzipSync(fs.readFileSync(path.join(dir,web[url].file))).toString();
    assert(html.includes(builds[app]));
    const source=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
    if(!source.includes("www.amazon.com/dp/"))continue;
    const styles=[...source.matchAll(/<link [^>]*rel="stylesheet"[^>]*href="(\/_next\/static\/css\/[0-9a-f]+\.css)"/g)].map(m=>m[1]);
    assert(styles.length);
    if(styles.join()!=sheets){
      sheets=styles.join();
      const css=styles.map(u=>read("/.next-release/"+u.slice(7)).toString()).join("\n")
        .replace(/url\((\/studio\/[\w-]+\.woff2)\)/g,(_,file)=>"url(data:font/woff2;base64,"+read("/public"+file).toString("base64")+")");
      await p.setContent('<!doctype html><html><head><style>'+css+'</style></head><body></body></html>');
    }
    const checks=await p.evaluate(async html=>{
      const next=new DOMParser().parseFromString(html,"text/html");
      document.body.replaceWith(next.body);
      document.documentElement.lang=next.documentElement.lang;
      window.scrollTo(0,0);
      document.body.offsetHeight;
      await document.fonts.ready;
      const responses=[];
      const handle=e=>{
        e.preventDefault();
        responses.push(e.target.closest("a").href);
      };
      document.addEventListener("click",handle,true);
      const out=[];
      for (const a of document.querySelectorAll('a[href^="https://www.amazon.com/dp/"]')) {
        const closed=[];
        for (let el=a.parentElement;el;el=el.parentElement) if(el.matches("details:not([open])")) {el.open=true;closed.push(el)}
        a.scrollIntoView({block:"center",inline:"center",behavior:"instant"});
        const b=a.getBoundingClientRect();
        const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
        const visible=b.width>0&&b.height>0&&a.contains(hit);
        const entry={href:a.href,visible,slot:a.dataset.commercePosition};
        if (!visible) entry.reason=[b.width,b.height,hit?.tagName,String(hit?.className).slice(0,48)];
        a.click();
        entry.actual=responses.pop();
        out.push(entry);
        closed.forEach(el=>el.open=false);
      }
      document.removeEventListener("click",handle,true);
      return out;
    },source);
    for (const row of checks){
      const dst=new URL(row.href),asin=dst.pathname.slice(4);
      assert.equal(row.href,row.actual);
      assert.deepEqual(dst.searchParams.getAll("tag"),[tags[asin]]);
      result.activated++;
      result.asins.add(asin);
      result.positions[row.slot]=(result.positions[row.slot]||0)+1;
      if(row.visible) result.reachable++;
      else report.exceptions.push({url,width,asin,slot:row.slot,reason:row.reason});
    }
    result.routes++;
    if(result.routes%100===0)console.log(app,width,result.routes,result.activated,result.reachable);
  }
  result.asins=[...result.asins].sort();
  report.checks.push(result);
  console.log(app,width,result.activated,result.reachable,result.asins.length);
  await context.close();
}
(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  try {
    for(const width of [360,1280]){
      for(const app of ["main","affiliate"]) await check(b,app,width);
      const rows=report.checks.filter(z=>z.width===width);
      assert.equal(rows.reduce((n,r)=>n+r.activated,0),2824);
      assert.equal(new Set(rows.flatMap(r=>r.asins)).size,656);
    }
    assert.equal(report.exceptions.length,0);
  } finally {
    fs.writeFileSync(__dirname+"/local-placements.json",JSON.stringify(report,null,2)+"\n");
    await b.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
