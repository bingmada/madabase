# Madabase production verification, December 26, 2026

Release `index-20261226` is live. The activation completed at 2026-12-26 12:58:16 UTC (20:58:16 UTC+8). Git origin, the detached server checkout and the active runtime directories all matched `ef2733a5258670b93eaab10688b07c6880457e4a` on `codex/index-20261226`. The previous runtime was `f3f838dc4e4efd03349c96dfcb278da17eb5ecb2`. The main workspace retained the earlier local changes and uses source commit `b4d34e70ac95a0b3bc1239f61a0b7443a6fe6b91`. Raw GSC performance data and the original URL list were kept out of the Git release branch.

## Acceptance

Both archives were built and checked locally. The server fetched the pinned revision and verified both SHA256 digests against [artifact.json](../artifact.json). It activated main `2XrAekS11uOix9BjErViN` and affiliate `r-W13aAa03eCp1zKXl2WS`. Both services were active with zero restarts. Both current pointers passed, the transaction reported `origin-verified`, and the activation unit and recovery timer were inactive after the handover.

- [Local checks](../local-acceptance.json) covered 1,062 canonical pages and one extra request, 89 redirect checks including 83 new 308s, 6 sitemaps and 122 static assets. [Comparison](../seo-parity.json) found no loss of retained links, no shopping sequence changes on retained URLs, and no unexpected changes to titles, canonicals or robots directives. The staged release preserved all 129 products, 128 shopping choices, 170 network entries, five home destinations and 16 room links.
- The initial local build returned 500 for relative middleware redirects and changed the selected links on 12 pages. The corrected package uses a validated exact-host map with absolute 308 destinations and separates article edits from catalogue revisions. Full local checks ran again before Git upload. All 40 deployment tests, 21 notification tests, five calculator suites, 5,184 wiring cases and the shopping journey checks passed.
- [Public checks](../public-acceptance.json) verified all 33 critical requests, six sitemap memberships and all 89 redirects. The 402 source URLs had 319 direct 200 responses and 83 single-hop permanent redirects. Including the other 20 destinations, the 422-URL public check passed. All 339 distinct final pages had an indexable 200, expected build and declared canonical. The public map total dropped from 1,145 to 1,062, matching the 83 [moves](../moves.json). The main site retained 13 entries.
- [Rendered topic checks](../public-topics.json) confirmed all 83 anchored sections across 54 destinations, 149 introductions and 63 worked checks. The [field suite](../public-field.json) verified 100 pages. [All 122 JS and CSS responses](../public-asset-integrity.json) matched the local package, as did [27 studio resources](../public-studio.json).
- [Room checks](../public-rooms.json) covered 40 QA API cases. A transport timeout interrupted the separate shopping test. A retry using the same synthetic QA payloads, status expectations and non-persistence assertions passed [16 shopping API cases](../public-api-acceptance.json). No live purchases or retailer requests were made.
- Chrome verified the baby food maker legacy URL with a query string, the fit anchor and expanded details at 390 px width. The PoE example led to a three-model comparison with three shopping actions.
- The verified [receipt](../production-receipt.json) was saved by the local `release:accept` flow. The [plan](plan.json) covers only the 370 changed, canonical URLs on five hosts. The main homepage and network homepage did not change. No retired addresses were sent.

## Search receipts

The five IndexNow batches returned HTTP 200. A TLS interruption during the first read-only preflight for baby left no submission or receipt for that host. The subsequent `search:publish` preserved the four recorded batches and completed the missing one.

| Host | IndexNow accepted | GSC sitemap pages before → after | Homepage request |
|---|---:|---:|---|
| network | [35](indexnow-network.madabase.com.json) | [187 → 187](gsc-sitemap-network.madabase.com.json) | Unchanged |
| smarthome | [101](indexnow-smarthome.madabase.com.json) | [257 → 228](gsc-sitemap-smarthome.madabase.com.json) | [Queued](gsc-homepage-smarthome.madabase.com.json) |
| homeoffice | [79](indexnow-homeoffice.madabase.com.json) | [250 → 233](gsc-sitemap-homeoffice.madabase.com.json) | [Queued](gsc-homepage-homeoffice.madabase.com.json) |
| baby | [91](indexnow-baby.madabase.com.json) | [245 → 226](gsc-sitemap-baby.madabase.com.json) | [Queued](gsc-homepage-baby.madabase.com.json) |
| pets | [64](indexnow-pets.madabase.com.json) | [193 → 175](gsc-sitemap-pets.madabase.com.json) | [Queued](gsc-homepage-pets.madabase.com.json) |

All five Google confirmations displayed “Sitemap submitted successfully”. The refreshed [Sitemaps report](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Amadabase.com) showed Success, submitted and last read Dec 26, 2026. The four changed homepages each displayed “Indexing requested” with a priority crawl queue message. Both `npm run search:check -- index-20261226` and `npm run search:watch` returned [complete with no pending jobs](summary.json) at 21:21 UTC+8. These are notification receipts only. Google’s later crawl and indexing decisions remain unverified.
