// Isolated localhost regression. Intercept the popup before any external network call.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const active = require('../../../apps/shared/setups/active.json');
const base = +process.argv[2];
const result = { externalTraffic: false, checks: [] };
async function check(browser, site, width) {
  const context = await browser.newContext({viewport:{width, height:840}, reducedMotion:'reduce', serviceWorkers:'block'});
  const origin = site ? 'http://' + site + '.localhost:' + (base+1) : 'http://localhost:' + base;
  const requests = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.hostname === 'www.amazon.com' && route.request().isNavigationRequest()) {
      requests.push(url.href);
      return route.fulfill({status:200,contentType:'text/plain',body:'Offline QA'});
    }
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  await page.goto(origin+'/setups?madabase-qa=release');
  const choices = active.cases.filter(c => !site || site === c.site).flatMap(c => c.options);
  for (const choice of choices) {
    const target = page.locator('a.su-buy[href="'+choice.url+'"]');
    assert.equal(await target.count(),1);
    const [popup] = await Promise.all([page.waitForEvent('popup'), target.click()]);
    await popup.waitForLoadState('domcontentloaded');
    assert.equal(popup.url(),choice.url);
    assert.equal(requests.pop(),choice.url);
    assert.equal(requests.length,0);
    await popup.close();
  }
  await context.close();
  result.checks.push({site:site || 'main',width,passed:choices.length});
  console.log(site || 'main',width,choices.length);
}
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH});
  try {
    await Promise.all([check(browser,'',1440),(async()=>{for (const site of ['network','smarthome','homeoffice','baby','pet']) await check(browser,site,375)})()]);
    assert.equal(result.checks.reduce((n,c)=>n+c.passed,0),400);
    fs.writeFileSync(__dirname+'/local-clicks.json', JSON.stringify(result,null,2)+'\n');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
