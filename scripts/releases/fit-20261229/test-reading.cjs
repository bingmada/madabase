// Replay captured SSR routes with the local release assets. No outbound requests.
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const assert = require("node:assert/strict");
const data = path.resolve(process.argv[2]);
const pages = require(path.join(data, "web.json"));
const builds = require("./artifact.json").artifacts;
const slugs = [
  "childproof-refrigerator-locks-buying-guide", "baby-food-makers-buying-guide",
  "usb-c-dock-vs-monitor-hub-guide", "rfid-feeder-vs-microchip-feeder-guide",
  "smart-floor-lamps-buying-guide", "xfinity-gateway-bridge-mode-vs-own-router-guide",
  "pass-through-ethernet-crimping-tools-buying-guide", "2-5g-vs-10g-switch-for-home-nas-guide",
  "apc-back-ups-router-modem-bundle","tl-sg105-m2-vs-ms305-vs-teg-s350","wired",
  "editorial-policy","methodology"
];
const report = { checks: [], errors: [], builds: Object.fromEntries(Object.entries(builds).map(([k,v]) => [k,v.buildId])) };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless:true });
  try {
    for (const width of [320,390,1280]) {
      const context = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion:"reduce", offline:true, serviceWorkers:"block" });
      let current;
      await context.route("**/*", async r => {
        const req=r.request(), u=new URL(req.url());
        if (u.hostname!=="madabase.com" && !u.hostname.endsWith(".madabase.com")) return r.abort();
        const app = u.hostname === "madabase.com" ? "main" : "affiliate";
        if (req.isNavigationRequest() && req.url() === current) {
          const body = zlib.gunzipSync(fs.readFileSync(path.join(data,pages[current].file)));
          assert(body.includes(builds[app].buildId));
          return r.fulfill({ contentType: "text/html; charset=utf-8", body });
        }
        const name=decodeURIComponent(u.pathname);
        if (!["script","stylesheet","font","image"].includes(req.resourceType()) || name.includes("..")) return r.abort();
        const root=path.resolve(__dirname,"../../../apps",app,".release/runtime/apps",app);
        const file=root+(name.startsWith("/_next/") ? "/.next-release/"+name.slice(7) : "/public"+name);
        if (fs.existsSync(file) && fs.statSync(file).isFile()) return r.fulfill({ path:file });
        if (["stylesheet","script"].includes(req.resourceType())) report.errors.push([current,"missing",name]);
        return r.abort();
      });
      const page=await context.newPage();
      page.on("pageerror", e=>report.errors.push([current,e.message.slice(0,100)]));
      for (const slug of slugs) {
        current=Object.keys(pages).find(u=>u.endsWith("/"+slug) && pages[u].status===200);
        assert(current,slug);
        await page.goto(current,{waitUntil:"load"});
        await page.evaluate(()=>document.fonts.ready);
        const stats={width,url:current,targets:[]};
        stats.overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        if (stats.overflow) report.errors.push([current,width,"overflow",stats.overflow]);
        const links=page.locator(".guide-stops a, .network-article-toc a");
        if (/\/(guides|reviews|best)\//.test(current)) assert(await links.count(),current);
        for(const link of await links.all()){
          const hash=await link.getAttribute("href");
          await link.click({timeout:8000});
          await page.waitForFunction(h=>location.hash===h,hash,{timeout:3000});
          const offset=await page.evaluate(h=>{
            const t=document.getElementById(h.slice(1)).getBoundingClientRect();
            return Math.round(t.top-(document.querySelector(".st-mast")?.getBoundingClientRect().bottom||0));
          },hash);
          stats.targets.push([hash,offset]);
          if(offset < -2 || offset>750) report.errors.push([current,width,hash,offset]);
        }
        if(slug==="wired"&&width<=390){
          stats.inputs=await page.locator("#choose-products .shop-filters select").evaluateAll(nodes=>nodes.map(el=>el.clientWidth));
          assert(stats.inputs.length && stats.inputs.every(w=>w>width-112));
        }
        if(slug==="tl-sg105-m2-vs-ms305-vs-teg-s350"&&width<600){
          stats.pinned=await page.locator(".network-table-wrap").evaluate(async el=>{
            el.scrollLeft=el.scrollWidth;
            await new Promise(requestAnimationFrame);
            const x=el.getBoundingClientRect().left, row=el.querySelector("tbody tr");
            return [el.scrollLeft, row.cells[0].getBoundingClientRect().left-x,el.querySelector("caption span").getBoundingClientRect().left-x];
          });
          if(stats.pinned[0]<100 || stats.pinned.slice(1).some(v=>Math.abs(v)>3)) report.errors.push([current,width,stats.pinned]);
        }
        report.checks.push(stats);
      }
      await context.close();
      console.log(width,report.checks.length,report.errors.length);
    }
    assert.deepEqual(report.errors,[]);
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(__dirname,"local-reading.json"),JSON.stringify(report,null,2)+"\n");
  }
})().catch(e=>{console.error(e);process.exitCode=1});
