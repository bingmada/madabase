// Run against two local Next.js servers. No external traffic or purchases.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require("playwright");
const active = require("../../apps/shared/setups/active.json");
const port = Number(process.argv[2]);
const out = process.argv[3];
const errors = [];
const visits = [];
async function run() {
  assert(active.through > 0 && port > 0);
  if (out) fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    for (const width of [1440, 375]) {
      const context = await browser.newContext({ viewport: { width, height: width > 700 ? 940 : 810 },
        reducedMotion: "reduce" });
      await context.route("**/*", route => {
        const dest = new URL(route.request().url());
        return dest.hostname === "localhost" || dest.hostname.endsWith(".localhost") ?
          route.continue() : route.abort();
      });
      const page = await context.newPage();
      page.setDefaultTimeout(7000);
      page.on("pageerror", err => errors.push(err.message));
      if (width < 500) await page.addInitScript(() => {
        localStorage.setItem("mb_theme", "day");
        localStorage.setItem("mb_motion", "off");
      });
      for (const site of ["", "network", "smarthome", "homeoffice", "baby", "pet"]) {
        const base = site ? "http://" + site + ".localhost:" + (port + 1) : "http://localhost:" + port;
        const rows = active.cases.filter(x => !site || x.site === site);
        const row = rows.at(-1);
        const product = row.options[1];
        async function go(url) {
          const res = await page.goto(base + url, { waitUntil: "load" });
          if (res) assert.equal(res.status(), 200, base + url);
          else assert.equal(page.url(), base + url);
          await page.waitForTimeout(280);
        }
        async function fit(label) {
          const over = await page.evaluate(() => [...document.querySelectorAll(".su, .su > *, .su a, .su button")].filter(el => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.left < -1 || r.right > window.innerWidth + 1);
          }).map(el => el.className).slice(0, 6));
          if (over.length) errors.push([site, label, width, over]);
        }
        async function shot(name) {
          if (out) await page.screenshot({ path: path.join(out, (site || "main") + width + name + ".png") });
        }
        console.log(width, site || "main", product.name);
        await go("/");
        const tile = page.locator(".su-entry").first();
        await tile.waitFor();
        if (site) assert.equal(await tile.locator(".su-buy").count(), 4);
        else assert.equal(await tile.locator(".su-target").count(), 5);
        await tile.evaluate(el => el.scrollIntoView({block: "center"}));
        await fit("home");
        if (!site || site === "network") await shot("home");
        const search = page.locator(".shop-filters input[type=search]").first();
        await search.fill(product.name);
        await page.locator('.su-extra a[href="' + product.url + '"]').first().waitFor();
        assert.equal(await page.locator(".shop-empty").count(), 0);
        await fit("model");
        await go("/search?q=" + encodeURIComponent(product.name));
        await page.locator('.su-results a[href="' + product.url + '"]').first().waitFor();
        assert.equal(await page.getByText(/No exact match/).count(), 0);
        await fit("search");
        await go("/setups");
        await fit("finder");
        const shown = await page.locator('.su a.su-buy').evaluateAll(anchors => anchors.map(a =>
          [a.href,a.rel,a.target,a.dataset.commerceProduct,a.dataset.commerceMerchant]));
        const expected = rows.flatMap(r => r.options.map(o => [o.url,"sponsored nofollow noopener","_blank","setup-" + o.asin.toLowerCase(),"Amazon US"]));
        assert.deepEqual(shown.sort(),expected.sort());
        if (site === "network") {
          const widget = page.locator("#power-cameras");
          await widget.getByLabel("Cameras", {exact:true}).fill("8");
          await widget.getByText(/Both switches here fall short/).waitFor();
          await page.locator("#laptop-nas").getByLabel(/Slowest link/).fill("0");
          await page.locator("#laptop-nas").getByText(/Use a number within the allowed range/).waitFor();
          await page.locator("#recorder-sizing").getByText(/About 1.21 TB/).waitFor();
        }
        if (!site) {
          const firstFive = await page.locator(".su-projects > article").evaluateAll(nodes => nodes.slice(0, 5).map(el => el.dataset.room));
          assert.equal(new Set(firstFive).size, 5);
        }
        if (!site || site === "network") await shot("finder");
        const input = page.locator(".su-controls input");
        await input.fill("xxxx-none-782");
        await page.getByText(/Try a shorter model name/).waitFor();
        await page.getByRole("button", { name: "Clear filters" }).click();
        await input.fill(product.name);
        if (!site) {
          await page.locator('.su-projects a[href$="#' + row.id + '"]').waitFor();
        } else {
          const box = page.locator("#" + row.id);
          await box.waitFor();
          await go("/setups#" + row.id);
          await page.waitForFunction(id => document.activeElement.id === id, row.id);
          const buttons = box.locator(".su-filter button");
          await buttons.nth(1).focus();
          await page.keyboard.press("Enter");
          assert.equal(await buttons.nth(1).getAttribute("aria-pressed"), "true");
          assert.equal(await box.locator('[data-selected=true] a').getAttribute("href"), product.url);
          await fit("choose");
          if (width < 500) {
            const positions = await box.locator(".su-option").evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().top));
            assert(positions[1] < positions[0]);
          }
          if (site === "network" || site === "baby") await shot("compare");
          await box.locator(".su-share").click();
          await box.locator('input[readonly], .su-share:has-text("Copied")').first().waitFor();
          await page.locator(".su-controls .su-filter button").nth(1).click();
          assert(page.url().includes("#category-"));
          await page.reload();
          await page.waitForFunction(() => document.querySelectorAll('.su-controls button[aria-pressed="true"]')[0]?.innerText !== 'All');
          await page.locator(".su-controls .su-filter button").first().click();
          assert.equal(await page.locator(".su-case").count(), rows.length);
        }
        visits.push([site || "main", width]);
      }
      await context.close();
    }
  } finally {
    console.log(JSON.stringify({ visits, errors }));
    await browser.close();
  }
  assert.deepEqual(errors, []);
}
run().catch(error => { console.error(error); process.exitCode = 1; });
