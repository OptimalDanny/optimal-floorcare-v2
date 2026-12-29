(() => {
  // Queue page attribution synchronously. Defer vendor execution until the
  // opening image has painted or the visitor starts using the page.
  // Planning pages may contain a customer-entered room name. Keep replay and
  // marketing form capture off these pages, while preserving categorical events.
  const protectedPage = /^\/(estimate|floor-area-calculator|floor-care-guide|maintenance-planner)(?:\/|$)/.test(location.pathname);
  const hub = protectedPage ? null : document.querySelector('#hs-script-loader[data-src]');
  const queue = [];
  function scheduleMarketing(callback) { if (hub) queue.push(callback); else callback(); }
  if (hub) {
    const events = ['pointerdown', 'keydown', 'scroll', 'pagehide'];
    const start = () => {
      events.forEach(type => removeEventListener(type, start));
      if (!hub.isConnected) return;
      const tag = document.createElement('script');
      tag.async = true;
      tag.id = hub.id;
      tag.src = hub.dataset.src;
      hub.replaceWith(tag);
      queue.splice(0).forEach(startTag => startTag());
    };
    events.forEach(type => addEventListener(type, start, {passive:true}));
    const photo = document.querySelector('.paper-lead-photo img, .project-intro img');
    const ready = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      if ('requestIdleCallback' in window) requestIdleCallback(start, {timeout:1200});
      else setTimeout(start, 400);
    }));
    if (photo && !photo.complete) {
      photo.addEventListener('load',ready,{once:true});
      photo.addEventListener('error',ready,{once:true});
    } else ready();
    setTimeout(start, 3500);
  }
// Shared by every page. Hash-based tour navigation keeps this document's instance.
(function (c, l, a, r, i) {
  'use strict';
  if (protectedPage || c[a] || l.getElementById('optimal-clarity')) return;

  c[a] = function () { (c[a].q = c[a].q || []).push(arguments); };
  const tag = l.createElement(r);
  tag.id = 'optimal-clarity';
  tag.async = true;
  tag.src = 'https://www.clarity.ms/tag/' + i;
  scheduleMarketing(() => l.head.appendChild(tag));
})(window, document, 'clarity', 'script', 'yiwcea8rtl');

// Google Analytics shares the same global entry point without changing the tour.
(function (w, d) {
  'use strict';
  if (d.getElementById('optimal-google-tag')) return;

  w.dataLayer = w.dataLayer || [];
  w.gtag = w.gtag || function () { w.dataLayer.push(arguments); };
  w.gtag('js', new Date());
  const source = document.referrer ? new URL(document.referrer) : null;
  w.gtag('config', 'G-536PNNGCZP', {
    page_location:location.origin + location.pathname,
    page_referrer:source ? source.origin + source.pathname : ''
  });

  const tag = d.createElement('script');
  tag.id = 'optimal-google-tag';
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=G-536PNNGCZP';
  scheduleMarketing(() => d.head.appendChild(tag));
})(window, document);

// Measure intent without sending names, contact details, messages or photos.
(() => {
  if (window.optimalTrack) return;
  const events = new Set([
    'phone_click', 'estimate_click', 'estimate_start', 'estimate_review', 'estimate_validation_failure',
    'estimate_submit_attempt', 'estimate_recovery_needed', 'estimate_success', 'photo_upload_success', 'photo_upload_failure',
    'commercial_walkthrough_click', 'service_click', 'project_click', 'tour_select',
    'surface_explorer_select', 'guide_start', 'guide_complete', 'calculator_use', 'calculator_handoff', 'gallery_compare', 'maintenance_handoff', 'maintenance_mix', 'maintenance_print', 'maintenance_calendar'
  ]);
  const allowed = {
    care_plan:['ongoing','turnover'],
    placement:['content','header','footer','area-studio','surface-assessment'],
    property_type:['residential','commercial','unspecified'],
    service:['hardwood-floor-refinishing','floor-wax-polish-removal','natural-stone-marble-restoration',
      'tile-grout-cleaning-color-sealing','lvp-lvt-laminate-cleaning-protection','commercial-carpet-cleaning',
      'commercial-vct-floor-scrubbing-recoating','other-or-unspecified','turnover','ceramic','unsure'],
    surface:['stone','marble','travertine','lvp','laminate','hardwood','tile','grout','vct','carpet','unsure','shower'],
    project:['hardwood-screen-recoat-akron-ohio','lvp-cleaning-beachwood-ohio',
      'marble-table-restoration-broadview-heights-ohio','marble-table-broadview-heights','natural-stone-protection-bath-ohio']
  };
  window.optimalTrack = (name, fields = {}) => {
    if (!events.has(name)) return;
    const safe = Object.fromEntries(Object.entries(fields).filter(([key,value]) => Object.hasOwn(allowed,key) && allowed[key].includes(value)));
    window.gtag?.('event', name, {page_path: location.pathname, transport_type: 'beacon', ...safe});
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    const placement = link.closest('header') ? 'header' : link.closest('footer') ? 'footer' : 'content';
    if (href.startsWith('tel:')) window.optimalTrack('phone_click', {placement});
    else {
      const url = new URL(href, location.origin);
      if (url.origin === location.origin && url.pathname === '/estimate/' && location.pathname !== '/estimate/') {
        window.optimalTrack('estimate_click', {placement});
        if (url.searchParams.get('property') === 'commercial') window.optimalTrack('commercial_walkthrough_click', {placement});
      }
      const service = url.pathname.match(/^\/services\/([^/]+)\/$/)?.[1];
      const project = url.pathname.match(/^\/projects\/([^/]+)\/$/)?.[1];
      if (url.origin === location.origin && service) window.optimalTrack('service_click', {placement,service});
      if (url.origin === location.origin && project) window.optimalTrack('project_click', {placement,project});
    }
  });
})();

})();
