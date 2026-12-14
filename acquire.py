"""Acquire two pinned source files, checking the recorded hashes."""
from pathlib import Path
import urllib.request,json,hashlib
root=Path(__file__).resolve().parent
ledger=json.loads((root/'SOURCE_LEDGER.json').read_text())
base='https://raw.githubusercontent.com/RuojinCai/doppelgangers/'+ledger['upstream_commit']+'/'
for relative,record in ledger['files'].items():
 if not relative.startswith('sources/upstream/'):continue
 dest=root/relative
 if not dest.exists():
  dest.parent.mkdir(parents=True,exist_ok=True)
  with urllib.request.urlopen(base+relative.removeprefix('sources/upstream/'),timeout=60) as response:body=response.read()
  assert hashlib.sha256(body).hexdigest()==record['sha256'];dest.write_bytes(body)
 assert hashlib.sha256(dest.read_bytes()).hexdigest()==record['sha256'],relative
print('Pinned source hashes verified.')
