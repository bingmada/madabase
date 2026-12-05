Madabase shopping follow-up — December 5, 2026

The owner authorized implementation, validation and direct publication of shopping measurement, homepage ordering/cards and Xfinity/Deco/Aqara existing-page improvements. Main and Affiliate are released as one recoverable transaction. No new merchant, indexable URL, database schema, site retirement or server build is authorized or required.

Application source and archive SHA256 are pinned in artifact.json. Main's same-origin /api/shopping-events forwards only to the loopback Affiliate collector (127.0.0.1:3011). The collector accepts the fixed Main host header only on the loopback listener. The existing CommerceEvent table stores the new event types; the legacy report explicitly ignores them. The new read-only JSON report joins observed canonical model opens to later retailer clicks with a shared anonymous first-party 30-minute browser session. These data are neither verified human/US shoppers nor order attribution. Older tab-session denominators are not directly comparable. Cookie-blocked cross-host journeys may be incomplete. Raw query text, form answers and full referrers are not recorded. QA, known automation, DNT and GPC are excluded from first-party measurement. Privacy pages were updated.

Prepare the exact pinned controller revision in a new isolated server checkout, leaving other source and runtime directories intact. Upload the two off-server-built archives through the authorized Aliyun Workbench file manager. Verify hashes before placing them at apps/main/.release/main-runtime.tgz and apps/affiliate/.release/affiliate-runtime.tgz in the new checkout. Never install dependencies or build Next on the production host.

python3 scripts/releases/shopping-followup-20261205/deploy.py prepare --revision PIN
python3 scripts/releases/shopping-followup-20261205/launch.py --revision PIN

The existing dual-app controller retains 768 MiB forecast before any stop and 704 MiB measured before each start, pressure and cgroup limits. Activation is bounded to 180 seconds; a separate recovery timer is armed at 240 seconds and restores both previous immutable runtimes if activation fails. Old runtimes/static assets are retained. No retired service is started. After both candidates start, the controller validates both QA collector paths without writing analytics before switching current pointers.

Rollback: python3 scripts/releases/shopping-followup-20261205/deploy.py rollback

After origin acceptance, refresh only the affected explicit page URLs and the /categories/ directory prefixes listed in purge files. Never use a hostname-root, zone or global purge. A prefix excludes the scheme and must not end at the hostname root. Then verify public pages, API QA responses, browser desktop/mobile paths and service health. Local checks currently cover 39 pages, 93 resources, six sitemap memberships and eight API cases; this is bounded release acceptance, not a repeat of the prior full content audit or evidence of SEO improvement.
