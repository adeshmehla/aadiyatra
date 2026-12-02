import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PackageItem, calculatePackagePrice, ComfortLevel, PackageType } from '../data/packages';
import { ImageCarousel } from './ImageCarousel';
import { trackPackageCardClick } from '../utils/tracking';

interface PackageCardProps {
  packageItem: PackageItem;
  searchContext?: {
    from?: string;
    comfort?: ComfortLevel;
    packageType?: PackageType;
    adults?: number;
    children?: number;
    rooms?: number;
  };
  priorityImage?: boolean;
}

export const PackageCard: React.FC<PackageCardProps> = ({
  packageItem,
  searchContext = {},
  priorityImage = false,
}) => {
  const location = useLocation();
  const [showPriceInfo, setShowPriceInfo] = useState(false);

  // Compute prices
  const priceData = calculatePackagePrice(packageItem, {
    pickup: searchContext.from,
    comfort: searchContext.comfort,
    packageType: searchContext.packageType,
    adults: searchContext.adults,
    children: searchContext.children,
    rooms: searchContext.rooms,
  });

  // Check if pickup is supported or on-request
  const selectedPickup = searchContext.from || 'delhi';
  const isPickupOnRequest = !packageItem.pickups.includes(selectedPickup);

  // Preserve all existing query parameters when linking to detail page
  const searchParams = location.search;
  const detailUrl = `/package/${packageItem.slug}${searchParams}`;

  const travellersCount = (searchContext.adults || 2) + (searchContext.children || 0);

  return (
    <div className="group relative flex flex-col bg-transparent">
      {/* Photo Carousel (Photo only is rounded with var(--r-card)) */}
      <div className="relative w-full">
        <ImageCarousel
          imageSlotIds={packageItem.images}
          aspectRatio="4/3"
          priorityFirst={priorityImage}
          badge={packageItem.badge}
        />
      </div>

      {/* Clickable Card Link covering the entire card text */}
      <Link
        to={detailUrl}
        onClick={() => trackPackageCardClick(packageItem.slug, packageItem.name)}
        className="block pt-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-text rounded-lg"
      >
        {/* Row 1: Package Name */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-semibold text-text leading-snug group-hover:text-accent transition-colors">
            {packageItem.name}
          </h3>
        </div>

        {/* Row 2: Route in secondary colour */}
        <p className="text-sm text-text-2 mt-1 truncate">
          {packageItem.route}
        </p>

        {/* Row 3: Duration & Inclusions */}
        <p className="text-sm text-text-2 mt-0.5">
          {packageItem.duration} · Private cab · Hotel stay
        </p>

        {/* Row 4: Pricing */}
        <div className="mt-3 pt-1 flex flex-wrap items-baseline gap-1.5 text-sm">
          {priceData.perPerson ? (
            <>
              <span className="font-normal text-text-2">From minimum price</span>
              <span className="font-semibold text-text text-lg tabular-nums">
                ₹{priceData.perPerson.toLocaleString('en-IN')}
              </span>
              <span className="font-normal text-text-2 text-xs">/ person</span>

              {/* Estimated Total for the Party when known */}
              {priceData.partyTotal && travellersCount > 0 && (
                <span className="text-xs text-text-2 ml-1">
                  · <span className="underline decoration-line font-medium tabular-nums text-text">₹{priceData.partyTotal.toLocaleString('en-IN')} total</span>
                </span>
              )}

              {/* Info Icon Button (Tooltip on hover/click) */}
              <button
                type="button"
                onClick={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowPriceInfo(!showPriceInfo);
                }}
                className="relative inline-flex items-center text-text-3 hover:text-text focus:outline-none ml-0.5"
                aria-label="Price details"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>

                {showPriceInfo && (
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-52 p-2.5 rounded-lg bg-text text-white text-xs leading-snug shadow-sh-2 z-30 font-normal">
                    {priceData.notes}. Final quotes confirmed before booking.
                  </span>
                )}
              </button>
            </>
          ) : (
            <span className="font-medium text-text-2 text-sm">Quote on request</span>
          )}

          <span className="text-xs text-text-3 italic ml-auto self-center">
            Sample price
          </span>
        </div>

        {/* Pickup Status / Alert */}
        {isPickupOnRequest && (
          <p className="text-xs font-medium text-accent mt-1.5">
            Pickup arranged on request from {selectedPickup.charAt(0).toUpperCase() + selectedPickup.slice(1)}
          </p>
        )}
      </Link>
    </div>
  );
};
