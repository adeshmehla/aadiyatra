/**
 * Rawaana Site Configuration
 * Brand name, contact details, social links, and legal disclaimers.
 * Centralized here so any changes propagate across the entire application.
 */

export const SITE_CONFIG = {
  // Brand identity
  brandName: 'Rawaana',
  siteUrl: 'https://rawaana.in',
  tagline: 'Beautifully planned holidays. Trusted local stays. Journeys made simple.',
  description: 'Private-cab and stay tour packages across Himachal Pradesh and Uttarakhand from Delhi, Chandigarh, and Haridwar.',

  // Direct contact information
  whatsappNumber: '918929960060',
  displayPhone: '+91 8929960060',
  supportEmail: 'contact@rawaana.in',
  operatingHours: '8:00 AM – 9:00 PM (All 7 Days)',
  cityRegion: 'New Delhi, India',

  // Social handles
  socialLinks: {
    instagram: 'https://instagram.com/rawaana.in',
    facebook: 'https://facebook.com/rawaana.in',
    youtube: 'https://youtube.com/@rawaana',
  },

  // Departure Hubs supported
  departureHubs: [
    { id: 'delhi', label: 'Delhi' },
    { id: 'chandigarh', label: 'Chandigarh' },
    // { id: 'haridwar', label: 'Haridwar' },
    { id: 'other', label: 'Other' },
  ],

  // Footer & Disclaimer notices
  pricingDisclaimer: 'Prices shown are illustrative until confirmed by our team.',
  companyLegalName: 'Rawaana Travel',
} as const;

/**
 * Builds pre-filled WhatsApp link with compliant wa.me format
 */
export function getWhatsAppLink(prefilledText: string = 'Hi Rawaana, I would like to plan a Himalayan tour.'): string {
  return `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(prefilledText)}`;
}
