# Decision tools · 2026-12-17

The two existing US guide URLs retain their canonical paths and the six sitemaps keep their membership. Retail links stay on the exact product reviews. No live seller, stock or order data is assumed.

## Release

Build both archives with Node 20. Check the hashes against artifact.json and test the extracted archives. The staging package contains the two runtimes, a git bundle based on 24b6e4b43b26730b660da463daf3546be2d64141 and prepare.sh. Verify the uploaded SHA-256 before extracting into a new root-owned /var/tmp/madabase-decision-src-20261217 directory. Run prepare.sh with the pinned revision. It verifies the previous release, takes a read-only UTC baseline, expands the validated event allowlist from ten to thirteen types, rolls back all synthetic writes and prepares immutable runtimes.

Launch only after successful preparation with launch.py --revision and the pinned commit. Activation runs in a bounded service with an independent 240-second recovery timer. Inspect transaction.json in /var/tmp/madabase-decision-tools-20261217 for origin-verified and currentPointersVerified. Check public pages, assets and QA API results separately. Use deploy.py rollback for an application rollback. The additive event constraint is compatible with the earlier runtime.

## Measurement

Run apps/affiliate/scripts/report-shopping-production.mjs with UTC ISO start, exclusive UTC end and the pinned affiliate runtime via node --env-file=/etc/madabase/runtime.env. Task events use decision-20261217. Use the same time windows. A landing without a known source is still unattributed. The US edition says nothing about a visitor's physical location. A saved link or requested file does not establish subsequent use. Compare session counts for the exact model entered and clicked. Keep Amazon earnings separate.

## Verification

Run apps/affiliate/scripts/check-decision-tools.mjs for the 170 current network destinations, 5,184 round trips, AP and router rules, Tapo model and pack identity, and event validation. The November redesign snapshot expected 167 destinations before two eero references and a comparison were added. Leave that historical fixture intact. The six-host verification compares current output to the previous release sitemap. Browser checks use madabase-qa=release.
