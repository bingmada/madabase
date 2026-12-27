#!/bin/bash
# Run only in the pinned Git checkout of the locally built artifacts.
set -eu -o pipefail
umask 077
stage=/var/tmp/madabase-setups-src-20261227
cd "$stage"
rev=$1
[[ $rev =~ ^[0-9a-f]{40}$ ]]
old=ef2733a5258670b93eaab10688b07c6880457e4a
test "$(git -C repo rev-parse HEAD)" = "$rev"
test -z "$(git -C repo status --porcelain --untracked-files=no)"
release=repo/scripts/releases/setups-20261227
test ! -e /var/tmp/madabase-setups-20261227
python3 -B "$release/check-products.py"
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
if json.loads((release / "seo-parity.json").read_text())["changes"]:
    raise SystemExit("Unexpected SEO or navigation changes")
checks = json.loads((release / "local-acceptance.json").read_text())
if checks["buildIds"] != {app: row["buildId"] for app, row in metadata["artifacts"].items()} or not checks["full"] or not checks["assetsChecked"] or checks["checked"] != json.loads((release / "seo-parity.json").read_text())["total"]:
    raise SystemExit("Release evidence does not match both packages")
for report, key, expected in [("local-topics", "failed", []), ("local-field", "failed", []), ("local-rooms", "passed", True), ("local-studio", "failed", 0), ("catalog-parity", "identicalToPrecedingRelease", True), ("local-acceptance", "failed", 0), ("local-api-acceptance", "passed", True)]:
    if json.loads((release / (report + ".json")).read_text())[key] != expected:
        raise SystemExit("Local QA required")
PYTHON
for app in main affiliate; do
  dir=$(systemctl show "madabase-$app.service" -p WorkingDirectory --value)
  test "$dir" = "/srv/madabase-$app/releases/index-20261226-$old"
  test "$(systemctl is-active "madabase-$app.service")" = active
  if [[ $app = affiliate || -L /srv/madabase-$app/current || -e /srv/madabase-$app/current ]]; then
    test "$(readlink -f "/srv/madabase-$app/current")" = "$dir"
  fi
done
python3 "$release/deploy.py" prepare --revision "$rev" > prepare.json
echo "Prepared $rev"
