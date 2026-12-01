import React from 'react';
import { MapPin, Navigation, Clock, Route as RouteIcon, ExternalLink } from 'lucide-react';
import { CabHub, JourneyType } from '../../features/cabs/types';

interface CabRouteMapProps {
  pickup: string;
  destination: string;
  journeyType: JourneyType;
  estimatedDistanceKm: number | null;
  estimatedDurationText: string;
  agreedStops: string[];
  routeNote?: string;
  coordinates?: { pickup: CabHub; destination: CabHub } | null;
  mode?: 'estimate' | 'confirmed';
}

export const CabRouteMap: React.FC<CabRouteMapProps> = ({
  pickup,
  destination,
  journeyType,
  estimatedDistanceKm,
  estimatedDurationText,
  agreedStops,
  routeNote,
  coordinates,
  mode = 'estimate',
}) => {
  // Map lat/lng bounds covering North India corridors (28.0–32.8 N, 76.0–78.8 E)
  const projectPoint = (lat: number, lng: number) => {
    const minLat = 28.1;
    const maxLat = 32.7;
    const minLng = 76.0;
    const maxLng = 78.9;
    const x = 40 + ((lng - minLng) / (maxLng - minLng)) * 320;
    const y = 190 - ((lat - minLat) / (maxLat - minLat)) * 150;
    return {
      x: Math.max(36, Math.min(364, x)),
      y: Math.max(32, Math.min(198, y)),
    };
  };

  const startPt = coordinates?.pickup
    ? projectPoint(coordinates.pickup.lat, coordinates.pickup.lng)
    : { x: 85, y: 175 };
  const endPt = coordinates?.destination
    ? projectPoint(coordinates.destination.lat, coordinates.destination.lng)
    : { x: 315, y: 55 };

  // Smooth curve control point simulating mountain highway bend
  const midX = (startPt.x + endPt.x) / 2 + (startPt.y > endPt.y ? -22 : 22);
  const midY = (startPt.y + endPt.y) / 2 - 14;
  const pathD = `M ${startPt.x} ${startPt.y} Q ${midX} ${midY} ${endPt.x} ${endPt.y}`;

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    pickup || 'Delhi'
  )}&destination=${encodeURIComponent(destination || 'Manali')}&travelmode=driving`;

  return (
    <div className="rounded-card border border-line-soft bg-white overflow-hidden shadow-sh-1">
      {/* Header */}
      <div className="px-5 py-4 border-b border-line-soft bg-surface/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RouteIcon className="w-5 h-5 text-accent shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-text">
              {mode === 'confirmed' ? 'Agreed Route & Stops' : 'Proposed Route Preview'}
            </h3>
            <p className="text-xs text-text-2">
              Static corridor overview (not live vehicle GPS tracking)
            </p>
          </div>
        </div>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill border border-line bg-white hover:border-text text-xs font-semibold text-text transition-colors"
        >
          <span>Open in Maps</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Topographic Corridor SVG Visualization */}
      <div className="relative bg-[#F4F7F5] border-b border-line-soft">
        <svg
          viewBox="0 0 400 225"
          className="w-full h-[210px] sm:h-[230px] block"
          role="img"
          aria-label={`Route corridor from ${pickup} to ${destination}`}
        >
          <defs>
            <pattern id="topoGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E2E8E4" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="400" height="225" fill="url(#topoGrid)" />

          {/* Subtle elevation contour hills */}
          <path
            d="M 0 120 Q 110 75 215 105 T 400 65"
            fill="none"
            stroke="#DCE6DF"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <path
            d="M 0 80 Q 130 40 240 70 T 400 30"
            fill="none"
            stroke="#DCE6DF"
            strokeWidth="1.5"
          />

          {/* Main Highway Route Line */}
          <path
            d={pathD}
            fill="none"
            stroke="#245C48"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={journeyType === 'round-trip' ? '8 5' : undefined}
          />

          {/* Intermediate Stop Marker */}
          {agreedStops.length > 0 && (
            <g>
              <circle cx={midX} cy={midY + 6} r="5.5" fill="#FFFFFF" stroke="#245C48" strokeWidth="2.5" />
              <rect
                x={Math.max(10, Math.min(265, midX - 65))}
                y={midY + 15}
                width="130"
                height="22"
                rx="11"
                fill="#FFFFFF"
                stroke="#DDDDDD"
              />
              <text
                x={Math.max(75, Math.min(330, midX))}
                y={midY + 30}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill="#5E5E5E"
              >
                {agreedStops[0].slice(0, 20)}
              </text>
            </g>
          )}

          {/* Pickup Marker */}
          <g>
            <circle cx={startPt.x} cy={startPt.y} r="8" fill="#222222" stroke="#FFFFFF" strokeWidth="2.5" />
            <rect
              x={Math.max(8, startPt.x - 48)}
              y={startPt.y > 175 ? startPt.y - 34 : startPt.y + 14}
              width="96"
              height="24"
              rx="12"
              fill="#222222"
            />
            <text
              x={Math.max(56, startPt.x)}
              y={(startPt.y > 175 ? startPt.y - 34 : startPt.y + 14) + 15.5}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#FFFFFF"
            >
              {pickup.slice(0, 14) || 'Pickup'}
            </text>
          </g>

          {/* Destination Marker */}
          <g>
            <circle cx={endPt.x} cy={endPt.y} r="9" fill="#245C48" stroke="#FFFFFF" strokeWidth="2.5" />
            <rect
              x={Math.min(290, Math.max(12, endPt.x - 52))}
              y={endPt.y < 52 ? endPt.y + 14 : endPt.y - 34}
              width="104"
              height="24"
              rx="12"
              fill="#245C48"
            />
            <text
              x={Math.min(342, Math.max(64, endPt.x))}
              y={(endPt.y < 52 ? endPt.y + 14 : endPt.y - 34) + 15.5}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#FFFFFF"
            >
              {destination.slice(0, 14) || 'Destination'}
            </text>
          </g>
        </svg>

        {journeyType === 'round-trip' && (
          <span className="absolute bottom-3 left-3 px-3 py-1 rounded-pill bg-white/95 border border-line text-xs font-semibold text-text shadow-sh-1">
            Round-trip corridor (pickup & return)
          </span>
        )}
      </div>

      {/* Distance, Estimate Duration & Agreed Stops */}
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-input bg-surface border border-line-soft flex items-start gap-2.5">
            <Navigation className="w-4 h-4 text-accent mt-0.5 shrink-0" />
            <div>
              <span className="text-xs text-text-2 block">Estimated Distance</span>
              <strong className="text-sm font-semibold text-text tabular-nums">
                {estimatedDistanceKm
                  ? `~${estimatedDistanceKm.toLocaleString('en-IN')} km (${journeyType === 'round-trip' ? 'round trip' : 'one-way'})`
                  : 'Verified by operations before confirming'}
              </strong>
            </div>
          </div>

          <div className="p-3.5 rounded-input bg-surface border border-line-soft flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-accent mt-0.5 shrink-0" />
            <div>
              <span className="text-xs text-text-2 block">Approx. Journey Duration</span>
              <strong className="text-sm font-semibold text-text">
                {estimatedDurationText}
              </strong>
            </div>
          </div>
        </div>

        {/* Agreed Stops */}
        {agreedStops.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-text-2 uppercase tracking-wider mb-2">
              {mode === 'confirmed' ? 'Confirmed Route & Approved Stops' : 'Typical Agreed Highway Stops'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-pill bg-text text-white text-xs font-medium">
                <MapPin className="w-3.5 h-3.5" />
                {pickup}
              </span>
              {agreedStops.map((stop, i) => (
                <React.Fragment key={i}>
                  <span className="text-text-3 text-xs">→</span>
                  <span className="px-3 py-1.5 rounded-pill bg-surface border border-line-soft text-xs font-medium text-text">
                    {stop}
                  </span>
                </React.Fragment>
              ))}
              <span className="text-text-3 text-xs">→</span>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-pill bg-accent text-white text-xs font-medium">
                <MapPin className="w-3.5 h-3.5" />
                {destination}
              </span>
            </div>
          </div>
        )}

        {routeNote && (
          <p className="text-xs text-text-2 pt-2 border-t border-line-soft">
            {routeNote}
          </p>
        )}
      </div>
    </div>
  );
};
