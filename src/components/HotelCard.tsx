import React from 'react';
import { HotelItem, RoomOption } from '../data/hotels';
import { ImageCarousel } from './ImageCarousel';

interface HotelCardProps {
  hotel: HotelItem;
  isSelected: boolean;
  selectedRoom: RoomOption;
  onSelect: () => void;
  onViewDetails: () => void;
  priceDiffText: string;
  isBaseline: boolean;
}

export const HotelCard: React.FC<HotelCardProps> = ({
  hotel,
  isSelected,
  selectedRoom,
  onSelect,
  onViewDetails,
  priceDiffText,
  isBaseline,
}) => {
  const comfortLabel =
    hotel.comfort === 'luxury'
      ? 'Luxury stay'
      : hotel.comfort === 'premium'
      ? 'Premium stay'
      : 'Comfort stay';

  return (
    <div
      className={`group relative flex flex-col rounded-card border transition-all select-none p-4 ${
        isSelected
          ? 'border-accent bg-accent/5 ring-2 ring-accent shadow-sh-1'
          : 'border-line-soft bg-white hover:border-line hover:shadow-sh-1'
      }`}
    >
      {/* Photo Carousel (Photo rounded with var(--r-card)) */}
      <div className="relative w-full aspect-[4/3] rounded-card overflow-hidden">
        <ImageCarousel
          imageSlotIds={hotel.images}
          aspectRatio="4/3"
        />

        {/* Availability Badge (Top-Right) */}
        {hotel.status === 'limited' && (
          <span className="absolute top-2.5 right-2.5 z-10 px-2.5 py-0.5 rounded-pill bg-[#C13515] text-white text-[11px] font-bold shadow-sm">
            Few rooms left
          </span>
        )}
      </div>

      {/* Hotel Details Body */}
      <div className="flex-1 flex flex-col justify-between pt-3.5 space-y-3">
        
        {/* Tier & Sourced Rating Row */}
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-accent tracking-wide uppercase">
              {comfortLabel}
            </span>

            {/* Star verification ONLY when true */}
            {hotel.starVerified && hotel.stars && (
              <span className="text-text-2 font-semibold flex items-center gap-1">
                {'★'.repeat(hotel.stars)} Star Hotel
              </span>
            )}
          </div>

          {/* Hotel Name & Location */}
          <h4 className="text-lg font-bold text-text leading-snug mt-1 group-hover:text-accent transition-colors">
            {hotel.name}
          </h4>
          <p className="text-xs text-text-2 mt-0.5 truncate">
            {hotel.location}
          </p>
        </div>

        {/* Selected Room Specifications */}
        <div className="p-3 rounded-input bg-surface/70 border border-line-soft space-y-1 text-xs">
          <div className="flex items-center justify-between font-semibold text-text">
            <span>{selectedRoom.name}</span>
            <span className="text-[11px] text-text-2 font-normal">{selectedRoom.size}</span>
          </div>
          <p className="text-text-2 truncate">
            {selectedRoom.bed} · {selectedRoom.view}
          </p>
          <p className="text-text-3 text-[11px]">
            Max: {selectedRoom.maxOccupancy}
          </p>
        </div>

        {/* Price Difference Indicator */}
        <div className="flex items-baseline justify-between pt-1">
          <div>
            <span className="text-xs text-text-2 block">Difference</span>
            <span className="text-sm font-bold text-text tabular-nums">
              {isBaseline ? 'Included in Package' : priceDiffText}
            </span>
          </div>

          <button
            type="button"
            onClick={onViewDetails}
            className="text-xs font-semibold text-text hover:text-accent underline cursor-pointer"
          >
            Hotel & room details
          </button>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={onSelect}
          className={`w-full min-h-[44px] h-[44px] rounded-btn text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            isSelected
              ? 'bg-accent text-white shadow-sm'
              : 'bg-white border border-line text-text hover:border-text hover:bg-surface'
          }`}
        >
          {isSelected ? (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>Selected</span>
            </>
          ) : (
            <span>Select this stay</span>
          )}
        </button>

      </div>
    </div>
  );
};
