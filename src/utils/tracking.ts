/**
 * Analytics and Event Telemetry Stubs
 * Connect your real Google Analytics 4 (gtag) or Meta Pixel (fbq) functions here.
 */

export interface SearchEventParams {
  region: string;
  destinations: string[];
  departure: string;
  travelDate?: string;
  isFlexible: boolean;
  adults: number;
  children: number;
  rooms: number;
  duration: string;
}

export function trackSearchSubmit(params: SearchEventParams): void {
  // GA4 stub:
  // if (typeof window !== 'undefined' && (window as any).gtag) {
  //   (window as any).gtag('event', 'search_packages', params);
  // }
  console.debug('[Telemetry] search_submit', params);
}

export function trackPackageCardClick(packageSlug: string, packageName: string): void {
  // GA4 stub:
  // if (typeof window !== 'undefined' && (window as any).gtag) {
  //   (window as any).gtag('event', 'select_item', { item_id: packageSlug, item_name: packageName });
  // }
  console.debug('[Telemetry] package_card_click', { packageSlug, packageName });
}

export function trackWhatsAppClick(sourceLocation: string): void {
  // GA4 / Meta stub:
  console.debug('[Telemetry] whatsapp_click', { sourceLocation });
}

export function trackPlanTripClick(sourceLocation: string): void {
  console.debug('[Telemetry] plan_trip_click', { sourceLocation });
}
