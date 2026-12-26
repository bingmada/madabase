# Madabase buying tools and worked examples

Preceding live Git revision a007dea4a3537ea2544007578520fe0db65c80de. The six sites retain their public routes and shopping destinations. Thirty editorial examples appear on 82 pages. Five editable calculations appear across 14 pages including the six homepages. Guide notes are local to each page until copied.

## Local checks

Use Node 20. Build with `npm run build:release:all` locally and record sizes, build IDs and digests with record-artifacts.py. Unpack the bundles and start both runtimes on adjacent loopback ports. Run compare-pages.py PORT SNAPSHOT on both versions, adding the old snapshot and seo-parity.json after the new snapshot to check page metadata, links and ordered merchant records. This generates search/candidates.json. Run test-field.mjs, verify-field.py PORT, verify-release.py with both origins, --full and --assets, verify-studio.py, verify-rooms.py and verify-shopping-api.py. Compare the product catalog and room pins to the previous revision with check-catalog.mjs and check-rooms.mjs.

## Release

Fetch only the verified revision into /var/tmp/madabase-field-src-20261226/repo. Run prepare.sh SHA and launch.py --revision SHA after git and digest checks. No server-side build, dependency installation, or schema update. Verify transaction.json under /var/tmp/madabase-field-20261226, both current pointers, source and CDN build IDs, key pages, redirects, assets, shopping paths and the six sitemaps. verify-field.py without a port checks online examples, calculators and samples of model notes against the local run.

If the activation transaction fails its service checks it restores both services. For a manual rollback of this active version, verify the transaction and both service directories still match, then run deploy.py rollback in this release directory and verify both previous build IDs.

After public validation follow [the release notification procedure](../../search-release.md) in the primary local workspace. Keep all production receipts there.
