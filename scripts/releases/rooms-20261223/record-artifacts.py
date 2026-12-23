"""Inventory the two locally built packages before running the acceptance suite."""
import hashlib, json, tarfile
from pathlib import Path
here = Path(__file__).resolve().parent
root = here.parents[2]
records = {}
for app in ("main", "affiliate"):
    archive = Path("apps") / app / ".release" / (app+"-runtime.tgz")
    path = root / archive
    with tarfile.open(path) as tar:
        members = tar.getmembers()
        for member in members:
            p = Path(member.name)
            if p.is_absolute() or ".." in p.parts or not (member.isdir() or member.isfile()) or any(part==".env" or part.startswith(".env.") for part in p.parts):
                raise ValueError(member.name)
        build = next(m for m in members if Path(m.name) == Path("apps")/app/".next-release/BUILD_ID")
        ident = tar.extractfile(build).read().decode().strip()
        records[app] = dict(buildId=ident,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),bytes=path.stat().st_size,
                            distDir=".next-release",archivePath=str(archive),archiveFiles=len(members),environmentFiles=0,unsafeMembers=0)
        print(app,ident,path.stat().st_size)
(here / "artifact.json").write_text(json.dumps(dict(builtLocally=True,serverBuildAllowed=False,artifacts=records),indent=2)+"\n")
