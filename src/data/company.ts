export const COMPANY = {
  name: 'SVIR FABRICATION',
  shortName: 'SVIR Fabrication',
  founder: 'Iniyan',
  founderRole: 'Founder, SVIR Fabrication',
  email: 'svirfabrications@gmail.com',
  phoneDisplay: '+91 8610059671',
  phoneHref: 'tel:+918610059671',
  whatsappDigits: '918610059671',
  whatsappDefaultMessage:
    'Hello SVIR Fabrication, I am interested in your fabrication and construction services. I would like to discuss my project and request a quote.',
  instagramHandle: '@svir_fabrication',
  instagramUrl: 'https://www.instagram.com/svir_fabrication/',
  instagramDmUrl: 'https://ig.me/m/svir_fabrication',
  location: 'Chennai, Tamil Nadu',
  heroHeading: 'Building Strength. Creating Excellence.',
  heroSubtitle: 'Fabrication & Construction Solutions You Can Trust.',
  homeIntro:
    'Based in Chennai, SVIR Fabrication builds durable sheds, roofing, residential and commercial steelwork, and custom structures. Browse our completed projects below and message us on Instagram or WhatsApp to discuss your requirement.',
  aboutText:
    'SVIR Fabrication provides fabrication and construction solutions for residential, commercial and customised structural projects. We focus on quality workmanship, practical solutions and customer satisfaction.',
  copyright: '© 2026 SVIR Fabrication. All Rights Reserved.',
} as const;

export const LOGO_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.52.48_AM_488bc4d3.jpeg';

export const HERO_IMAGE =
  '/src/assets/images/hero_steel_fabrication_1797571882018.jpg';

export const VELLORE_LANDMARK_BG =
  '/src/assets/images/vellore_landmark_bg_1797573564031.jpg';

export const SERVICE_OPTIONS = [
  'Office / Commercial Shed',
  'Residential Shed Work',
  'Car Parking Shed',
  'Shop / Cafe Shed',
  'Roofing & Sheet Work',
  'Steel Platform / Corridor',
  'Custom Steel Fabrication',
  'Glass Arch / Skylight Structure',
  'Other Fabrication Work',
] as const;

export const ADMIN_EMAILS = [
  'swetha0932005@gmail.com',
  'svirfabrications@gmail.com',
] as const;

export function getInstagramDmUrl(): string {
  return COMPANY.instagramDmUrl;
}

export function getWhatsAppUrl(customMessage?: string): string {
  const message = customMessage?.trim() || COMPANY.whatsappDefaultMessage;
  return `https://wa.me/${COMPANY.whatsappDigits}?text=${encodeURIComponent(message)}`;
}

export function getMailtoUrl(): string {
  return `mailto:${COMPANY.email}`;
}
