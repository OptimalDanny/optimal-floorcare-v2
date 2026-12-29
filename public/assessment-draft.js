/* This tab's care choices. Strictly categorical. Customer notes, location, contact,
   photographs and recovery proofs never enter this record or travel in links. */
(() => {
  'use strict';
  const key = 'optimal.restoration.choices';
  const ttl = 30 * 60 * 1000;
  const serviceFor = {
    hardwood: 'hardwood-floor-refinishing', wax: 'floor-wax-polish-removal',
    tile: 'tile-grout-cleaning-color-sealing', stone: 'natural-stone-marble-restoration',
    marble: 'natural-stone-marble-restoration', travertine: 'natural-stone-marble-restoration',
    lvp: 'lvp-lvt-laminate-cleaning-protection', laminate: 'lvp-lvt-laminate-cleaning-protection',
    vct: 'commercial-vct-floor-scrubbing-recoating', carpet: 'commercial-carpet-cleaning', unsure: 'unsure'
  };
  const allowed = {
    material: Object.keys(serviceFor), property: ['residential','commercial'],
    service: [...Object.values(serviceFor),'turnover','ceramic'],
    application: ['Floor','Entry','Tabletop','Counter','Shower','Other'],
    problem: ['dull','scratches','finish','buildup','dirty-grout','discolored-grout','stains','etching','shine','traffic','cleaning','other','cloudy']
  };
  const clean = values => Object.fromEntries(Object.keys(allowed).filter(k =>
    allowed[k].includes(values?.[k]) || values?.[k] === '').map(k => [k,values[k]]));
  function load() {
    try {
      const data = JSON.parse(sessionStorage.getItem(key));
      if (data?.expiry > Date.now() && data.expiry <= Date.now()+ttl)
        return {saved:clean(data.saved), suggested:clean(data.suggested), expiry:data.expiry};
      sessionStorage.removeItem(key);
    } catch { /* Link context still works without tab storage. */ }
    return {saved:{},suggested:{}};
  }
  let draft = load(), dirty = false;
  const get = () => ({...draft.suggested,...draft.saved});
  const materialFrom = value => value === 'unknown' ? 'unsure' : allowed.material.includes(value) ? value : '';
  const materialOf = service => Object.keys(serviceFor).find(key => serviceFor[key] === service) || '';
  const commit = () => {
    if (!dirty) return;
    try { sessionStorage.setItem(key,JSON.stringify({...draft,expiry:Date.now()+ttl})); } catch { /* Memory only. */ }
    dirty = false;
  };
  const confirm = values => {
    const valid = clean(values);
    if ('material' in valid && valid.material !== get().material) {
      delete draft.saved.problem;
      delete draft.saved.application;
      delete draft.saved.service;
      draft.suggested = {};
    }
    Object.assign(draft.saved,valid);
    dirty = true;
  };
  const suggest = (value, application) => {
    const material = materialFrom(value);
    if (!material) return;
    draft.suggested = clean({material, service:serviceFor[material], application});
    dirty = true;
  };
  function clear() {
    dirty = false;
    draft = {saved:{},suggested:{}};
    try { sessionStorage.removeItem(key); } catch { /* Memory only. */ }
    window.dispatchEvent(new Event('optimal:draft-clear'));
  }
  window.optimalDraft = {get,confirm,suggest,clear,confirmed:()=>({...draft.saved}),materialOf,serviceFor};
  // Save only allowlisted choices on leaving. Restore up-to-date choices after Back.
  window.addEventListener('pagehide',commit);
  window.addEventListener('pageshow',e=>{ if(e.persisted) draft=load(); });
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href]');
    if (!a || event.defaultPrevented) return;
    const url = new URL(a.href,location.href);
    if (url.origin !== location.origin || url.pathname !== '/estimate/' || document.getElementById('estimate-form')) return;
    const p=url.searchParams;
    const example = ['business-showcase','home-showcase'].includes(p.get('source'));
    if (example && !a.textContent.toLowerCase().includes('walkthrough')) p.delete('property');
    const active = get(), requestedService = p.get('service');
    const matching = active.material && serviceFor[active.material] === requestedService;
    const material = materialFrom(a.dataset.assessMaterial || p.get('material')) ||
      (matching ? active.material : materialOf(requestedService)) || (!requestedService ? active.material : '');
    if (material) {
      const fallback = material === 'marble' && a.dataset.assessMaterial === 'marble' ? 'Tabletop' : undefined;
      const application = a.dataset.assessApplication || p.get('application') || fallback || (active.material === material ? active.application : '');
      if (!requestedService && !p.has('source') && !p.has('material')) {
        const service = active.service || serviceFor[material];
        if (service && !['ceramic','unsure'].includes(service)) p.set('service',service);
      }
      p.set('material',material);
      if (allowed.application.includes(application)) p.set('application',application);
      suggest(material,application);
    }
    // Only a link naming a service, material or requested property is a commitment.
    // A previously confirmed choice always wins; conflicting suggestions are
    // offered as explicit edits in the form.
    const changes = {};
    if (!('material' in draft.saved) && material && (a.dataset.assessMaterial || requestedService || p.has('source'))) {
      changes.material=material;
      changes.service=requestedService || serviceFor[material];
      if (allowed.application.includes(p.get('application'))) changes.application=p.get('application');
    }
    if (!('property' in draft.saved) && p.has('property')) changes.property=p.get('property');
    if (Object.keys(changes).length) confirm(changes);
    const original=a.href;
    a.href=url.href;
    setTimeout(()=>{if(a.href===url.href)a.href=original;},0);
  });
})();
