"""Rebuild sw.js from sw.template.js: lists every app file for offline use and sets a new version.
Run from anywhere:  python tools/update_sw.py
"""
import json, pathlib, hashlib
root = pathlib.Path(__file__).resolve().parent.parent
skip_dirs = {'tools', '.git', 'node_modules', 'tests', '.claude'}
skip_files = {'sw.js', 'sw.template.js', 'README.md', 'CLAUDE.md', '.gitignore', 'Start Sound Play.bat'}
assets, h = ['./'], hashlib.sha1()
for p in sorted(root.rglob('*')):
    rel = p.relative_to(root)
    if p.is_dir() or rel.parts[0] in skip_dirs or p.name in skip_files or p.name.startswith('.'):
        continue
    assets.append(rel.as_posix())
    h.update(rel.as_posix().encode()); h.update(p.read_bytes())
tpl = (root / 'sw.template.js').read_text(encoding='utf-8')
out = tpl.replace('__VERSION__', h.hexdigest()[:10]).replace('__ASSETS__', json.dumps(assets, indent=0))
(root / 'sw.js').write_text(out, encoding='utf-8')
print(f'sw.js updated: {len(assets)} files, version {h.hexdigest()[:10]}')
