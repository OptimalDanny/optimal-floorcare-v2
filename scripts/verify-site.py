"""Comprehensive SEO, AI Visibility, Routing, and Lead-Hook Verification Suite."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist/client'
DATA = ROOT / 'src/data'
BASE = 'https://optimalfloorcare.com'


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids = []
        self.links = []
        self.images = []
        self.meta = {}
        self.canon = []
        self.h1 = 0
        self.title = ''
        self.in_title = False
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            self.ids.append(a['id'])
        if tag == 'a' and a.get('href'):
            self.links.append(a['href'])
        if tag == 'img':
            self.images.append(a)
        if tag == 'meta':
            key = a.get('name') or a.get('property')
            if key:
                self.meta[key] = a.get('content', '')
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canon.append(a['href'])
        if tag == 'h1':
            self.h1 += 1
        if tag == 'title':
            self.in_title = True

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False

    def handle_data(self, d):
        if self.in_title:
            self.title += d


texts = {p: p.read_text(encoding='utf-8') for p in DIST.rglob('*.html')}
pages = {p: Page(t) for p, t in texts.items()}
errors = []
titles = []
descs = []
link_count = 0

for p, d in pages.items():
    rel = p.relative_to(DIST).as_posix()
    url = BASE + '/' + rel.replace('index.html', '')
    text = texts[p]

    def check(ok, msg):
        if not ok:
            errors.append(f'{rel}: {msg}')

    if rel != '404.html':
        check(d.canon == [url], f'canonical mismatch: got {d.canon}, expected [{url}]')
        check(d.meta.get('og:url') == url, f'og:url mismatch: got {d.meta.get("og:url")}')
    check(d.h1 == 1, f'must have exactly one h1 (got {d.h1})')
    dups = [i for i in set(d.ids) if d.ids.count(i) > 1]
    check(not dups, f'duplicate HTML ids: {dups}')
    check(bool(d.title.strip()), 'missing title')
    check(bool(d.meta.get('description', '').strip()), 'missing meta description')
    titles.append((rel, d.title.strip()))
    descs.append((rel, d.meta.get('description', '').strip()))

    for img in d.images:
        check(bool(img.get('alt', '').strip()), f'missing alt text on {img.get("src")}')

    # Validate JSON-LD
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
    check(len(blocks) >= 1, 'missing JSON-LD structured data')
    for b in blocks:
        schema = json.loads(b)
        nodes = schema.get('@graph', [schema]) if isinstance(schema, dict) else schema
        ids = [n['@id'] for n in nodes if isinstance(n, dict) and '@id' in n]
        check(len(ids) == len(set(ids)), f'duplicate JSON-LD @id: {ids}')

    # Validate internal links, anchors & images
    for href in d.links + [im.get('src', '') for im in d.images]:
        if not href:
            continue
        u = urlsplit(href)
        if u.scheme in ['mailto', 'tel', 'javascript'] or (u.netloc and u.netloc != 'optimalfloorcare.com'):
            continue
        path = unquote(u.path)
        target = (DIST / path.lstrip('/')) if path.startswith('/') else (p.parent / path)
        if not path:
            target = p
        elif target.is_dir():
            target = target / 'index.html'
        check(target.exists() or target in texts, f'broken target {href}')
        if u.fragment and target in pages:
            check(unquote(u.fragment) in pages[target].ids, f'broken anchor {href}')
        link_count += 1

# Verify all 18 cities x 7 services (126 connections) + project proofs
services = json.loads((DATA / 'seo-services.json').read_text())
cities = json.loads((DATA / 'service-areas.json').read_text())
for c in cities:
    slug = c['name'].lower().replace(' ', '-') + '-ohio'
    p = DIST / 'service-areas' / slug / 'index.html'
    if p not in pages:
        errors.append(f'missing city page {slug}')
        continue
    d = pages[p]
    for s in services:
        if s['id'] not in d.ids or f'/services/{s["slug"]}/' not in d.links:
            errors.append(f'{slug}: missing service anchor/link {s["id"]}')
    if c.get('project_anchor') and f'/#{c["project_anchor"]}' not in d.links:
        errors.append(f'{slug}: missing project proof /#{c["project_anchor"]}')

# Verify all 7 service pages cover every core SEO term
for s in services:
    p = DIST / 'services' / s['slug'] / 'index.html'
    t = p.read_text(encoding='utf-8').lower()
    for term in s['terms']:
        if term.lower() not in t:
            errors.append(f'service {s["slug"]}: uncovered core phrase "{term}"')

# Verify exact 55 live sitemap URLs parity
live_sxml = (DATA / 'live-sitemap-baseline.xml').read_text()
live_locs = set(re.findall(r'<loc>(.*?)</loc>', live_sxml))
new_locs = set(n.text for n in ET.parse(DIST / 'sitemap.xml').findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}url/{http://www.sitemaps.org/schemas/sitemap/0.9}loc'))
missing_urls = sorted(live_locs - new_locs)
if missing_urls:
    errors.append(f'sitemap missing live URLs: {missing_urls}')

# Verify noindex on thanks & 404
for ni in [DIST / 'estimate/thanks/index.html', DIST / '404.html']:
    if 'noindex' not in pages[ni].meta.get('robots', ''):
        errors.append(f'{ni.name} must be noindexed')

# Verify Lead Intake Hook wire contract on /estimate/
est_html = (DIST / 'estimate/index.html').read_text()
for required_token in [
    'action="https://app.optimalai.systems/api/website-estimates"',
    'id="estimate-form"',
    'enctype="multipart/form-data"',
    'data-clarity-mask="true"',
    'data-receipt-enabled="true"',
    'name="_next"',
    'name="_honey"',
    'name="propertyType"',
    'name="service"',
    'name="details"',
    'name="name"',
    'name="phone"',
    'name="email"',
    'name="attachment1"',
    '/estimate.js?v=contact-3',
    '/assessment-draft.js',
    'https://js.hs-scripts.com/247363545.js',
]:
    if required_token not in est_html:
        errors.append(f'estimate/index.html missing lead-hook contract token: {required_token}')

# Verify duplicate titles / descriptions
seen_t = {}
for rel, t in titles:
    if t in seen_t:
        errors.append(f'duplicate title "{t}" on {rel} and {seen_t[t]}')
    seen_t[t] = rel

seen_d = {}
for rel, dsc in descs:
    if dsc in seen_d:
        errors.append(f'duplicate description on {rel} and {seen_d[dsc]}')
    seen_d[dsc] = rel

# Verify Worker bundle exists & robots.txt allows all crawlers
worker_js = ROOT / 'dist/server/index.js'
if not worker_js.exists() or worker_js.stat().st_size < 10000:
    errors.append('missing or invalid dist/server/index.js worker bundle')
robots = (DIST / 'robots.txt').read_text()
if 'Allow: /' not in robots or 'Sitemap: https://optimalfloorcare.com/sitemap.xml' not in robots:
    errors.append('robots.txt invalid')

if errors:
    print('FAIL:')
    for e in errors:
        print(' -', e)
    raise SystemExit(1)

print(
    f'PASS: {len(pages)} HTML pages built; {len(new_locs)}/{len(live_locs)} live sitemap URLs matched 100%; '
    f'{link_count} internal links & assets verified; {len(cities)*len(services)} city-service connections; '
    f'JSON-LD, unique metadata, AI visibility & Lead-Hook contract (app.optimalai.systems/api/website-estimates) verified!'
)
