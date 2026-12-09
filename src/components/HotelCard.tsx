import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Award, Info, ExternalLink } from 'lucide-react';
import { PublicHotel } from '../lib/hotels';
import { ImageCarousel } from './ImageCarousel';

interface HotelCardProps {
  hotel: PublicHotel;
  isSelected: boolean;
  selectedRoomId?: string;
  onSelect: () => void;
  onViewDemoDetails?: () => void;
  pricingStatusText?: string;
}

const AMENITY_LABELS: Record<string, string> = {
  lift: 'Lift',
  restaurant: 'Restaurant',
  room_service: 'Room Service',
  wifi: 'Wi-Fi',
  parking: 'Parking',
  hot_water: 'Hot Water',
  heater: 'Room Heater',
  mountain_view: 'Mountain View',
};

export const HotelCard: React.FC<HotelCardProps> = ({
  hotel,
  isSelected,
  selectedRoomId,
  onSelect,
  onViewDemoDetails,
  pricingStatusText,
}) => {
  // ── A. DB-BACKED APPROVED HOTEL CARD (e.g. Manali) ────────────────────────
  if (!hotel.isDemo) {
    const validPhotos = hotel.images.filter(i => Boolean(i.url)).map(i => i.url as string);

    return (
      <div
        className={`group relative flex flex-col rounded-card border transition-all p-4 ${
          isSelected
            ? 'border-accent bg-accent/5 ring-2 ring-accent shadow-sh-1'
            : 'border-line-soft bg-white hover:border-line hover:shadow-sh-1'
        }`}
      >
        {/* Photo Slot (Approved signed URLs OR honest "not uploaded yet" state) */}
        <div className="relative w-full aspect-[4/3] rounded-card overflow-hidden bg-surface border border-line-soft flex items-center justify-center">
          {validPhotos.length > 0 ? (
            <ImageCarousel imageSlotIds={validPhotos} aspectRatio="4/3" />
          ) : (
            <div className="p-4 text-center space-y-1">
              <span className="text-xs font-semibold text-text-2 block">Photos not provided yet</span>
              <span className="text-xs text-text-3 block">Coordinator shares live room photos on request</span>
            </div>
          )}

          {hotel.verified_by_team && (
            <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-pill bg-accent text-white text-xs font-semibold shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Visited by our team</span>
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col justify-between pt-3.5 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
              <span className="font-bold text-accent uppercase tracking-wide">
                {hotel.property_type} · Approved Stay
              </span>
              {/* Stars shown ONLY when verified */}
              {hotel.star_rating && (
                <span className="inline-flex items-center gap-1 text-text-2 font-semibold">
                  <Award className="w-3.5 h-3.5 text-accent" />
                  <span>{hotel.star_rating}</span>
                </span>
              )}
            </div>

            <h4 className="text-lg font-bold text-text leading-snug group-hover:text-accent transition-colors">
              {hotel.name}
            </h4>

            <p className="text-xs text-text-2">
              {hotel.area || 'Area not provided yet'}
              {hotel.location_note ? ` · ${hotel.location_note}` : ''}
            </p>

            {hotel.source === 'owner' && (
              <span className="inline-flex items-center gap-1 text-xs text-text-3">
                <Info className="w-3.5 h-3.5" />
                <span>Details provided by the hotel</span>
              </span>
            )}
          </div>

          {/* Meal Plan & Amenities (never invent missing fields) */}
          <div className="p-3 rounded-input bg-surface/80 border border-line-soft space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-2">Meal Plan:</span>
              <strong className="text-text font-semibold text-right">
                {hotel.meal_plan_label || 'Not provided yet'}
              </strong>
            </div>
            <div className="text-text-2">
              Amenities:{' '}
              {hotel.amenities.length > 0 ? (
                <span className="text-text font-medium">
                  {hotel.amenities.map(a => AMENITY_LABELS[a] || a).join(', ')}
                </span>
              ) : (
                <span className="text-text-3">Not provided yet</span>
              )}
            </div>
          </div>

          {/* Pricing note (NO raw supplier rate shown) + Link to /hotels/:slug */}
          <div className="flex items-center justify-between gap-2 pt-1 text-xs">
            <span className="font-semibold text-text-2">
              {pricingStatusText || 'Included in server quote'}
            </span>
            <Link
              to={`/hotels/${hotel.slug}`}
              className="inline-flex items-center gap-1 font-semibold text-text hover:text-accent underline"
            >
              <span>Hotel page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <button
            type="button"
            onClick={onSelect}
            className={`w-full min-h-[44px] rounded-btn text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              isSelected
                ? 'bg-accent text-white shadow-sm'
                : 'bg-white border border-line text-text hover:border-text hover:bg-surface'
            }`}
          >
            {isSelected ? '✓ Selected Stay' : 'Choose this hotel'}
          </button>
        </div>
      </div>
    );
  }

  // ── B. DEMO / CATEGORY FALLBACK CARD (Shimla & non-DB destinations) ────────
  const meta = hotel.demoMeta!;
  const selectedRoom = meta.rooms.find(r => r.id === selectedRoomId) || meta.rooms[0];
  const priceDiffText =
    meta.priceDiffPerPerson > 0
      ? `+₹${meta.priceDiffPerPerson.toLocaleString('en-IN')} / person`
      : 'Included in Package';

  return (
    <div
      className={`group relative flex flex-col rounded-card border transition-all p-4 ${
        isSelected
          ? 'border-accent bg-accent/5 ring-2 ring-accent shadow-sh-1'
          : 'border-line-soft bg-white hover:border-line hover:shadow-sh-1'
      }`}
    >
      <div className="relative w-full aspect-[4/3] rounded-card overflow-hidden">
        <ImageCarousel
          imageSlotIds={hotel.images.map(i => i.url || '/images/hero-image.jpg')}
          aspectRatio="4/3"
        />
        <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-pill bg-notice-bg border border-notice-line text-[#5B4710] text-xs font-bold shadow-sm">
          Demo Category Stay
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-between pt-3.5 space-y-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-accent tracking-wide uppercase">
              {meta.comfort} Tier
            </span>
            <span className="text-text-3 font-medium">Sample Data</span>
          </div>

          <h4 className="text-base font-bold text-text leading-snug mt-1">
            {meta.categoryTierLabel}
          </h4>
          <p className="text-xs text-text-2 mt-0.5 truncate">
            Zone: {hotel.area}
          </p>
        </div>

        <div className="p-3 rounded-input bg-surface/70 border border-line-soft space-y-1 text-xs">
          <div className="flex items-center justify-between font-semibold text-text">
            <span>{selectedRoom.name}</span>
            <span className="text-xs text-text-2 font-normal">{selectedRoom.size}</span>
          </div>
          <p className="text-text-2 truncate">
            {selectedRoom.bed} · {selectedRoom.view}
          </p>
        </div>

        <div className="flex items-baseline justify-between pt-1">
          <div>
            <span className="text-xs text-text-2 block">Difference</span>
            <span className="text-sm font-bold text-text tabular-nums">
              {priceDiffText}
            </span>
          </div>

          {onViewDemoDetails && (
            <button
              type="button"
              onClick={onViewDemoDetails}
              className="text-xs font-semibold text-text hover:text-accent underline cursor-pointer"
            >
              Room details
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onSelect}
          className={`w-full min-h-[44px] rounded-btn text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            isSelected
              ? 'bg-accent text-white shadow-sm'
              : 'bg-white border border-line text-text hover:border-text hover:bg-surface'
          }`}
        >
          {isSelected ? '✓ Category Selected' : 'Select this category'}
        </button>
      </div>
    </div>
  );
};
