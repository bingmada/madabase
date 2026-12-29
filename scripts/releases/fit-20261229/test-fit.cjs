const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
const port=Number(process.argv[2]),out=[],errors=[];
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try{
 for(const width of [390,1280]){
  const c=await browser.newContext({viewport:{width,height:844},serviceWorkers:"block",reducedMotion:"reduce"});
  await c.route("**/*",r=>{
    const url=new URL(r.request().url());
    if((url.hostname==="localhost"||url.hostname.endsWith(".localhost"))&&r.request().method()==="GET")return r.continue();
    return r.abort();
  });
  const page=await c.newPage();page.setDefaultTimeout(5200);
  page.on("pageerror",e=>errors.push(e.message.slice(0,110)));
  async function open(site,path="/"){
   const url="http://"+(site?site+".":"")+"localhost:"+(site?port+1:port)+path;
   await page.goto(url,{waitUntil:"load",timeout:30000});await page.waitForTimeout(410);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   if(overflow>1)errors.push({url,width,overflow});
   if(width===390&&["/","/categories/wired","/guides/tapo-p125m-vs-p110m"].includes(path))await page.screenshot({path:process.env.x+"/ui-"+(site||"main")+path.replaceAll("/","-")+".png"});
   out.push({site,path,width,overflow});
  }
  for(const [site,count]of Object.entries({"":328,network:74,smarthome:66,baby:68,pet:57,homeoffice:63})){
   await open(site);
   if(site){
    assert.match(await page.locator(".viewGear").innerText(),new RegExp(String(count)));
    const buy=page.locator('[data-commerce-position="room-feature"]').first();
    const box=await buy.boundingBox();assert(box&&box.y<844,[site,box?.y].join(":"));
   }
   assert.match(await page.locator(".shop-result-note [role=status]").innerText(),new RegExp("^"+count+" "));
  }
  await open("network","/?shop_task=access-point&shop_q=NWA55BE#choose-products");
  const card=page.locator(".su-extra article").first();
  assert.match(await card.innerText(),/NWA55BE/);await card.locator("input").check();
  await page.waitForURL(/compare=/);await page.reload();await page.locator('#model-comparison table').waitFor();
  assert.match(await page.locator('#model-comparison table').innerText(),/NWA55BE/);
  await page.locator(".shop-filters select").last().selectOption("$");
  assert(await page.locator(".shop-mesh-note").getByText("Include unpriced",{exact:false}).count());
  await open("network","/categories/wired");
  await page.locator("#by-task summary").first().click();
  assert(await page.locator('#by-task a[data-commerce-product]').first().isVisible());
  await open("smarthome","/guides/tapo-p125m-vs-p110m");
  const picker=page.locator("#plug-picker");
  for(const [need,n,asin]of [["energy",1,""],["energy",4,"B0DKG52WQ4"],["control",3,"B0BXMNJDW3"],["control",4,""],["keep",0,""]]){
    await picker.locator("select").nth(0).selectOption(need);
    if(n){await picker.locator("select").nth(1).selectOption(String(n));await picker.locator("select").nth(2).selectOption("yes")}
    await picker.locator("button[type=submit]").click();
    const offer=picker.locator('[data-commerce-position="plug-exact-pack"]');
    assert.equal(await offer.count(),asin?1:0);
    if(asin)assert((await offer.getAttribute("href")).includes("/dp/"+asin+"?tag=madabasesmart-20&"));
  }
  await open("network","/guides/deco-be63-ethernet-backhaul-setup?free=1&nodes=2&wired=1&poe=0&watts=0#port-plan");
  const plan=page.locator("#port-plan");await plan.locator('input[type=checkbox]').check();
  assert.equal(await plan.locator('[data-commerce-position="planner-shortfall"]').count(),1);
  await plan.locator("input").first().fill("4");
  assert.match(await plan.innerText(),/No extra switch/);
  assert.equal(await plan.locator('[data-commerce-product]').count(),0);
  await open("smarthome","/guides/matter-controller-vs-thread-border-router?device=IKEA+MYGGBETT&platform=Home+Assistant#platform-plan");
  assert(await page.locator("#platform-plan").isVisible());assert.match(await page.locator("#platform-plan .path-map").innerText(),/border router/);
  await open("homeoffice","/compatibility/mini-pcs");
  const select=page.locator('#compatibility-checker select[name=model]');
  await select.selectOption({index:1});const id=await select.inputValue();assert(id);
  await open("homeoffice","/compatibility/mini-pcs?tiny="+id+"#tiny-list");assert.equal(await select.inputValue(),id);assert(await page.locator("#tiny-list").isVisible());
  await open("pets","/guides/rfid-feeder-vs-microchip-feeder-guide");assert(await page.locator("#two-cats").isVisible());
  await open("baby","/reviews/hatch-rest-sound-machine");await page.locator(".bench-entry summary").first().click();
  await open("network","/guides/netgear-gs908e-review");assert.equal(await page.locator(".bench .path-map").count(),1);
  await c.close();
 }
 }finally{await browser.close();fs.writeFileSync(__dirname+"/local-interaction.json",JSON.stringify({out,errors},null,2));console.log(out.length,errors)}
 assert.equal(errors.length,0);
})().catch(e=>{console.error(e);process.exitCode=1});
