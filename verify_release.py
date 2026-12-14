from pathlib import Path
import json,hashlib,tempfile,shutil,subprocess,sys
root=Path(__file__).resolve().parent
subprocess.run([sys.executable,'acquire.py'],cwd=root,check=True)
for manifest in ['FROZEN.json','WEBSITE_RELEASE.json']:
 for name,digest in json.loads((root/manifest).read_text()).items():assert hashlib.sha256((root/name).read_bytes()).hexdigest()==digest,name
subprocess.run([sys.executable,'check.py'],cwd=root,check=True)
with tempfile.TemporaryDirectory() as d:
 d=Path(d)
 for name in ['run.py','atomic_prune.py']:shutil.copy(root/name,d/name)
 shutil.copytree(root/'sources/upstream',d/'sources/upstream')
 subprocess.run([sys.executable,'run.py'],cwd=d,check=True,stdout=subprocess.DEVNULL)
 for name in ['cases.json','summary.json']:assert (d/'results'/name).read_bytes()==(root/'results'/name).read_bytes(),name
print('Fresh actual-SQLite run reproduces first JSON exactly; scientific and website hashes pass.')
