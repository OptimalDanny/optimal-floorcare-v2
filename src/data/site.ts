import servicesRaw from './seo-services.json';
import areasRaw from './service-areas.json';
import learningRaw from './learning.json';
import projectsRaw from './projects.json';

export const SITE = {
  origin: 'https://optimalfloorcare.com',
  brand: 'Optimal Hard Surface Restoration',
  shortBrand: 'Optimal',
  legalName: 'Optimal Enterprises LLC',
  phoneDisplay: '440-596-0091',
  phoneHref: 'tel:+14405960091',
  telephoneSchema: '+1-440-596-0091',
  email: 'danny@optimalfloorcare.com',
  emailHref: 'mailto:danny@optimalfloorcare.com',
  logo: 'https://optimalfloorcare.com/assets/brand/optimal-logo-surfaces.png',
  logoWebp: '/assets/brand/optimal-logo-surfaces-640.webp',
  defaultOgImage: 'https://optimalfloorcare.com/assets/projects/lvp-cleaning-beachwood-1200.webp',
  region: 'Greater Cleveland & Northeast Ohio',
  consultationRadiusNote:
    'In-home consultations are free within a 20-minute drive of Broadview Heights, Ohio. Beyond that, the consultation fee is $50, confirmed before scheduling.',
};

export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
  title: string;
  description: string;
  summary: string;
  terms: string[];
  problems: string;
  scope: string;
  steps: string[];
  questions: [string, string][];
  photo: string;
  photoAlt: string;
  project?: string;
  projectLabel?: string;
  topics?: string[];
}

export interface ServiceAreaItem {
  name: string;
  focus: string;
  intro: string;
  planning: string;
  questions: [string, string][];
  related: string[];
  photo?: string;
  photo_alt?: string;
  photo_caption?: string;
  project?: string;
  project_anchor?: string;
}

export interface LearningGuide {
  slug: string;
  title: string;
  description: string;
  category: string;
  service: string;
  answer: string;
  sections: { heading: string; text: string }[];
  checklist?: string[];
  comparison?: { headers?: string[]; rows?: string[][]; left?: string; right?: string; items?: any[] } | any;
  related?: string[];
  project?: string;
  sources?: { label: string; url: string }[] | string[];
  updated?: string;
}

export interface ProjectItem {
  anchor: string;
  slug: string;
  city: string;
  surface: string;
  service: string;
  area: string | null;
  title: string;
  summary: string;
  photo: string;
  preview: string;
}

export const services = servicesRaw as ServiceItem[];
export const serviceAreas = areasRaw as ServiceAreaItem[];
export const learningGuides = learningRaw as LearningGuide[];
export const projects = projectsRaw as ProjectItem[];

export function areaSlug(name: string): string {
  return `${name.toLowerCase().replace(/\s+/g, '-')}-ohio`;
}

export function getServiceById(id: string): ServiceItem | undefined {
  return services.find((s) => s.id === id);
}

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return services.find((s) => s.slug === slug);
}

export function getProjectBySlug(slug: string): ProjectItem | undefined {
  return projects.find((p) => p.slug === slug);
}

export const SERVICE_MEDIA: Record<
  string,
  {
    hero: string;
    card: string;
    audience: 'residential' | 'commercial' | 'both';
    estimateParam: string;
    photoTip: string;
    honestLimit: string;
    shortLabel: string;
  }
> = {
  'service-hardwood': {
    hero: '/assets/responsive/screen-recoat-akron-1440.webp',
    card: '/assets/responsive/hardwood-recoating-918.webp',
    audience: 'residential',
    estimateParam: '/estimate/?service=hardwood-floor-refinishing&material=hardwood',
    photoTip: 'Show a worn traffic lane and a less-used board in natural daylight, plus any cleaners or polishes used.',
    honestLimit: 'Recoating renews a compatible finish; it cannot sand away deep scratches or change stain color.',
    shortLabel: 'Hardwood',
  },
  'service-wax': {
    hero: '/assets/responsive/hardwood-wax-removal-391.webp',
    card: '/assets/responsive/hardwood-wax-removal-391.webp',
    audience: 'residential',
    estimateParam: '/estimate/?service=floor-wax-polish-removal&material=hardwood',
    photoTip: 'Photograph cloudy glare near a window and note the exact shine or polish bottle used previously.',
    honestLimit: 'Removal depends on the finish underneath; once buildup is removed, existing finish wear may become visible.',
    shortLabel: 'Wax & Polish Removal',
  },
  'service-stone': {
    hero: '/assets/responsive/natural-stone-protection-bath-1440.webp',
    card: '/assets/responsive/marble-table-broadview-heights-1440.webp',
    audience: 'both',
    estimateParam: '/estimate/?service=natural-stone-marble-restoration&material=stone',
    photoTip: 'Capture window light grazing across dull or etched areas, plus a wider shot showing neighboring stone.',
    honestLimit: 'Sealing reduces absorption but does not stop acid etching on marble or limestone; honing & protection depend on stone type.',
    shortLabel: 'Natural Stone & Marble',
  },
  'service-vinyl': {
    hero: '/assets/responsive/lvp-cleaning-beachwood-1440.webp',
    card: '/assets/responsive/lvp-cleaning-beachwood-1440.webp',
    audience: 'both',
    estimateParam: '/estimate/?service=lvp-lvt-laminate-cleaning-protection&material=lvp',
    photoTip: 'Show a main traffic lane and let us know which floor cleaners or polish products have been used.',
    honestLimit: 'Coating compatibility depends on the plank and factory wear layer; physically gouged wear layers cannot be cleaned away.',
    shortLabel: 'LVP & Laminate',
  },
  'service-tile': {
    hero: '/assets/responsive/tile-cleaning-process-1000.webp',
    card: '/assets/responsive/grout-color-sealing-1440.webp',
    audience: 'both',
    estimateParam: '/estimate/?service=tile-grout-cleaning-color-sealing&material=tile',
    photoTip: 'Take one close-up of the grout joints and one wider room shot showing traffic lanes vs. edges.',
    honestLimit: 'Deep cleaning refreshes sound grout; cracked joints, loose tile, and active shower leaks require separate repair.',
    shortLabel: 'Tile & Grout',
  },
  'service-vct': {
    hero: '/assets/responsive/vct-floor-care-process-1200.webp',
    card: '/assets/responsive/vct-floor-care-process-1200.webp',
    audience: 'commercial',
    estimateParam: '/estimate/?property=commercial&service=commercial-vct-floor-scrubbing-recoating',
    photoTip: 'Photograph main corridors, edges/corners for finish buildup, and note your building access hours.',
    honestLimit: 'Scrub-and-recoat works when existing finish is sound; yellowed, flaking, or contaminated coats require full stripping.',
    shortLabel: 'Commercial VCT',
  },
  'service-commercial': {
    hero: '/assets/responsive/commercial-carpet-representative-1200.webp',
    card: '/assets/responsive/commercial-carpet-representative-1200.webp',
    audience: 'commercial',
    estimateParam: '/estimate/?property=commercial&service=commercial-carpet-cleaning',
    photoTip: 'Show entry walk-off zones, desk chair pivot lanes, and any recurring coffee or salt spots.',
    honestLimit: 'Method (low-moisture vs. extraction) depends on carpet construction, soiling, and required dry time before opening.',
    shortLabel: 'Commercial Carpet',
  },
};

export const PROJECT_MEDIA: Record<
  string,
  {
    hero: string;
    beforePhoto?: string;
    afterPhoto?: string;
    honestNote: string;
    photoTip: string;
    audience: 'Commercial' | 'Residential';
  }
> = {
  'hardwood-screen-recoat-akron-ohio': {
    hero: '/assets/responsive/screen-recoat-akron-1440.webp',
    beforePhoto: '/assets/responsive/screen-recoat-akron-preview-1000.webp',
    afterPhoto: '/assets/responsive/screen-recoat-akron-1440.webp',
    honestNote: 'Two views of the Akron floor. The angle and daylight differ between photographs.',
    photoTip: 'Show a worn spot and a less-used board in daylight.',
    audience: 'Residential',
  },
  'lvp-cleaning-beachwood-ohio': {
    hero: '/assets/responsive/lvp-cleaning-beachwood-1440.webp',
    honestNote: 'Finished work in a Beachwood commercial lobby. One published view.',
    photoTip: 'Show a traffic lane and tell us which cleaners or polishes have been used.',
    audience: 'Commercial',
  },
  'marble-table-restoration-broadview-heights-ohio': {
    hero: '/assets/responsive/marble-table-broadview-heights-1440.webp',
    honestNote: 'Before at left, after at right in the published comparison photograph. Original viewpoints and lighting differ.',
    photoTip: 'Show window light falling across the dull or etched area.',
    audience: 'Residential',
  },
  'natural-stone-protection-bath-ohio': {
    hero: '/assets/responsive/natural-stone-protection-bath-1440.webp',
    honestNote: 'Work in progress in Bath, Ohio. Drying equipment is visible through the doorway.',
    photoTip: 'Include the affected area and neighboring stone in the same view.',
    audience: 'Residential',
  },
};

export const AREA_GROUPS = [
  {
    label: 'East Side & Chagrin Valley',
    cities: ['Beachwood', 'Pepper Pike', 'Moreland Hills', 'Chagrin Falls', 'Hunting Valley', 'Gates Mills', 'Solon'],
  },
  {
    label: 'South, Cuyahoga Valley & Summit',
    cities: ['Broadview Heights', 'Brecksville', 'Richfield', 'Bath', 'Hudson', 'Hinckley', 'Medina', 'Uniontown'],
  },
  {
    label: 'West Side & Lorain Corridor',
    cities: ['Westlake', 'Avon', 'North Ridgeville'],
  },
];

export function buildOrganizationNode() {
  return {
    '@type': 'Organization',
    '@id': `${SITE.origin}/#organization`,
    name: SITE.brand,
    legalName: SITE.legalName,
    logo: SITE.logo,
    url: `${SITE.origin}/`,
    telephone: SITE.telephoneSchema,
    email: SITE.email,
    areaServed: serviceAreas.map((a) => ({
      '@type': 'Place',
      name: `${a.name}, Ohio`,
    })),
    description:
      'Optimal Hard Surface Restoration provides commercial floor cleaning, VCT refinishing, carpet maintenance, and residential hardwood, stone, marble, tile, grout, and LVP restoration across Greater Cleveland and Northeast Ohio.',
  };
}

export function buildWebsiteNode() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE.origin}/#website`,
    url: `${SITE.origin}/`,
    name: SITE.brand,
    publisher: { '@id': `${SITE.origin}/#organization` },
  };
}

export function buildBreadcrumbNode(url: string, crumbs: { name: string; item: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: crumbs.map((c, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: c.name,
      item: c.item,
    })),
  };
}

export function buildFaqNode(url: string, questions: [string, string][]) {
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: questions.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: a,
      },
    })),
  };
}
