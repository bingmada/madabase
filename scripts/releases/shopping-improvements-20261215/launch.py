"""Run activation in a bounded service; the separately armed recovery timer outlives it."""
import argparse
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
STATE = Path('/var/tmp/madabase-shopping-improvements-20261215')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--revision', required=True)
    args = parser.parse_args()
    if not re.fullmatch(r'[0-9a-f]{40}', args.revision):
        raise RuntimeError('Explicit pinned revision required')
    record = json.loads((STATE / 'transaction.json').read_text())
    if record['revision'] != args.revision or record['status'] != 'prepared' or set(record['apps']) != {'main', 'affiliate'}:
        raise RuntimeError('Expected prepared matching two-app transaction')
    subprocess.run([
        'systemd-run', '--unit=madabase-shopping-improvements-20261215-activation',
        '--property=Type=exec', '--property=RuntimeMaxSec=180s',
        '--property=TimeoutStopSec=10s', '--property=KillMode=control-group',
        '--property=MemoryMax=192M', '--property=MemorySwapMax=0', '--property=Restart=no',
        '/usr/bin/python3', str(HERE / 'deploy.py'), 'activate',
    ], check=True)
