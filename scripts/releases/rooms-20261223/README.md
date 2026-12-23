# Five shoppable rooms

The previous production revision is 232a274eb7cc47b6405155a0d6037859d9e05cca. The five US home pages share the published shopping inventory. Pins switch the current model and each eligible card offers an explicit retailer link. Review links, article navigation, comparisons and regional templates remain available.

Build both Next.js release archives locally. Run record-artifacts.py and unpack them into separate clean folders. Start the main and affiliate servers on consecutive loopback ports with the main app pointing at the affiliate server.

1. Collect compare-pages.py PORT OUTPUT against both releases. Supply the preceding JSON and seo-parity.json as two additional arguments when collecting the new one. All original destinations and metadata must be preserved. Added merchant links are confined to the specified home, category and roundup pages and are matched by slug, URL, rel and site against previously published guides or reviews.
2. Run check-catalog.mjs with the preceding checkout, then check-rooms.mjs with both collected JSON files and save the output as room-catalog.json. Each purchasable choice must have an identical prior link and each room resource must be reachable.
3. Run verify-release.py with both local origins and --full --assets, verify-studio.py OUTPUT MAIN_PORT, verify-shopping-api.py with both origins and verify-rooms.py OUTPUT AFFILIATE_PORT. Use only synthetic QA traffic. Also run test_deploy.py and the decision-tools, shopping-improvements and shopping-journey checks.
4. Pull the pinned Git revision into /var/tmp/madabase-rooms-src-20261223/repo. Run prepare.sh with the full SHA, followed by launch.py --revision with the same SHA after all preflight checks succeed. Keep the previous releases for rollback. No remote build, dependency installation or schema change.
5. Confirm the origin transaction and active service directories. Verify public pages, sitemaps, commerce validation, JS, stylesheets, room art and fonts against the extracted builds. Retailer inventory and prices are outside this test.
