#!/bin/bash
# Invoked from the checksum-verified staging directory, prior to activation.
set -eu -o pipefail
umask 077
stage=/var/tmp/madabase-decision-src-20261217
cd "$stage"
rev=$1
[[ $rev =~ ^[0-9a-f]{40}$ ]]
old=24b6e4b43b26730b660da463daf3546be2d64141
base=/var/tmp/madabase-shopping-src-20261215/repo
test "$(git -C "$base" rev-parse HEAD)" = "$old"
test "$(git bundle list-heads source.bundle HEAD | cut -d' ' -f1)" = "$rev"
test ! -e repo
git clone --quiet --local --no-checkout "$base" repo
git -C repo fetch --quiet "$stage/source.bundle" HEAD
test "$(git -C repo rev-parse FETCH_HEAD)" = "$rev"
git -C repo checkout --quiet --detach "$rev"
test "$(git -C repo rev-parse HEAD)" = "$rev"
release=repo/scripts/releases/decision-tools-20261217
for app in main affiliate; do
  dir=$(systemctl show "madabase-$app.service" -p WorkingDirectory --value)
  test "$dir" = "/srv/madabase-$app/releases/shopping-improvements-20261215-$old"
  test "$(readlink -f "/srv/madabase-$app/current")" = "$dir"
  cp "apps/$app/.release/$app-runtime.tgz" "repo/apps/$app/.release/"
done
runtime=$(readlink -f /srv/madabase-affiliate/current)
node --env-file=/etc/madabase/runtime.env repo/apps/affiliate/scripts/report-shopping-production.mjs 2026-12-16T00:00:00Z 2026-12-17T00:00:00Z "$runtime" > baseline.json
python3 -c "import json; print('UTC 12/16',[(r['eventType'],r['sessions']) for r in json.load(open('baseline.json'))['coverage']])"
node "$release/shopping-schema.mjs" --apply --runtime="$runtime" > apply.json
node "$release/shopping-schema.mjs" --verify-rollback --runtime="$runtime" | tee verify.json
python3 "$release/deploy.py" prepare --revision "$rev" > prepare.json
echo "Prepared $rev"
