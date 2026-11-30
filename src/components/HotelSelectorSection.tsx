import React, { useState } from 'react';
import { HotelItem, RoomOption, getHotelsForDestination } from '../data/hotels';
import { HotelCard } from './HotelCard';
import { HotelDetailModal } from './HotelDetailModal';

interface HotelSelectorSectionProps {
  destinations: string[]; // destination IDs in itinerary order
  selectedHotels: Record<string, { hotelId: string; roomId: string }>;
  onSelectHotel: (destId: string, hotelId: string, roomId: string) => void;
  comfortPreference: 'comfort' | 'premium' | 'luxury' | 'recommend';
  onChangeComfortPreference: (comfort: 'comfort' | 'premium' | 'luxury' | 'recommend') => void;
  sameComfortAcrossAll: boolean;
  onToggleSameComfort: (enabled: boolean) => void;
  currentMealPlanName: string;
}

export const HotelSelectorSection: React.FC<HotelSelectorSectionProps> = ({
  destinations,
  selectedHotels,
  onSelectHotel,
  comfortPreference,
  onChangeComfortPreference,
  sameComfortAcrossAll,
  onToggleSameComfort,
  currentMealPlanName,
}) => {
  const [modalHotel, setModalHotel] = useState<{ hotel: HotelItem; destId: string } | null>(null);

  // Group nights by destination roughly (e.g., 2 nights Shimla, 4 nights Manali)
  const getNightsForDest = (destId: string, _index: number, total: number) => {
    if (total === 1) return 'Full Stay';
    if (destId === 'shimla') return '2 nights';
    if (destId === 'manali') return '3–4 nights';
    if (destId === 'kasol') return '2 nights';
    if (destId === 'spiti') return '4 nights';
    if (destId === 'dharamshala') return '3 nights';
    return `${Math.max(2, Math.floor(6 / total))} nights`;
  };

  return (
    <section id="hotel-selection" className="space-y-8 scroll-mt-24">
      {/* Section Head */}
      <div>
        <h2 className="text-2xl sm:text-3xl font-semibold text-text tracking-tight">
          Choose your stays
        </h2>
        <p className="mt-1 text-base text-text-2">
          Verified partner stays with 24hr hot water, clean linen, and mountain views.
        </p>
      </div>

      {/* Top Controls: Segmented Tier Control & Uniform Comfort Toggle */}
      <div className="p-4 sm:p-5 rounded-card border border-line-soft bg-surface space-y-4">
        <div>
          <span className="block text-xs font-bold text-text-2 uppercase tracking-wider mb-2">
            Comfort Preference
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'comfort', label: 'Comfort', subtitle: 'Clean & Scenic' },
              { id: 'premium', label: 'Premium', subtitle: 'Elevated Views' },
              { id: 'luxury', label: 'Luxury', subtitle: '5-Star Spa Resorts' },
              { id: 'recommend', label: 'Recommended', subtitle: 'Top Verified Picks' },
            ].map(tier => {
              const isSelected = comfortPreference === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onChangeComfortPreference(tier.id as any)}
                  className={`p-3 rounded-btn text-left transition-all border cursor-pointer ${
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

        {/* Toggle: Use same comfort level everywhere */}
        <div className="pt-3 border-t border-line-soft flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-text">
              Use the same comfort tier across all destinations
            </p>
            <p className="text-xs text-text-2">
              Turn off if you want to mix comfort tiers (e.g. baseline in Shimla + luxury in Manali).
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
          const availableHotels = getHotelsForDestination(destId);
          const currentSelection = selectedHotels[destId];

          return (
            <div key={destId} className="space-y-4">
              {/* Destination Header Banner */}
              <div className="flex items-center justify-between pb-2 border-b border-line-soft">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-accent/10 text-accent font-extrabold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold text-text uppercase tracking-wide">
                    {destTitle}
                  </h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-pill bg-surface border border-line-soft text-text-2">
                    {nightsText}
                  </span>
                </div>

                <span className="text-xs text-text-2 hidden sm:inline">
                  {availableHotels.length} verified stays available
                </span>
              </div>

              {/* Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableHotels.map(hotel => {
                  const isSelected = currentSelection?.hotelId === hotel.id;
                  const activeRoomId = isSelected ? currentSelection.roomId : hotel.rooms[0].id;
                  const selectedRoom: RoomOption =
                    hotel.rooms.find(r => r.id === activeRoomId) || hotel.rooms[0];

                  const priceDiffText =
                    hotel.priceDiffPerPerson > 0
                      ? `+₹${hotel.priceDiffPerPerson.toLocaleString('en-IN')} / person`
                      : 'Included';

                  return (
                    <HotelCard
                      key={hotel.id}
                      hotel={hotel}
                      isSelected={isSelected}
                      selectedRoom={selectedRoom}
                      onSelect={() => onSelectHotel(destId, hotel.id, selectedRoom.id)}
                      onViewDetails={() => setModalHotel({ hotel, destId })}
                      priceDiffText={priceDiffText}
                      isBaseline={hotel.priceDiffPerPerson === 0 && selectedRoom.priceDiffPerPerson === 0}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Room & Hotel Details Side Drawer */}
      {modalHotel && (
        <HotelDetailModal
          isOpen={true}
          onClose={() => setModalHotel(null)}
          hotel={modalHotel.hotel}
          selectedRoomId={
            selectedHotels[modalHotel.destId]?.hotelId === modalHotel.hotel.id
              ? selectedHotels[modalHotel.destId].roomId
              : modalHotel.hotel.rooms[0].id
          }
          onSelectRoom={newRoomId => {
            onSelectHotel(modalHotel.destId, modalHotel.hotel.id, newRoomId);
          }}
          currentMealPlanName={currentMealPlanName}
        />
      )}
    </section>
  );
};
