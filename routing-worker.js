// Serve page HTML here so Sites' matching static assets cannot bypass host normalization.
const ORIGIN = 'https://optimalfloorcare.com';
const legacyRoutes = new Map(Object.entries(__LEGACY_ROUTES__).map(([path, target]) => [decodeURIComponent(path), target]));

const estimateMetadata = __ESTIMATE_METADATA__;
const estimatePage = __ESTIMATE_PAGE__;
const publicPages = new Map(Object.entries(__PUBLIC_PAGES__));
const errorPage = __ERROR_PAGE__;
const crawlerFiles = new Map(Object.entries(__CRAWLER_FILES__));

// Match the existing intake's URL selections without touching its field values.
function metadataForEstimate(url) {
  const service = url.searchParams.get('service');
  const commercial = url.searchParams.get('property') === 'commercial'
    || service === 'turnover' || service?.startsWith('commercial-');
  const key = commercial && Object.hasOwn(estimateMetadata, `commercial:${service}`)
    ? `commercial:${service}` : service;
  return Object.hasOwn(estimateMetadata, key) && !['general', 'commercial'].includes(key)
    ? estimateMetadata[key] : estimateMetadata[commercial ? 'commercial' : 'general'];
}

const escapeAttribute = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function withEstimateMetadata(html, metadata) {
  // Restrict changes to the head. Form markup, scripts and JSON-LD stay intact.
  return html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, head => head
    .replace(/<title>[^<]*<\/title>/i, `<title>${escapeAttribute(metadata.title)}</title>`)
    .replace(/<meta\b[^>]*>/gi, tag => {
      const name = tag.match(/\b(?:name|property)=["']([^"']+)["']/i)?.[1];
      const value = ['og:title', 'twitter:title'].includes(name) ? metadata.title
        : ['description', 'og:description', 'twitter:description'].includes(name) ? metadata.description : null;
      return value === null ? tag : tag.replace(/\bcontent=(["'])[\s\S]*?\1/i, `content="${escapeAttribute(value)}"`);
    }));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let path;
    try { path = decodeURIComponent(url.pathname).replace(/\/+$/, '') || '/'; }
    catch { return new Response('Invalid URL', {status: 400}); }
    const isRead = request.method === 'GET' || request.method === 'HEAD';
    const target = legacyRoutes.get(path);
    if (target && isRead) {
      const destination = new URL(target, ORIGIN);
      destination.search = url.search;
      return Response.redirect(destination.href, 301);
    }
    if (url.hostname === 'www.optimalfloorcare.com') {
      url.hostname = 'optimalfloorcare.com';
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.href, 308);
    }
    if (path === '/estimate' && isRead) {
      const body = request.method === 'HEAD' ? null
        : withEstimateMetadata(estimatePage, metadataForEstimate(url));
      return new Response(body, {status: 200, headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-cache',
        'X-Content-Type-Options': 'nosniff'
      }});
    }
    if (isRead) {
      const crawler = crawlerFiles.get(path);
      if (crawler) return new Response(request.method === 'HEAD' ? null : crawler.body, {
        headers: {'Content-Type': crawler.type, 'Cache-Control': 'public, max-age=0, must-revalidate'}
      });
      const route = path.endsWith('/index.html') ? path.slice(0, -11) || '/' : path;
      const page = publicPages.get(route);
      if (page) {
        const canonicalPath = route === '/' ? route : route + '/';
        if (url.pathname !== canonicalPath) {
          url.pathname = canonicalPath;
          return Response.redirect(url.href, 307);
        }
        const cache = {'Cache-Control': 'public, max-age=0, must-revalidate', 'ETag': page.etag};
        if (request.headers.get('If-None-Match') === page.etag) return new Response(null, {status: 304, headers: cache});
        return new Response(request.method === 'HEAD' ? null : page.body, {headers: {
          ...cache, 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff'
        }});
      }
    }
    const response = await env.ASSETS.fetch(request);
    if (response.status === 404 && isRead) {
      return new Response(request.method === 'HEAD' ? null : errorPage, {status:404, headers:{'Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex'}});
    }
    return response;
  }
};
