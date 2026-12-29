"""Generate sitemap.xml (with image:image parity) and compile Cloudflare routing-worker.js."""
from pathlib import Path
from hashlib import sha256
import json
import re
import datetime

ROOT = Path(__file__).resolve().parents[1]
CLIENT = ROOT / 'dist/client'
DATA = ROOT / 'src/data'
ORIGIN = 'https://optimalfloorcare.com'
TODAY = datetime.date.today().isoformat()

# 1. Build sitemap.xml covering all indexable pages (excluding noindex & 404)
img_map = json.loads((DATA / 'sitemap-images.json').read_text())
urls = []
for html_file in sorted(CLIENT.rglob('index.html')):
    rel_dir = html_file.parent.relative_to(CLIENT).as_posix()
    text = html_file.read_text(encoding='utf-8', errors='replace')
    if 'noindex' in text.lower():
        continue
    url = f'{ORIGIN}/' if rel_dir == '.' else f'{ORIGIN}/{rel_dir}/'
    urls.append(url)

lines = [
    "<?xml version='1.0' encoding='UTF-8'?>",
    '<urlset xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
]
for url in sorted(set(urls)):
    lines.append('  <url>')
    lines.append(f'    <loc>{url}</loc>')
    lines.append(f'    <lastmod>{TODAY}</lastmod>')
    for img in img_map.get(url, []):
        lines.append(f'    <image:image><image:loc>{img}</image:loc></image:image>')
    lines.append('  </url>')
lines.append('</urlset>')
(CLIENT / 'sitemap.xml').write_text('\n'.join(lines) + '\n', encoding='utf-8')
print(f'Generated sitemap.xml with {len(urls)} indexable URLs.')

# 2. Compile dist/server/index.js using the exact production routing-worker.js contract
worker_src = (ROOT / 'routing-worker.js').read_text(encoding='utf-8')
legacy_routes = json.loads((DATA / 'legacy-redirects.json').read_text())
estimate_metadata = json.loads((DATA / 'estimate-metadata.json').read_text())
estimate_page = (CLIENT / 'estimate/index.html').read_text(encoding='utf-8')

pages = {}
for html_file in sorted(CLIENT.rglob('index.html')):
    parts = html_file.parent.relative_to(CLIENT).parts
    route = '/' + '/'.join(parts)
    if route == '/estimate':
        continue
    body = html_file.read_text(encoding='utf-8')
    pages[route] = {'body': body, 'etag': '"' + sha256(body.encode()).hexdigest()[:32] + '"'}

indexnow_cfg = json.loads((DATA / 'indexnow.json').read_text())
crawler_files = {
    '/robots.txt': {'body': (CLIENT / 'robots.txt').read_text(), 'type': 'text/plain; charset=utf-8'},
    '/sitemap.xml': {'body': (CLIENT / 'sitemap.xml').read_text(), 'type': 'application/xml; charset=utf-8'},
    '/' + indexnow_cfg['keyFile']: {
        'body': (CLIENT / indexnow_cfg['keyFile']).read_text(),
        'type': 'text/plain; charset=utf-8',
    },
}

error_page = (CLIENT / '404.html').read_text(encoding='utf-8')

out_worker = ROOT / 'dist/server/index.js'
out_worker.parent.mkdir(parents=True, exist_ok=True)
compiled = worker_src
for key, val in {
    'LEGACY_ROUTES': legacy_routes,
    'ESTIMATE_METADATA': estimate_metadata,
    'ESTIMATE_PAGE': estimate_page,
    'PUBLIC_PAGES': pages,
    'ERROR_PAGE': error_page,
    'CRAWLER_FILES': crawler_files,
}.items():
    compiled = compiled.replace(f'__{key}__', json.dumps(val, ensure_ascii=False))

out_worker.write_text(compiled, encoding='utf-8')
print(f'Compiled dist/server/index.js with {len(legacy_routes)} legacy redirects and {len(pages)} canonical HTML routes.')
