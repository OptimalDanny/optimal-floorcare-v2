/* Public assessment intake. Drafts and recovery secrets stay in tab memory only. */
(() => {
  'use strict';
  const form = document.querySelector('#estimate-form');
  if (!form) return;
  const api = form.action;
  const property = form.elements.propertyType;
  const service = form.elements.service;
  const photo = form.querySelector('input[type=file]');
  const status = document.querySelector('#form-status');
  const submit = form.querySelector('button[type=submit]');
  const community = document.querySelector('#community');
  const steps = [...form.querySelectorAll('[data-assessment-step]')];
  const next = form.querySelector('[data-assessment-next]');
  const back = form.querySelector('[data-assessment-back]');
  const progress = form.querySelector('[data-assessment-progress]');
  const mode = form.querySelector('.entry-mode');
  const preference = form.querySelector('#preferred-contact');
  const company = form.querySelector('#project-company');
  const omitPhoto = form.querySelector('[data-photo-omit]');
  let singlePage = false;
  const recovery = form.querySelector('[data-recovery-panel]');
  const recover = form.querySelector('[data-recover]');
  const retry = form.querySelector('[data-retry-original]');
  // Enable only after the additive receipt schema and backend are verified live.
  const receipts = form.dataset.receiptEnabled === 'true';
  const services = {
    'hardwood-floor-refinishing': 'Hardwood Floor Refinishing & Recoating',
    'floor-wax-polish-removal': 'Floor Wax & Polish Removal',
    'natural-stone-marble-restoration': 'Natural Stone & Marble Restoration',
    'lvp-lvt-laminate-cleaning-protection': 'LVP, Vinyl & Laminate Cleaning & Coatings',
    'tile-grout-cleaning-color-sealing': 'Tile & Grout Cleaning & Sealing',
    'commercial-vct-floor-scrubbing-recoating': 'VCT Wax Removal & Protection',
    'commercial-carpet-cleaning': 'Commercial Carpet Cleaning',
    turnover: 'Unit Turnover Cleaning', unsure:'Multiple Surfaces / Not Sure', ceramic:'Silicon-Ceramic Surface Protection'
  };
  let stage = 0, state = 'editing', operation = 0;
  let attempt = null, uploadedFile = null, savedPhotoToken = null, previewURL = null;
  let successTracked = false, conflictingReference = false;
  const protectPendingRequest = event => { event.preventDefault(); event.returnValue = ''; };
  const locked = () => ['uploading','submitting','uncertain','recovering','saved'].includes(state);
  const busy = () => ['uploading','submitting','recovering'].includes(state);
  const setMessage = (text, error = false) => { status.textContent = text; status.className = error ? 'error' : ''; };
  const track = event => window.optimalTrack?.(event, {
    property_type: ['residential','commercial'].includes(property.value) ? property.value : 'unspecified',
    service: Object.keys(services).find(key => services[key] === service.value) || 'other-or-unspecified'
  });
  function updateServices() {
    const commercial = property.value === 'commercial';
    service.querySelectorAll('[data-commercial]').forEach(option => {
      option.hidden = option.disabled = !commercial;
      if (option.disabled && option.selected) service.value = '';
    });
    for (const [selector, hidden] of [['.consultation-payment',commercial],['.property-assessment',!commercial],['[data-consultation-summary]',commercial],['[data-commercial-summary]',!commercial]]) {
      const node = document.querySelector(selector); if (node) node.hidden = hidden;
    }
    form.querySelectorAll('[data-commercial-field]').forEach(node => { node.hidden = !commercial; });
    form.elements.details.placeholder = commercial ? 'Tell us about surfaces, access, occupied areas and timing goals.' : 'Which surfaces need attention? What problems are you noticing?';
  }
  const params = new URLSearchParams(location.search), requested = params.get('service');
  // Only published service-area slugs can prefill this editable field.
  const towns = ['Avon','Bath','Beachwood','Brecksville','Broadview Heights','Chagrin Falls','Gates Mills','Hinckley','Hudson','Hunting Valley','Medina','Moreland Hills','North Ridgeville','Pepper Pike','Richfield','Solon','Uniontown','Westlake'];
  const town = towns.find(name => name.toLowerCase().replaceAll(' ','-') + '-ohio' === params.get('town'));
  if (town && community && !community.value) community.value = town;
  if (town) community.addEventListener('input',()=>{
    // Editing a public town suggestion supersedes it. Never encode its replacement.
    const url = new URL(location.href);
    url.searchParams.delete('town');
    history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  },{once:true});
  const draft = window.optimalDraft;
  const contextDetails = form.querySelector('[data-context-details]');
  const material = form.querySelector('#surface-material');
  const problem = form.querySelector('#surface-problem');
  const application = form.querySelector('#assessment-application');
  const fields = form.querySelector('[data-draft-feedback]');
  const floorSize = form.querySelector('#approximate-area');
  const details = form.elements.details;
  const serviceKey = () => Object.keys(services).find(key => services[key] === service.value) || '';
  const isObject = () => ['Tabletop','Counter','Shower'].includes(application.value);
  const isCommercial = slug => slug === 'turnover' || slug?.startsWith('commercial-');
  const explainChange = message => { fields.hidden = false; fields.textContent = message; };
  function setApplication() {
    const nonFloor = isObject();
    floorSize.disabled = nonFloor;
    floorSize.closest('label').hidden = nonFloor;
    const helper = form.querySelector('#area-field-help'); if (helper) helper.hidden = nonFloor;
    window.dispatchEvent(new Event('optimal:application'));
  }
  function requestChoices() {
    const values = {material:material.value, application:application.value, problem:problem.value,service:serviceKey()};
    if (property.value) values.property=property.value;
    draft?.confirm(values);
  }
  function projectDetail() {
    const figure=document.querySelector('.assessment-detail');
    if (!figure) return;
    const examples = {
      stone:['/assets/responsive/natural-stone-protection-bath-480.webp','Stone entry during treatment','Bath, Ohio · Natural stone protection in progress.'],
      marble:['/assets/marketing/marble-table-640.webp','Paired photographs of the marble tabletop','Broadview Heights · Marble tabletop. Lighting and viewpoint differ.'],
      lvp:['/assets/marketing/beachwood-landscape-448.webp','Floor of the cleaned and coated commercial lobby','Beachwood, Ohio · LVP after cleaning and a compatible coating.'],
      hardwood:['/assets/marketing/akron-landscape-448.webp','Wood grain on the recoated hardwood in Akron','Akron, Ohio · Original hardwood after a screen and recoat.']
    };
    const sample = examples[material.value] || examples[property.value==='commercial'?'lvp':'hardwood'];
    const img=figure.querySelector('img');
    img.src=sample[0];img.alt=sample[1];figure.querySelector('figcaption').textContent=sample[2];
    figure.classList.toggle('table-example',material.value==='marble');
  }
  const initial = draft?.confirmed() || {};
  const suggestions = draft?.get() || {};
  const isShowcase=['home-showcase','business-showcase'].includes(params.get('source'));
  let initialProperty = !isShowcase && ['commercial','residential'].includes(params.get('property')) ? params.get('property') : '';
  if (!initialProperty && !isShowcase && isCommercial(requested) && Object.hasOwn(services,requested)) initialProperty='commercial';
  property.value = initial.property ?? initialProperty;
  updateServices();
  const offered = Object.hasOwn(services,requested) ? requested : '';
  const explicitMaterial = material.value || (offered && draft?.materialOf(offered));
  const chosenMaterial = initial.material ?? (explicitMaterial || suggestions.material || '');
  const sameMaterial = explicitMaterial === chosenMaterial || !explicitMaterial;
  const match = initial.service ?? (sameMaterial && offered || draft?.serviceFor[chosenMaterial] || suggestions.service || '');
  if (Object.hasOwn(services,match) && (!isCommercial(match) || property.value==='commercial')) service.value=services[match];
  if (chosenMaterial && [...material.options].some(option=>option.value===chosenMaterial) && chosenMaterial!==material.value) {
    material.value=chosenMaterial;
    material.dispatchEvent(new Event('change'));
  }
  const locationType = params.get('application');
  const applicationHint = sameMaterial && [...application.options].some(option=>option.value===locationType) ? locationType : '';
  application.value = initial.application ?? (applicationHint || (chosenMaterial === suggestions.material ? suggestions.application : '') || '');
  if (Object.hasOwn(initial,'problem')) problem.value = initial.problem;
  setApplication();
  projectDetail();
  if (material.value || application.value || problem.value) contextDetails.open = true;
  if (chosenMaterial || match) draft?.confirm({material:material.value, application:application.value,service:serviceKey()});
  if (property.value) draft?.confirm({property:property.value});
  if (problem.value) draft?.confirm({problem:problem.value});
  if (!sameMaterial || initialProperty && property.value !== initialProperty || offered && serviceKey() !== offered) {
    explainChange('Your previous request is still selected. Change the property, service or material below to request different care.');
  }
  if (params.get('town')==='other') {
    community.value='';
    community.placeholder='Enter your town or ZIP';
  }
  property.addEventListener('change', () => {
    updateServices();
    if (!service.value && property.value==='commercial' && ['vct','carpet'].includes(material.value)) {
      service.value=services[draft.serviceFor[material.value]];
    }
    if (property.value!=='commercial' && ['carpet','vct'].includes(material.value)) {
      material.value='';
      material.dispatchEvent(new Event('change'));
      explainChange('Commercial surface choices are set aside. Select the service for this property.');
    }
    draft?.confirm({property:property.value,service:serviceKey(),material:material.value});
  });
  application.addEventListener('change',()=>{setApplication(); draft?.confirm({application:application.value});});
  problem.addEventListener('change',()=>draft?.confirm({problem:problem.value}));
  let updating = false;
  function reviseMaterial() {
    const hadProblem = Boolean(problem.value);
    problem.value = '';
    if (isObject() && !['marble','stone','travertine','tile'].includes(material.value)) {
      application.value = '';
      application.dispatchEvent(new Event('change'));
    }
    setApplication();
    if (initial.material || hadProblem || params.has('problem')) {
      explainChange('Check the new surface and concern. Conditions tied to the earlier surface were cleared. Your notes and room entries stay available.');
    }
  }
  material.addEventListener('change', () => {
    if (updating) return;
    const key = draft?.serviceFor[material.value];
    service.value = key && (!isCommercial(key) || property.value==='commercial') ? services[key] || '' : '';
    reviseMaterial();
    requestChoices();
  });
  service.addEventListener('change', () => {
    const key = serviceKey();
    const nextMaterial = draft?.materialOf(key);
    if (nextMaterial && key !=='unsure' && draft?.serviceFor[material.value] !== key &&
        !(key==='floor-wax-polish-removal' && material.value==='hardwood')) {
      updating = true;
      material.value = nextMaterial==='wax' ? '' : nextMaterial;
      material.dispatchEvent(new Event('change'));
      updating = false;
      reviseMaterial();
    }
    requestChoices();
  });
  // The commercial worksheet is part of this form. Area names and other free
  // text live only in the controls, never in analytics, links or draft storage.
  const rows = form.querySelector('[data-walk-rows]');
  const addArea = form.querySelector('[data-walk-add]');
  const walkCount = form.querySelector('[data-walk-count]');
  const commercialAreaLabels = {
    area:'Area',surface:'Material',size:'Approximate sq ft',traffic:'Foot traffic',
    condition:'Condition',access:'Access',timing:'Service window',obstacles:'Furniture or equipment',care:'Current maintenance'
  };
  const areaRows = () => property.value !== 'commercial' ? [] : [...rows.querySelectorAll('fieldset')].map(row=>
    Object.fromEntries([...row.querySelectorAll('[data-key]')].map(i=>[i.dataset.key,i.value.trim()]).filter(([,value])=>value))
  ).filter(row=>Object.keys(row).length);
  const areaDescriptions = () => areaRows().map((row,index)=>'Area '+(index+1)+' · '+Object.entries(row).map(([key,value])=>
    key==='area'?value:key==='surface'?value:key==='size'?'Approx. '+value+' sq ft':commercialAreaLabels[key]+' — '+value
  ).join(' · '));
  let suggestedForAreas = false;
  const refreshAreas = () => {
    [...rows.querySelectorAll('fieldset')].forEach((row,i)=>{
      row.querySelector('legend').textContent='Area '+(i+1);
      row.querySelector('button').setAttribute('aria-label','Remove area '+(i+1));
    });
    const areas = areaRows();
    walkCount.textContent = areas.length ? areas.length+' '+(areas.length===1?'area':'areas')+' to review' : '';
    if (areas.length && !service.value) {
      service.value=services.unsure;
      suggestedForAreas=true;
    } else if (!areas.length && suggestedForAreas) {
      if (service.value===services.unsure) service.value='';
      suggestedForAreas=false;
    }
  };
  addArea.addEventListener('click',()=>{
    const row=form.querySelector('#walk-row').content.firstElementChild.cloneNode(true);
    rows.append(row);
    row.querySelector('button').addEventListener('click',()=>{
      const focus=(row.nextElementSibling||row.previousElementSibling)?.querySelector('input') || addArea;
      row.remove(); refreshAreas(); focus.focus();
    });
    row.querySelector('input').focus();
    refreshAreas();
  });
  service.addEventListener('change',()=>{suggestedForAreas=false;});
  rows.addEventListener('input',refreshAreas);
  property.addEventListener('change',refreshAreas);
  property.addEventListener('change',projectDetail);
  material.addEventListener('change',projectDetail);
  form.querySelector('#walk-surfaces').addEventListener('change',refreshAreas);
  const resetPanel = form.querySelector('[data-start-over]'), resetButton=resetPanel.querySelector('[data-draft-reset]');
  const resetConfirm = resetPanel.querySelector('[data-reset-confirm]');
  resetPanel.hidden=false;
  resetButton.addEventListener('click',()=>{
    if (locked()) return;
    resetConfirm.hidden=false; resetButton.hidden=true; resetPanel.querySelector('[data-keep]').focus();
  });
  resetPanel.querySelector('[data-keep]').addEventListener('click',()=>{
    resetConfirm.hidden=true;resetButton.hidden=false;resetButton.focus();
  });
  resetPanel.querySelector('[data-clear]').addEventListener('click',()=>{
    if (locked()) return;
    draft?.clear();
    form.reset();
    revokePreview();
    location.replace('/estimate/');
  });
  // Header/footer links to this same request should not reload a filled form.
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href="/estimate/"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault(); focusStep();
  });
  form.addEventListener('input', () => track('estimate_start'), {once:true});
  function setState(nextState) {
    state = nextState;
    // Avoid a permanent beforeunload listener: it prevents ordinary draft
    // restoration from the back/forward cache in some browsers.
    if (['uncertain','uploading','submitting','recovering'].includes(state)) window.addEventListener('beforeunload',protectPendingRequest);
    else window.removeEventListener('beforeunload',protectPendingRequest);
    resetPanel.hidden = locked();
    if (omitPhoto) omitPhoto.hidden = true;
    if (state==='unable' || state==='uncertain') track('estimate_recovery_needed');
    form.dataset.submissionState = state;
    form.setAttribute('aria-busy', busy() ? 'true' : 'false');
    steps.forEach(step => {
      if (step.tagName === 'FIELDSET') step.disabled = locked();
      step.querySelectorAll('[data-review-edit]').forEach(button => { button.disabled = locked(); });
    });
    if (back) back.disabled = locked();
    if (next) next.disabled = locked();
    submit.disabled = locked();
    if (recover) recover.disabled = busy();
    if (retry) retry.disabled = busy();
    if (recovery) recovery.hidden = !['uncertain','recovering'].includes(state);
    submit.textContent = state === 'uploading' ? 'Uploading your photo…' : state === 'submitting' ? 'Saving your request…' : state === 'saved' ? 'Request saved' : 'Send assessment request';
  }
  function focusStep() {
    const heading = steps[stage]?.querySelector('legend,h2');
    heading?.focus({preventScroll:true});
    steps[stage]?.scrollIntoView({block:'start',behavior:'auto'});
  }
  function showStage(index, focus = true) {
    stage = singlePage && index < 2 ? 0 : Math.max(0, Math.min(steps.length - 1, index));
    if (mode) mode.hidden = stage === 2;
    if (progress) progress.hidden = singlePage;
    steps.forEach((step, i) => { step.hidden = singlePage ? (i === 2) !== (stage === 2) : i !== stage; });
    progress?.querySelectorAll('li').forEach((marker, i) => { if (i === stage) marker.setAttribute('aria-current','step'); else marker.removeAttribute('aria-current'); });
    const note = form.querySelector('[data-step-status]'); if (note) note.textContent = singlePage ? (stage === 2 ? 'Review your request' : 'Project and contact details') : `Step ${stage + 1} of 3 · ${['Your project','Contact & photo','Review'][stage]}`;
    if (back) back.hidden = stage === 0;
    if (next) { next.hidden = stage === 2; next.textContent = stage === 0 && !singlePage ? 'Continue to contact' : 'Review my request'; }
    submit.hidden = stage !== 2;
    const policy = form.querySelector('[data-assessment-policy]'); if (policy) policy.hidden = stage !== 2;
    const consent = form.querySelector('.assessment-consent'); if (consent) consent.hidden = stage !== 2;
    const requiredNote = form.querySelector('.required-note'); if (requiredNote) requiredNote.hidden = stage === 2;
    if (stage === 2) { renderReview(); track('estimate_review'); }
    if (focus) focusStep();
  }
  // Both layouts edit the same controls and require the same review before submission.
  mode?.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    if (locked()) return;
    singlePage = button.dataset.entryLayout === 'single';
    mode.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    setMessage('');
    showStage(0, false);
  }));
  // Fixed labels only. Never attach referrer URLs, query strings or tracking IDs.
  function referral() {
    if (!document.referrer) return '';
    let source;
    try {source = new URL(document.referrer);} catch {return '';}
    if (source.origin === location.origin) {
      const pages = {'/':'Homepage','/businesses/':'Commercial floor care','/maintenance-planner/':'Maintenance planner',
        '/floor-area-calculator/':'Area calculator','/floor-care-guide/':'Floor care guide'};
      return pages[source.pathname] || '';
    }
    if (source.protocol !== 'https:') return '';
    return ['optimalgroup.si','optimalnetworksystems.com','optimalai.systems'].find(host=>source.hostname===host || source.hostname==='www.'+host) || '';
  }
  function composedDetails() {
    const locationNote = community?.value.trim() ? `Community or ZIP: ${community.value.trim()}\n\n` : '';
    const areas = areaDescriptions();
    const extras = [];
    if (application.value) extras.push('Application: '+application.value);
    const ext = phoneParts()[1];
    if (ext) extras.push('Phone extension: '+ext);
    const context = window.optimalProjectContext?.() || '';
    const notes = details.value.trim();
    const request = areas.length && !context.includes('Inquiry context: Commercial walkthrough') ? 'Inquiry context: Commercial walkthrough\n\n' : '';
    const contact = preference?.value ? 'Preferred contact method: ' + preference.value : '';
    const page = referral();
    return ['[Website: optimalfloorcare.com]',page && 'Referred from: '+page,locationNote.trim(),contact,request.trim(),context.trim(),extras.join('\n'),areas.join('\n'),
      notes && 'Customer notes\n'+notes].filter(Boolean).join('\n\n');
  }
  function phoneParts() {
    return form.elements.phone.value.normalize('NFKC').trim().replace(/\s+/g,' ').replace(/[‐‑–—]/g,'-')
      .split(/\s*(?:ext(?:ension)?\.?|x|#)\s*/i);
  }
  function validateContact() {
    form.elements.name.setCustomValidity(form.elements.name.value.trim() ? '' : 'Please enter your name.');
    const parts = phoneParts(), digits = parts[0].replace(/\D/g,'');
    const valid = /^\+?[\d\s().-]+$/.test(parts[0]) && digits.length >= 10 && digits.length <= 15 && parts.length <= 2 && (parts.length === 1 || /^\d{1,6}$/.test(parts[1]));
    const email = form.elements.email.value.trim();
    form.elements.phone.setCustomValidity(!form.elements.phone.value.trim() ? (preference?.value === 'Phone' ? 'Add a phone number or change your preferred reply.' : email || preference?.value === 'Email' ? '' : 'Enter a phone number or an email address.') :
      valid ? '' : 'Enter a phone number with 10 to 15 digits, including an area code.');
    form.elements.email.setCustomValidity(!email && preference?.value === 'Email' ? 'Add an email address or change your preferred reply.' : !email || /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? '' : 'Check the email address and domain.');
  }
  function photoType(file) {
    const extension = file.name.split('.').pop().toLowerCase();
    const expected = {jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',heif:'image/heif'}[extension];
    const type = file.type || expected;
    return expected && ['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(type) ? type : null;
  }
  function revokePreview() { if (previewURL) URL.revokeObjectURL(previewURL); previewURL = null; }
  function updatePhotoPreview() {
    const holder = form.querySelector('[data-photo-preview]'); if (!holder) return;
    const image = holder.querySelector('img'), note = holder.querySelector('[data-photo-preview-note]');
    revokePreview(); const file = photo?.files[0];
    holder.hidden = !file;
    if (!file) { image.removeAttribute('src'); return; }
    image.hidden = false; note.textContent = 'Selected photo · not uploaded yet';
    image.onload = () => { image.hidden = false; };
    image.onerror = () => { image.hidden = true; note.textContent = 'A preview is unavailable for this file. The selected attachment can still be sent if it meets the supported format and size limits.'; };
    previewURL = URL.createObjectURL(file); image.src = previewURL;
  }
  function checkPhoto(report = true) {
    const files = photo ? [...photo.files] : [];
    const message = files.length > 1 || files.some(file => file.size > 8 * 1024 * 1024 || file.size <= 0) ? 'Please choose one photo up to 8 MB.' : files.some(file => !photoType(file)) ? 'Please choose a JPG, PNG, WebP, HEIC or HEIF photo.' : '';
    photo?.setCustomValidity(message);
    const remove = document.querySelector('#remove-photo'); if (remove) remove.hidden = !files.length;
    document.querySelector('#photo-list')?.replaceChildren(...files.map(file => { const item = document.createElement('li'); item.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB`; return item; }));
    if (message && report) setMessage(message,true);
    return !message;
  }
  function validate(index) {
    if (index === 1 || index === undefined) validateContact();
    const limit = areaRows().length ? 5000 : 2500;
    details.setCustomValidity(composedDetails().length > limit ? 'Please shorten project notes or planning details. The combined request allows '+limit.toLocaleString('en-US')+' characters. Your entries are unchanged.' :
      (window.optimalMeasurements?.() || '').length > 1200 ? 'Please shorten measurements to 1,200 characters or less before continuing.' : '');
    if (index === 1 || index === undefined) checkPhoto();
    const controls = index === undefined ? [...form.querySelectorAll('input,select,textarea')] : [...steps[index].querySelectorAll('input,select,textarea')];
    const invalid = controls.find(input => !input.disabled && !input.checkValidity());
    if (!invalid) return true;
    track('estimate_validation_failure');
    const step = invalid.closest('[data-assessment-step]');
    if (step) showStage(Number(step.dataset.assessmentStep),false);
    const disclosure = invalid.closest('details'); if (disclosure) disclosure.open = true;
    setMessage(invalid.validationMessage || 'Please review the highlighted field. Your entries are still here.',true);
    invalid.reportValidity(); invalid.focus(); return false;
  }
  function formPayload() {
    // Additional labels stay in details. A room breakdown uses the supported measurements field.
    const data = new FormData(form), payload = {};
    for (const key of ['name','phone','email','propertyType','service','details','_honey','_next']) payload[key] = String(data.get(key) || '');
    payload.name = payload.name.trim();
    payload.email = payload.email.trim();
    payload.phone = phoneParts()[0];
    if (property.value === 'commercial' && company?.value.trim()) payload.companyName = company.value.trim();
    payload.details = composedDetails();
    const measurements=window.optimalMeasurements?.();
    if (measurements) payload.measurements=measurements;
    return payload;
  }
  function renderReview() {
    const list = form.querySelector('[data-review-summary]'); if (!list) return;
    const payload = formPayload(), file = photo?.files[0];
    const visit = window.optimalWalkthroughReview?.();
    const area = Number(form.querySelector('#approximate-area')?.value);
    const areaList = areaDescriptions();
    const rows = [
      ['Property', property.value === 'commercial' ? 'Commercial' : 'Residential',0],
      ...(material.value ? [['Material',material.selectedOptions[0].textContent,0]] : []),
      ...(application.value ? [['Application',application.value,0]] : []),
      ...(problem.value ? [['Concern',problem.selectedOptions[0].textContent,0]] : []),
      ...(window.optimalGuideAnswers?.().length ? [['Guide answers',window.optimalGuideAnswers().join('\n'),0]] : []),
      ...(areaList.length ? [['Areas to review',areaList.join('\n\n'),0]] : []),
      ...(payload.measurements ? [['Measurements',payload.measurements,0]] : []),
      ...(visit?.surfaces ? [['Surfaces',visit.surfaces,0]] : []),
      ...(!isObject() && area > 0 ? [['Floor area','Approximately '+area.toLocaleString('en-US',{maximumFractionDigits:3})+' sq ft',0]] : []),
      ...(visit?.maintenance || areaList.length || (visit && form.querySelector('#walk-frequency').value) ?
        [['Type of care',visit.maintenance || form.querySelector('#walk-frequency').selectedOptions[0].textContent,0]] : []),
      ...((visit?.surfaces || areaList.length) && payload.service === 'Multiple Surfaces / Not Sure' ? [] : [['Requested service', service.selectedOptions[0]?.textContent || payload.service,0]]),
      ...(community?.value.trim() ? [['Community or ZIP', community.value.trim(),0]] : []),
      ...(details.value.trim() ? [['Your notes',details.value.trim(),0]] : []),
      ...(payload.companyName ? [['Company / property',payload.companyName,0]] : []),
      ...(preference?.value ? [['Preferred reply',preference.value,1]] : []),
      ['Name',payload.name,1],...(payload.phone?[['Phone',form.elements.phone.value.trim(),1]]:[]),...(payload.email?[['Email',payload.email,1]]:[]),
      ['Photo',file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : 'No photo selected',1]
    ];
    const controls = {
      'Material':material, 'Concern':problem,'Application':application,'Measurements':isObject()?form.querySelector('[data-separate-dimensions] input'):form.querySelector('[data-edit-rooms]'),
      'Guide answers':form.querySelector('[id^="guide-edit-"]'),
      'Areas to review':form.querySelector('[data-walk-rows] input'),'Your notes':details,
      'Property':property, 'Requested service':service, 'Community or ZIP':community,
      'Preferred reply':preference, 'Company / property':company,
      'Name':form.elements.name, 'Phone':form.elements.phone, 'Email':form.elements.email, 'Photo':photo,
      'Type of care':form.querySelector('#walk-frequency'), 'Floor area':form.querySelector('#approximate-area'),
      'Surfaces':form.querySelector('#walk-surfaces input:checked'),
    };
    list.replaceChildren(...rows.map(([label,value,target]) => {
      const row = document.createElement('div'), term = document.createElement('dt'), description = document.createElement('dd'), valueText = document.createElement('span'), edit = document.createElement('button');
      term.textContent = label; valueText.textContent = value;
      edit.type = 'button'; edit.textContent = 'Edit'; edit.dataset.reviewEdit = ''; edit.setAttribute('aria-label',`Edit ${label.toLowerCase()}`); edit.addEventListener('click',() => {
        if (locked()) return;
        const control = controls[label];
        setMessage('');
        showStage(target,!control);
        if (control) {
          const disclosure = control.closest('details');
          if (disclosure) disclosure.open = true;
          control.focus({preventScroll:true});
          control.scrollIntoView({block:'center',behavior:'instant'});
        }
      });
      description.append(valueText,edit); row.append(term,description); return row;
    }));
    form.querySelector('[data-review-notes]').textContent = payload.details || 'No additional project notes.';
  }
  form.addEventListener('input', event => { if (locked()) return; if (event.target!==floorSize) event.target?.setCustomValidity?.(''); form.elements.details.setCustomValidity(''); if (state === 'unable') setState('editing'); });
  photo?.addEventListener('change',() => { photo.removeAttribute('capture'); if (locked()) return; uploadedFile = savedPhotoToken = null; checkPhoto(); updatePhotoPreview(); });
  document.querySelector('#remove-photo')?.addEventListener('click',() => { if (locked()) return; photo.value = ''; uploadedFile = savedPhotoToken = null; checkPhoto(); updatePhotoPreview(); setMessage('Photo removed. Your other entries are unchanged.'); });
  const camera = form.querySelector('[data-camera-photo]');
  if (camera) { camera.hidden = false; camera.addEventListener('click',() => { if (locked()) return; photo.setAttribute('capture','environment'); photo.click(); window.setTimeout(() => photo.removeAttribute('capture'),0); }); }
  function advance() {
    if (locked() || !validate(singlePage ? undefined : stage)) return;
    setMessage('');
    showStage(singlePage ? 2 : stage + 1);
  }
  next?.addEventListener('click', advance);
  omitPhoto?.addEventListener('click', () => {
    if (locked() || !photo) return;
    photo.value = ''; uploadedFile = savedPhotoToken = null;
    checkPhoto(); updatePhotoPreview(); omitPhoto.hidden = true;
    setMessage('Photo removed. Check the details below, then send your request.');
    showStage(2);
  });
  back?.addEventListener('click',() => { if (!locked()) { setMessage(''); showStage(stage - 1); } });
  function online() { return navigator.onLine !== false; }
  function updateOnline() { const note = form.querySelector('[data-offline-note]'); if (note) note.hidden = online(); }
  window.addEventListener('online',updateOnline); window.addEventListener('offline',updateOnline); updateOnline();
  function identity() {
    if (!window.crypto?.randomUUID || !window.crypto?.getRandomValues) throw new Error('identity');
    return {requestId:window.crypto.randomUUID(), recoveryToken:[...window.crypto.getRandomValues(new Uint8Array(32))].map(value=>value.toString(16).padStart(2,'0')).join('')};
  }
  function confirmed(response, body) { return response.ok && body?.success === true && (!receipts || body.requestId === attempt?.payload.requestId); }
  function saved() {
    setState('saved'); draft?.clear();
    if (!successTracked) { track('estimate_success'); successTracked = true; }
    setMessage('Your assessment request is saved. This is not a confirmed appointment. Opening the next steps…');
    window.location.assign('https://optimalfloorcare.com/estimate/thanks/');
  }
  function uncertain(text) {
    setState('uncertain');
    setMessage(text || 'We could not confirm whether the request was saved. Your original request is retained here.',true);
    if (recover) recover.hidden = !receipts;
    if (retry) retry.hidden = !receipts || conflictingReference;
    const copy = form.querySelector('[data-recovery-copy]');
    if (copy) copy.textContent = conflictingReference ? 'You can check the original receipt or call Danny to confirm what was received. This reference cannot be reused for a different request.' : receipts ? 'Check the saved receipt or retry the exact same request. Neither action creates a new request identity. Editing is paused while the original outcome is uncertain.' : 'Online receipt recovery is not available for this connection. Please call Optimal to check whether the request arrived before sending another one. We will not automatically send it again.';
  }
  // Older mobile WebViews may have AbortController without AbortSignal.timeout.
  function timeoutSignal(ms) {
    if (typeof AbortSignal?.timeout === 'function') return AbortSignal.timeout(ms);
    const controller = new AbortController();
    window.setTimeout(() => controller.abort(), ms);
    return controller.signal;
  }
  async function json(response) { try { return await response.json(); } catch { return null; } }
  async function sendOriginal() {
    if (!attempt || conflictingReference || busy() || state === 'saved') return;
    if (!online()) { uncertain('You appear to be offline. Reconnect to check or retry the same request. Your original details remain here.'); return; }
    const own = ++operation;
    setState('submitting'); setMessage('Saving your assessment request…'); track('estimate_submit_attempt');
    try {
      const response = await fetch(api,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:attempt.body,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:timeoutSignal(30000)});
      const result = await json(response); if (own !== operation) return;
      if (confirmed(response,result)) { saved(); return; }
      if (response.status === 400 || response.status === 422) {
        setState('unable'); attempt = null;
        // An expired or rejected photo can be authorized again on the next explicit send.
        uploadedFile = savedPhotoToken = null;
        setMessage('The request was not accepted. Please review the details and photo, then try again. Your entries are unchanged.',true); return;
      }
      if (response.status === 409 || response.status === 410) {
        conflictingReference=true;
        uncertain('The original request reference could not be used. Please call Optimal before trying another request.');
        if (retry) retry.hidden=true;
        return;
      }
      uncertain(response.status === 429 ? 'Please wait before checking this request again. You can also call Optimal.' : undefined);
    } catch { if (own === operation) uncertain(); }
  }
  async function reconcile() {
    if (!receipts || !attempt || busy() || state === 'saved') return;
    if (!online()) { uncertain('Reconnect before checking the request status. Your original request remains here.'); return; }
    const own = ++operation; setState('recovering'); setMessage('Checking for a saved request…');
    try {
      const {requestId,recoveryToken} = attempt.payload;
      const response = await fetch(api + '/receipt',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId,recoveryToken}),credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:timeoutSignal(15000)});
      const result = await json(response); if (own !== operation) return;
      if (confirmed(response,result)) { saved(); return; }
      uncertain(response.status === 404 ? 'No saved receipt is available yet. The original request may still be processing. Check again or retry this same request; do not start a new one.' : 'We could not verify the saved receipt. Your original request remains here. Try checking again or call Optimal.');
    } catch { if (own === operation) uncertain('We could not reach the receipt check. Your original request remains here. Reconnect and check again.'); }
  }
  recover?.addEventListener('click',reconcile);
  retry?.addEventListener('click',() => { if (receipts && state === 'uncertain') sendOriginal(); });
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (locked()) return;
    if (stage !== 2) { advance(); return; }
    if (!validate()) return;
    if (!online()) { setState('unable'); setMessage('You appear to be offline. Reconnect and review your request before sending. Nothing has been uploaded or sent.',true); return; }
    const payload = formPayload(), file = photo?.files[0];
    try { if (receipts) Object.assign(payload,identity()); }
    catch { setState('unable'); setMessage('Secure request recovery is unavailable in this browser. Please call 440-596-0091. Nothing has been sent.',true); return; }
    const own = ++operation;
    if (file) {
      if (file === uploadedFile && savedPhotoToken) payload.photoToken = savedPhotoToken;
      else {
        setState('uploading'); setMessage('Preparing and uploading your selected photo. The assessment request has not been saved yet.');
        try {
          const type = photoType(file);
          const prepared = await fetch(api + '/photo-upload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:file.name,type,size:file.size,_honey:payload._honey}),credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:timeoutSignal(30000)});
          const upload = await json(prepared);
          if (!prepared.ok || typeof upload?.uploadUrl !== 'string' || typeof upload?.photoToken !== 'string') throw new Error('photo');
          const target = new URL(upload.uploadUrl); if (target.protocol !== 'https:' || target.username || target.password) throw new Error('photo');
          const uploaded = await fetch(target.href,{method:'PUT',headers:{'Content-Type':type,'x-upsert':'false'},body:file,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:timeoutSignal(45000)});
          if (!uploaded.ok) throw new Error('photo');
          if (own !== operation) return;
          payload.photoToken = upload.photoToken; uploadedFile = file; savedPhotoToken = upload.photoToken;
          track('photo_upload_success');
        } catch {
          if (own !== operation) return;
          track('photo_upload_failure');
          setState('unable');
          if (omitPhoto) omitPhoto.hidden = false;
          setMessage('We could not finish the photo upload. No assessment request was sent. Retry, replace the photo or remove it and send without one. Your entries are still here.',true); return;
        }
      }
    }
    // Immutable snapshot. Uncertain retries never reconstruct it from edited inputs.
    attempt = {payload:Object.freeze({...payload}),body:JSON.stringify(payload)};
    state = 'review'; await sendOriginal();
  });
  form.addEventListener('invalid',event => { const disclosure = event.target.closest('details'); if (disclosure) disclosure.open = true; },true);
  window.addEventListener('pageshow',() => { form.action = api; updateServices(); updateOnline(); if (state === 'saved') setMessage('This request was already saved. Use the next steps or call Optimal if you need to change it.'); else if (state === 'uncertain') uncertain(); else if (!busy()) setState(state); });
  window.addEventListener('pagehide',event => { if (!event.persisted) revokePreview(); });
  form.noValidate = true;
  if (progress) progress.hidden = false;
  setState('editing'); if (steps.length) showStage(0,false);
})();
