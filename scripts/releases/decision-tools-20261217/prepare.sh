#!/bin/bash
# Run only in the pinned Git checkout of the locally built artifacts.
set -eu -o pipefail
umask 077
stage=/var/tmp/madabase-decision-src-20261217
cd "$stage"
rev=$1
[[ $rev =~ ^[0-9a-f]{40}$ ]]
old=24b6e4b43b26730b660da463daf3546be2d64141
test "$(git -C repo rev-parse HEAD)" = "$rev"
test -z "$(git -C repo status --porcelain --untracked-files=no)"
release=repo/scripts/releases/decision-tools-20261217
test ! -e /var/tmp/madabase-decision-tools-20261217
python3 - "$release" <<'PYTHON'
import hashlib, json, sys
from pathlib import Path
release = Path(sys.argv[1])
metadata = json.loads((release / "artifact.json").read_text())
if not metadata["builtLocally"] or metadata["serverBuildAllowed"]:
    raise SystemExit("Server builds disabled")
for app in ("main", "affiliate"):
    spec = metadata["artifacts"][app]
    package = Path("repo/apps") / app / ".release" / (app + "-runtime.tgz")
    if package.stat().st_size != spec["bytes"] or hashlib.sha256(package.read_bytes()).hexdigest() != spec["sha256"]:
        raise SystemExit("Mismatched package " + app)
    print(app, spec["buildId"], "SHA256 verified")
for report, key, expected in [("local-acceptance", "failed", 0), ("local-api-acceptance", "passed", True)]:
    if json.loads((release / (report + ".json")).read_text())[key] != expected:
        raise SystemExit("Local QA required")
PYTHON
for app in main affiliate; do
  dir=$(systemctl show "madabase-$app.service" -p WorkingDirectory --value)
  test "$dir" = "/srv/madabase-$app/releases/shopping-improvements-20261215-$old"
  test "$(systemctl is-active "madabase-$app.service")" = active
  if [[ $app = affiliate || -L /srv/madabase-$app/current || -e /srv/madabase-$app/current ]]; then
    test "$(readlink -f "/srv/madabase-$app/current")" = "$dir"
  fi
done
runtime=$(readlink -f /srv/madabase-affiliate/current)
node --env-file=/etc/madabase/runtime.env repo/apps/affiliate/scripts/report-shopping-production.mjs 2026-12-16T00:00:00Z 2026-12-17T00:00:00Z "$runtime" > baseline.json
python3 -c "import json; print('UTC 12/16',[(r['eventType'],r['sessions']) for r in json.load(open('baseline.json'))['coverage']])"
node "$release/shopping-schema.mjs" --apply --runtime="$runtime" > apply.json
node "$release/shopping-schema.mjs" --verify-rollback --runtime="$runtime" | tee verify.json
python3 "$release/deploy.py" prepare --revision "$rev" > prepare.json
echo "Prepared $rev"
