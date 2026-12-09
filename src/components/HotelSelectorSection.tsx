import React, { useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { PublicHotel, ServerHotelPriceResult } from '../lib/hotels';
import { HotelItem } from '../data/hotels';
import { HotelCard } from './HotelCard';
import { HotelDetailModal } from './HotelDetailModal';

interface HotelSelectorSectionProps {
  destinations: string[];
  hotelsByDest: Record<string, { hotels: PublicHotel[]; usesDatabase: boolean; loading?: boolean }>;
  selectedHotels: Record<string, { hotelId: string; roomId: string }>;
  unapprovedWarnings: Record<string, string>; // destId -> removed/unapproved slug warning
  serverPricesByDest: Record<string, ServerHotelPriceResult | null>;
  onSelectHotel: (destId: string, hotelId: string, roomId: string) => void;
  comfortPreference: 'comfort' | 'premium' | 'luxury' | 'recommend';
  onChangeComfortPreference: (comfort: 'comfort' | 'premium' | 'luxury' | 'recommend') => void;
  sameComfortAcrossAll: boolean;
  onToggleSameComfort: (enabled: boolean) => void;
  currentMealPlanName: string;
}

export const HotelSelectorSection: React.FC<HotelSelectorSectionProps> = ({
  destinations,
  hotelsByDest,
  selectedHotels,
  unapprovedWarnings,
  serverPricesByDest,
  onSelectHotel,
  comfortPreference,
  onChangeComfortPreference,
  sameComfortAcrossAll,
  onToggleSameComfort,
  currentMealPlanName,
}) => {
  const [modalDemoHotel, setModalDemoHotel] = useState<{ hotel: HotelItem; destId: string } | null>(
    null
  );

  const getNightsForDest = (destId: string, _index: number, total: number) => {
    if (total === 1) return 'Full Stay';
    if (destId === 'shimla') return '2 nights';
    if (destId === 'manali') return '3–4 nights';
    if (destId === 'kasol') return '2 nights';
    if (destId === 'spiti') return '4 nights';
    if (destId === 'dharamshala') return '3 nights';
    return `${Math.max(2, Math.floor(6 / total))} nights`;
  };

  const toDemoHotelItem = (h: PublicHotel): HotelItem => ({
    id: h.id,
    name: h.name,
    categoryTierLabel: h.demoMeta?.categoryTierLabel || h.name,
    partnerPoolSummary: h.demoMeta?.partnerPoolSummary || '',
    destinationId: h.destination,
    location: h.area || '',
    comfort: h.demoMeta?.comfort || 'comfort',
    starVerified: false,
    status: 'available',
    priceDiffPerPerson: h.demoMeta?.priceDiffPerPerson || 0,
    images: h.images.map(i => i.url || '/images/hero-image.jpg'),
    amenities: h.amenities,
    checkIn: '12:00 PM',
    checkOut: '11:00 AM',
    description: h.notes[0] || '',
    rooms: h.demoMeta?.rooms || [],
  });

  return (
    <section id="hotel-selection" className="space-y-8 scroll-mt-24">
      <div className="space-y-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-text tracking-tight">
            Choose Your Stays
          </h2>
          <p className="mt-1 text-base text-text-2">
            Destinations with admin-approved partner hotels let you pick your exact hotel below. Other destinations use representative demo stay categories until hotels are approved.
          </p>
        </div>

        <div className="p-4 rounded-card bg-accent/5 border border-accent/25 flex items-start gap-3 text-xs sm:text-sm text-text">
          <ShieldCheck className="w-5 h-5 text-accent shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="font-bold text-text block">
              Approved Partner Hotels vs. Demo Categories
            </strong>
            <p className="text-text-2 leading-relaxed">
              Only admin-approved hotels from our database can be selected where available (such as <strong>Manali</strong>), and stay pricing is computed securely on our server—never showing supplier rates publicly. Destinations without approved DB hotels yet (such as Shimla) show sample demo categories.
            </p>
          </div>
        </div>
      </div>

      {/* Category Preference for Demo Destinations */}
      <div className="p-4 sm:p-5 rounded-card border border-line-soft bg-surface space-y-4">
        <div>
          <span className="block text-xs font-bold text-text-2 uppercase tracking-wider mb-2">
            Category Tier (Applies to Demo Destinations)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'comfort', label: 'Comfort (2–3★)', subtitle: 'Clean & Scenic' },
              { id: 'premium', label: 'Premium (3–4★)', subtitle: 'Boutique & Valley Views' },
              { id: 'luxury', label: 'Luxury (4–5★)', subtitle: 'Mountain Resorts' },
              { id: 'recommend', label: 'Recommended', subtitle: 'Best Value Picks' },
            ].map(tier => {
              const isSelected = comfortPreference === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onChangeComfortPreference(tier.id as any)}
                  className={`p-3 rounded-btn text-left transition-all border cursor-pointer min-h-[44px] ${
                    isSelected
                      ? 'bg-accent text-white border-accent shadow-sm'
                      : 'bg-white border-line-soft text-text hover:border-text-3'
                  }`}
                >
                  <span className="block text-sm font-bold">{tier.label}</span>
                  <span className={`block text-xs mt-0.5 ${isSelected ? 'text-white/80' : 'text-text-2'}`}>
                    {tier.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-line-soft flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-text">
              Use the same tier across demo destinations
            </p>
            <p className="text-xs text-text-2">
              Turn off to mix tiers on non-DB destinations. Approved DB hotels (like Manali) are always picked individually below.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
            <input
              type="checkbox"
              checked={sameComfortAcrossAll}
              onChange={e => onToggleSameComfort(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-line peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent" />
          </label>
        </div>
      </div>

      {/* Destination Blocks */}
      <div className="space-y-10">
        {destinations.map((destId, idx) => {
          const destTitle = destId.charAt(0).toUpperCase() + destId.slice(1);
          const nightsText = getNightsForDest(destId, idx, destinations.length);
          const entry = hotelsByDest[destId] || { hotels: [], usesDatabase: false, loading: true };
          const currentSelection = selectedHotels[destId];
          const warningMsg = unapprovedWarnings[destId];
          const serverPrice = serverPricesByDest[destId];

          return (
            <div key={destId} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line-soft">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="w-7 h-7 rounded-full bg-accent/10 text-accent font-extrabold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold text-text uppercase tracking-wide">
                    {destTitle}
                  </h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-pill bg-surface border border-line-soft text-text-2">
                    {nightsText}
                  </span>
                  {entry.usesDatabase ? (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-pill bg-accent text-white">
                      Choose Approved Hotel ({entry.hotels.length})
                    </span>
                  ) : (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-pill bg-notice-bg border border-notice-line text-[#5B4710]">
                      Demo Category Only
                    </span>
                  )}
                </div>

                {serverPrice && entry.usesDatabase && (
                  <span className="text-xs font-semibold text-accent">
                    {serverPrice.status === 'priced' && serverPrice.customerStayPrice !== null
                      ? `Server stay total: ₹${serverPrice.customerStayPrice.toLocaleString('en-IN')}`
                      : serverPrice.status === 'needs_manual_quote'
                      ? 'Needs manual quote'
                      : 'Quote on request'}
                  </span>
                )}
              </div>

              {warningMsg && (
                <div className="p-3.5 rounded-card bg-notice-bg border border-notice-line flex items-start gap-2.5 text-sm text-[#5B4710]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-danger" />
                  <span>{warningMsg}</span>
                </div>
              )}

              {entry.loading ? (
                <div className="p-6 rounded-card border border-line-soft bg-white text-sm text-text-2">
                  Loading stays for {destTitle}...
                </div>
              ) : entry.hotels.length === 0 ? (
                <div className="p-6 rounded-card border border-line bg-white text-sm text-text-2">
                  No approved hotels are currently listed for {destTitle}. Contact our team on WhatsApp for a live manual quote.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {entry.hotels.map(hotel => {
                    const isSelected = currentSelection?.hotelId === hotel.id || currentSelection?.hotelId === hotel.slug;
                    const activeRoomId = isSelected
                      ? currentSelection.roomId
                      : hotel.demoMeta?.rooms[0]?.id || 'standard';

                    let priceStatusText = '';
                    if (!hotel.isDemo && isSelected && serverPrice) {
                      priceStatusText =
                        serverPrice.status === 'priced' && serverPrice.customerStayPrice !== null
                          ? `Stay share: ₹${serverPrice.customerStayPrice.toLocaleString('en-IN')}`
                          : serverPrice.status === 'needs_manual_quote'
                          ? 'Needs manual quote'
                          : 'Quote on request';
                    }

                    return (
                      <HotelCard
                        key={hotel.id}
                        hotel={hotel}
                        isSelected={isSelected}
                        selectedRoomId={activeRoomId}
                        pricingStatusText={priceStatusText}
                        onSelect={() =>
                          onSelectHotel(
                            destId,
                            hotel.isDemo ? hotel.id : hotel.slug,
                            hotel.demoMeta?.rooms[0]?.id || 'standard'
                          )
                        }
                        onViewDemoDetails={
                          hotel.isDemo
                            ? () => setModalDemoHotel({ hotel: toDemoHotelItem(hotel), destId })
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modalDemoHotel && (
        <HotelDetailModal
          isOpen={true}
          onClose={() => setModalDemoHotel(null)}
          hotel={modalDemoHotel.hotel}
          selectedRoomId={
            selectedHotels[modalDemoHotel.destId]?.hotelId === modalDemoHotel.hotel.id
              ? selectedHotels[modalDemoHotel.destId].roomId
              : modalDemoHotel.hotel.rooms[0].id
          }
          onSelectRoom={newRoomId => {
            onSelectHotel(modalDemoHotel.destId, modalDemoHotel.hotel.id, newRoomId);
          }}
          currentMealPlanName={currentMealPlanName}
        />
      )}
    </section>
  );
};
