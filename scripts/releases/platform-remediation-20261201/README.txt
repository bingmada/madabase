Madabase Main + Affiliate remediation release — 2026-12-01

The owner explicitly authorized publishing the previously reviewed shopping and content changes. This updates Main and Affiliate together; it does not retire a site or change databases, merchant identities, tracking accounts, secret configuration or resource thresholds.

Application source: artifact.json sourceRevision. The subsequent pinned release commit contains this controller, acceptance evidence and archive hashes. Archives are built only on the local machine from the isolated application revision; upload the exact SHA256-pinned archives. No dependency install or Next build is allowed on the production host. Both archives contain verified Linux sharp/libvips, no environment files, links or special tar members.

Use a fresh detached server source worktree at the exact pinned release commit. Put the uploaded archives at apps/main/.release/main-runtime.tgz and apps/affiliate/.release/affiliate-runtime.tgz after verifying both hashes. Preserve other source worktrees and their modified archives.

1. python3 scripts/releases/platform-remediation-20261201/deploy.py prepare --revision PIN
2. python3 scripts/releases/platform-remediation-20261201/launch.py --revision PIN
3. Inspect the transaction and bounded activation service until origin-verified. Never invoke activate directly from an unbounded terminal command.

launch.py uses a transient activation service with RuntimeMaxSec=180s, TimeoutStopSec=10s and KillMode=control-group. activate arms a separate recovery timer for 240s before stopping either service. The timer therefore outlives a stuck controller and its lock; recovery has a 240s budget. Before any stop, the existing 768 MiB forecast must pass. Before each new process, the existing 512+192 MiB measured gate, pressure and cgroup checks must pass. A failed preflight does not stop a service. Recovery restores both previous immutable runtimes and current pointers; it never starts Test, Tools or Wellness.

All original static assets are retained only after symlink/.env/special-file and hash-collision checks. Preparation rejects changed or dangling release targets, and activation checks both live unit baselines and prepared unit/runtime hashes.

Manual rollback: python3 scripts/releases/platform-remediation-20261201/deploy.py rollback

After origin-verified, purge only purge-prefixes.txt and purge-urls.txt through Cloudflare Custom Purge in accepted batch sizes. These cover changed HTML, directories, region pages, sitemaps and llms entries, without a hostname-root/zone/static-resource purge. Verify all retained baseline URLs plus the extra regional/search targets using verify-release.py --full --assets --output PATH. The public check does not follow merchant links or execute analytics JavaScript. Validate the actual browser desktop/mobile shopping and paused/regional flows using the QA flag.

Local exact-package acceptance: 1,157 pages, 105 static assets and six sitemap memberships, zero failures. This covers the 1,152 retained audit URLs plus extra specific search/region targets. Controller failure tests and pure capacity tests are separate evidence; they do not replace the live capacity gates. Full claim-by-claim provenance automation remains future governance; no fresh stock, personal product testing or SEO improvement is claimed.

PUBLISHED: Main and Affiliate were switched together to b9c89014c443d21861fe466978075c86486ab570. Full origin/public acceptance each checked 1157 pages and 105 static resources, with zero failures and unchanged six sitemap memberships. See acceptance.json for the exact live build IDs and final health evidence.
