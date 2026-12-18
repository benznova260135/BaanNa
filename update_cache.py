"""Refresh the offline cache after changing game files."""
import hashlib,json
from pathlib import Path
root=Path(__file__).resolve().parent/'docs'
worker=root/'sw.js'
body='const base=self.registration.scope;'+worker.read_text(encoding='utf8').split('const base=self.registration.scope;',1)[1]
files=sorted(p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file() and p!=worker and not any(n.startswith('.') for n in p.relative_to(root).parts) and p.name!='Thumbs.db')
h=hashlib.sha256(body.encode())
for f in files:
    h.update(f.encode()+(root/f).read_bytes())
worker.write_text('const build="'+h.hexdigest()[:16]+'", files='+json.dumps(files,indent=1)+';\n'+body,encoding='utf8')
print(len(files),'files, cache',h.hexdigest()[:16])
