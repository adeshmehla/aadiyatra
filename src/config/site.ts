/**
 * AadiYatra Site Configuration
 * Brand name, contact details, social links, and legal disclaimers.
 * Centralized here so any changes propagate across the entire application.
 */

export const SITE_CONFIG = {
  // Brand identity
  brandName: 'AadiYatra',
  tagline: 'Beautifully planned holidays. Trusted local stays. Journeys made simple.',
  description: 'Private-cab and stay tour packages across Himachal Pradesh and Uttarakhand from Delhi, Chandigarh, and Haridwar.',

  // Direct contact information
  // WhatsApp number format: Country code without '+' or leading zeros (e.g. 91 for India)
  whatsappNumber: '918295865880', /* REPLACE BEFORE LAUNCH with verified business WhatsApp */
  displayPhone: '+91 8295865880',
  supportEmail: 'contact@aadiyatra.in',
  operatingHours: '8:00 AM – 9:00 PM (All 7 Days)',

  // Social handles
  socialLinks: {
    instagram: 'https://instagram.com/aadiyatra',
    facebook: 'https://facebook.com/aadiyatra',
    youtube: 'https://youtube.com/@aadiyatra',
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
  companyLegalName: 'AadiYatra Travels Private Limited', /* REPLACE BEFORE LAUNCH with legal GST entity */
} as const;

/**
 * Builds pre-filled WhatsApp link with compliant wa.me format
 */
export function getWhatsAppLink(prefilledText: string = 'Hi AadiYatra, I would like to plan a Himalayan tour.'): string {
  return `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(prefilledText)}`;
}
