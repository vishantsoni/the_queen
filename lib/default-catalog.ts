export const DEFAULT_SITE_SETTINGS: {
  id: string;
  studioName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  phone: string;
  email: string;
  address: string;
  hours: string;
  whatsappNumber: string;
  isGstEnabled: boolean;
  gstNumber?: string | null;
  gstPercent: number;
  announcementText: string | null;
} = {
  id: 'default',
  studioName: 'THE QUEEN — SIGNATURE STUDIO',
  tagline: 'Hair • Beauty • Bridal by Bhoomika Sharma',
  heroTitle: 'Refined Beauty, Crafted for Your Moment',
  heroSubtitle:
    'Bespoke bridal artistry, clinical skin rituals, and restorative hair therapy in the heart of Bandra West.',
  phone: '+91 98204 51290',
  email: 'concierge@thequeenstudio.in',
  address: '14th Road, Pali Hill, Bandra West, Mumbai, Maharashtra 400050',
  hours: 'Tue – Sun: 10:00 AM – 8:30 PM',
  whatsappNumber: '919820451290',
  isGstEnabled: false,
  gstNumber: null,
  gstPercent: 18,
  announcementText: 'Bridal Couture 2026 Bookings Open · Complimentary Consultation',
};

export const DEFAULT_CATEGORIES = [
  {
    id: 'cat-bridal',
    name: 'Bridal & Couture',
    slug: 'bridal',
    description:
      'Signature HD & Airbrush bridal artistry by Bhoomika Sharma and senior couture artists.',
  },
  {
    id: 'cat-hair',
    name: 'Hair Studio',
    slug: 'hair',
    description:
      'Restorative keratin rituals, dimensional balayage, and precision couture styling.',
  },
  {
    id: 'cat-skin',
    name: 'Clinical Skin & Facials',
    slug: 'skin',
    description:
      'Medical-grade HydraFacials, oxygen infusion, and luminous pre-bridal therapies.',
  },
  {
    id: 'cat-nails',
    name: 'Nails & Spa Rituals',
    slug: 'nails',
    description:
      'Gel-X extensions, fine-line nail couture, and aromatic botanical spa rituals.',
  },
];

export const DEFAULT_SERVICES = [
  {
    id: 'bridal-couture-makeup',
    name: 'Bridal Couture Makeup',
    description: 'Custom HD airbrush finish, luxury lash styling, draping & editorial hair.',
    durationMinutes: 180,
    priceInr: 24999,
    categoryName: 'Bridal & Couture',
    categorySlug: 'bridal',
  },
  {
    id: 'engagement-sangeet-glam',
    name: 'Engagement & Sangeet Glam',
    description: 'Luminous soft-glam artistry tailored for evening photography and festivities.',
    durationMinutes: 120,
    priceInr: 14500,
    categoryName: 'Bridal & Couture',
    categorySlug: 'bridal',
  },
  {
    id: 'bridal-trial-consultation',
    name: 'Bridal Trial & Look Consultation',
    description: 'One-on-one palette mapping, skin prep blueprint, and hair silhouette preview.',
    durationMinutes: 90,
    priceInr: 4500,
    categoryName: 'Bridal & Couture',
    categorySlug: 'bridal',
  },
  {
    id: 'keratin-silk-ritual',
    name: 'Keratin Silk Ritual',
    description: 'Frizz-taming amino infusion for weightless shine and mirror-smooth movement.',
    durationMinutes: 150,
    priceInr: 6800,
    categoryName: 'Hair Studio',
    categorySlug: 'hair',
  },
  {
    id: 'signature-couture-blowout',
    name: 'Signature Couture Blowout',
    description: 'Detox scalp cleanse, nourishing mask, and bouncy editorial round-brush finish.',
    durationMinutes: 60,
    priceInr: 2200,
    categoryName: 'Hair Studio',
    categorySlug: 'hair',
  },
  {
    id: 'balayage-gloss-color',
    name: 'Balayage & Gloss Color',
    description: 'Hand-painted sun-lit ribbons with bond-building Olaplex gloss.',
    durationMinutes: 180,
    priceInr: 9500,
    categoryName: 'Hair Studio',
    categorySlug: 'hair',
  },
  {
    id: '24k-gold-hydrafacial',
    name: '24K Gold HydraFacial',
    description: 'Deep vortex exfoliation, lymphatic drainage, and 24K peptide infusion.',
    durationMinutes: 75,
    priceInr: 5500,
    categoryName: 'Clinical Skin & Facials',
    categorySlug: 'skin',
  },
  {
    id: 'glass-skin-oxygen-therapy',
    name: 'Glass Skin Oxygen Therapy',
    description: 'Hyperbaric hyaluronic serum mist for instant red-carpet luminosity.',
    durationMinutes: 60,
    priceInr: 4200,
    categoryName: 'Clinical Skin & Facials',
    categorySlug: 'skin',
  },
  {
    id: 'aroma-bridal-body-polish',
    name: 'Aroma Bridal Body Polish',
    description: 'Saffron, rosehip & almond milk exfoliation with warm shea butter cocoon.',
    durationMinutes: 90,
    priceInr: 3800,
    categoryName: 'Clinical Skin & Facials',
    categorySlug: 'skin',
  },
  {
    id: 'royal-gel-extensions-art',
    name: 'Royal Gel Extensions & Art',
    description: 'Sculpted soft-gel tips with pearl chrome, cat-eye, or minimal gold foil.',
    durationMinutes: 90,
    priceInr: 2800,
    categoryName: 'Nails & Spa Rituals',
    categorySlug: 'nails',
  },
  {
    id: 'luxury-mani-pedi-spa',
    name: 'Luxury Mani-Pedi Spa',
    description: 'Rose-quartz soak, callus refinement, paraffin wrap & gel lacquer.',
    durationMinutes: 75,
    priceInr: 2400,
    categoryName: 'Nails & Spa Rituals',
    categorySlug: 'nails',
  },
  {
    id: 'botanical-scalp-spa',
    name: 'Botanical Scalp Spa',
    description: 'Micro-mist steam, rosemary-argan acupressure massage & follicle therapy.',
    durationMinutes: 60,
    priceInr: 2600,
    categoryName: 'Nails & Spa Rituals',
    categorySlug: 'nails',
  },
];

export const DEFAULT_PACKAGES = [
  {
    id: 'pre-bridal-glow-ritual',
    name: 'Pre-Bridal Glow Ritual',
    description:
      '2x 24K Gold HydraFacial, Keratin Silk Ritual, Aroma Body Polish & Luxury Mani-Pedi Spa.',
    regularPriceInr: 24000,
    packagePriceInr: 18500,
    validityDays: 90,
    totalSittings: 5,
    badgeText: 'Most Loved',
    channel: 'BOTH',
    affiliateCommissionType: 'PERCENTAGE',
    affiliateCommissionValue: 15,
    items: [
      { id: 'pkg-1-1', quantity: 2, service: { name: '24K Gold HydraFacial' } },
      { id: 'pkg-1-2', quantity: 1, service: { name: 'Keratin Silk Ritual' } },
      { id: 'pkg-1-3', quantity: 1, service: { name: 'Aroma Bridal Body Polish' } },
      { id: 'pkg-1-4', quantity: 1, service: { name: 'Luxury Mani-Pedi Spa' } },
    ],
  },
  {
    id: 'botanical-scalp-pass',
    name: 'Botanical Scalp Pass',
    description:
      'Four restorative Botanical Scalp Spa sessions with Signature Couture Blowouts.',
    regularPriceInr: 10400,
    packagePriceInr: 8500,
    validityDays: 60,
    totalSittings: 4,
    badgeText: 'Website Exclusive',
    channel: 'WEBSITE',
    affiliateCommissionType: 'PERCENTAGE',
    affiliateCommissionValue: 0,
    items: [
      { id: 'pkg-2-1', quantity: 4, service: { name: 'Botanical Scalp Spa' } },
    ],
  },
  {
    id: 'bridal-trousseau-radiance',
    name: 'Bridal Trousseau Radiance',
    description:
      'Complete 6-sitting bridal countdown covering skin, balayage, keratin & royal nails.',
    regularPriceInr: 42000,
    packagePriceInr: 34500,
    validityDays: 120,
    totalSittings: 6,
    badgeText: 'Signature Suite',
    channel: 'BOTH',
    affiliateCommissionType: 'FLAT',
    affiliateCommissionValue: 4000,
    items: [
      { id: 'pkg-3-1', quantity: 2, service: { name: '24K Gold HydraFacial' } },
      { id: 'pkg-3-2', quantity: 1, service: { name: 'Glass Skin Oxygen Therapy' } },
      { id: 'pkg-3-3', quantity: 1, service: { name: 'Balayage & Gloss Color' } },
      { id: 'pkg-3-4', quantity: 1, service: { name: 'Royal Gel Extensions & Art' } },
    ],
  },
];

export const DEFAULT_STYLISTS = [
  { id: 'stylist-meera', name: 'Meera Kapoor', specialty: 'Bridal Makeup & Editorial Hair' },
  { id: 'stylist-kavya', name: 'Kavya Nair', specialty: 'Clinical Skin & HydraFacial' },
  { id: 'stylist-aarav', name: 'Aarav Sharma', specialty: 'Keratin Rituals & Scalp Therapy' },
];

export const DEFAULT_REVIEWS = [
  {
    id: 'rev-1',
    authorName: 'Nandini Rao',
    serviceName: 'Keratin Silk Ritual',
    rating: 5,
    comment:
      'The Keratin Silk Ritual transformed my frizzy monsoon hair without losing natural volume. Truly calm space.',
    isVerifiedVisit: true,
    createdAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'rev-2',
    authorName: 'Ishita Malhotra',
    serviceName: 'Pre-Bridal Glow Ritual',
    rating: 5,
    comment:
      'Booked the Pre-Bridal Glow package—every sitting felt unhurried and my skin has never looked clearer.',
    isVerifiedVisit: true,
    createdAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 'rev-3',
    authorName: 'Diya Deshmukh',
    serviceName: 'Bridal Couture Makeup',
    rating: 5,
    comment:
      'Bhoomika and Meera gave me the exact luminous skin-like finish I dreamed of for my pheras.',
    isVerifiedVisit: true,
    createdAt: '2026-12-05T10:00:00.000Z',
  },
  {
    id: 'rev-4',
    authorName: 'Tara Singhania',
    serviceName: '24K Gold HydraFacial',
    rating: 5,
    comment:
      'Zero redness, pure glow, and the Bandra West suite feels like a quiet sanctuary.',
    isVerifiedVisit: true,
    createdAt: '2026-12-02T10:00:00.000Z',
  },
];

export const DEFAULT_JOBS = [
  {
    id: 'job-1',
    title: 'Senior Bridal Makeup Artist',
    department: 'Bridal Atelier',
    location: 'Bandra West, Mumbai',
    type: 'Full-Time',
    experience: '4+ Years Luxury Studio',
    description: 'Lead HD and airbrush bridal sittings alongside Bhoomika Sharma.',
  },
  {
    id: 'job-2',
    title: 'Master Hair Colorist & Keratin Specialist',
    department: 'Hair Studio',
    location: 'Bandra West, Mumbai',
    type: 'Full-Time',
    experience: '3+ Years',
    description: 'Specialize in dimensional balayage, glossing, and restorative keratin rituals.',
  },
  {
    id: 'job-3',
    title: 'Clinical Aesthetician',
    department: 'Skin & Facials',
    location: 'Bandra West, Mumbai',
    type: 'Full-Time',
    experience: '2+ Years',
    description: 'Deliver HydraFacial MD, oxygen infusions, and pre-bridal skin programs.',
  },
];
