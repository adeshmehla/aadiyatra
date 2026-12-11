import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  Award,
  Utensils,
  CheckCircle2,
  AlertCircle,
  Camera,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { PhotoLightbox } from '../components/PhotoLightbox';
import { SITE_CONFIG, getWhatsAppLink } from '../config/site';
import { fetchPublicHotelDetail, PublicHotel } from '../lib/hotels';

const AMENITY_LABELS: Record<string, string> = {
  lift: 'Elevator / Lift',
  restaurant: 'In-House Restaurant',
  room_service: 'Room Service',
  wifi: 'Wi-Fi Access',
  parking: 'On-Site Parking',
  hot_water: 'Hot Running Water',
  heater: 'Room Heating',
  mountain_view: 'Mountain View',
  garden: 'Garden / Lawn',
  power_backup: 'Power Backup',
};

const MEAL_LABELS: Record<string, string> = {
  breakfast: 'Breakfast Included',
  dinner: 'Dinner Included',
  breakfast_or_dinner: 'Breakfast OR Dinner (1 meal included)',
  lunch: 'Lunch Included',
};

export const HotelDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [hotel, setHotel] = useState<PublicHotel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    let active = true;
    if (!slug) {
      setLoading(false);
      setError('Hotel not specified.');
      return;
    }
    setLoading(true);
    fetchPublicHotelDetail(slug)
      .then(data => {
        if (!active) return;
        if (!data) {
          setError('This hotel is currently not approved or could not be found.');
          setHotel(null);
        } else {
          setError(null);
          setHotel(data);
          document.title = `${data.name} (${data.destination.toUpperCase()}) | ${SITE_CONFIG.brandName}`;
        }
      })
      .catch(() => {
        if (active) setError('Unable to load hotel details right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const galleryItems = (hotel?.images || [])
    .filter(img => Boolean(img.url))
    .map(img => ({
      url: img.url as string,
      caption: `${img.caption || img.category} · ${
        img.source === 'aadiyatra-team'
          ? 'Photo by Rawaana team'
          : img.source === 'hotel-provided'
          ? 'Photo provided by the hotel'
          : 'Representative demo photo'
      }`,
      alt: img.altText || `${hotel?.name || 'Hotel'} ${img.category}`,
    }));

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <Header />

      <main id="main" className="flex-1 section bg-surface/30">
        <div className="container-page max-w-5xl space-y-8">
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/packages"
              className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Tour Packages</span>
            </Link>
          </div>

          {loading ? (
            <div className="p-8 rounded-card border border-line-soft bg-white text-base text-text-2">
              Loading verified hotel details...
            </div>
          ) : error || !hotel ? (
            <div className="p-8 rounded-card border border-line bg-white text-center space-y-4">
              <AlertCircle className="w-10 h-10 text-danger mx-auto" />
              <h1 className="text-2xl font-bold text-text">Stay Not Available</h1>
              <p className="text-base text-text-2 max-w-md mx-auto">
                {error || 'This hotel is unavailable.'}
              </p>
              <Link to="/packages" className="btn btn-primary">
                Browse Approved Packages
              </Link>
            </div>
          ) : (
            <>
              {/* Hero Header */}
              <div className="rounded-card border border-line-soft bg-white p-6 sm:p-8 shadow-sh-1 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-pill bg-accent/10 text-accent text-xs font-bold uppercase tracking-wider">
                    {hotel.property_type} · {hotel.destination}
                  </span>

                  {/* Stars shown ONLY when verified */}
                  {hotel.star_rating && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-pill bg-notice-bg border border-notice-line text-xs font-bold text-[#5B4710]">
                      <Award className="w-3.5 h-3.5" />
                      <span>{hotel.star_rating} (Verified)</span>
                    </span>
                  )}

                  {/* Visited by team shown ONLY when verified_by_team === true */}
                  {hotel.verified_by_team && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-pill bg-accent text-white text-xs font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>
                        Visited by our team
                        {hotel.verified_on ? ` (${hotel.verified_on})` : ''}
                      </span>
                    </span>
                  )}

                  {/* Label hotel-supplied data honestly */}
                  {hotel.source === 'owner' && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-pill bg-surface border border-line text-xs font-medium text-text-2">
                      <Info className="w-3.5 h-3.5" />
                      <span>Details provided by the hotel</span>
                    </span>
                  )}
                </div>

                <div>
                  <h1 className="text-2xl sm:text-4xl font-bold text-text tracking-tight">
                    {hotel.name}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-2">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-accent shrink-0" />
                      <span>
                        {hotel.area || 'Area not provided yet'}
                        {hotel.address ? ` · ${hotel.address}` : ''}
                      </span>
                    </span>
                    {hotel.location_note && (
                      <span className="text-text-2">({hotel.location_note})</span>
                    )}
                  </div>
                </div>

                {/* Package Rate Privacy Notice — zero raw rates on public site */}
                <div className="p-4 rounded-input bg-surface border border-line-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-sm text-text-2">
                    <strong className="text-text block">Package Stay Integration</strong>
                    Room tariffs depend on season, party size, and your private cab route. Customise any{' '}
                    <span className="capitalize font-semibold text-text">{hotel.destination}</span> package to view your live total.
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Link
                      to={`/packages?region=himachal&dest=${encodeURIComponent(hotel.destination)}`}
                      className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm"
                    >
                      Select in Package
                    </Link>
                    <a
                      href={getWhatsAppLink(`Hi ${SITE_CONFIG.brandName}, I want to include "${hotel.name}" (${hotel.destination}) in my package.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center px-4 min-h-[44px] rounded-btn border border-line bg-white hover:border-text text-sm font-semibold text-text"
                    >
                      Ask Coordinator
                    </a>
                  </div>
                </div>
              </div>

              {/* Photo Gallery (only approved photos via signed URLs) */}
              <section className="rounded-card border border-line-soft bg-white p-6 sm:p-8 shadow-sh-1 space-y-4">
                <h2 className="text-xl font-bold text-text flex items-center gap-2">
                  <Camera className="w-5 h-5 text-accent" />
                  <span>Property &amp; Room Photos</span>
                </h2>

                {galleryItems.length === 0 ? (
                  <div className="p-8 rounded-card bg-surface border border-line-soft text-center space-y-2">
                    <p className="text-base font-semibold text-text">Photos not provided yet</p>
                    <p className="text-sm text-text-2 max-w-md mx-auto">
                      We do not show unverified stock placeholders. Ask our WhatsApp coordinator for recent photos before confirming your stay.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {galleryItems.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setLightboxIndex(idx);
                          setLightboxOpen(true);
                        }}
                        className="group relative aspect-[4/3] rounded-card overflow-hidden border border-line-soft bg-surface text-left cursor-pointer"
                      >
                        <img
                          src={img.url}
                          alt={img.alt}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/40 to-transparent text-white text-xs">
                          {img.caption}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Meal Plan, Timings & Amenities */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="rounded-card border border-line-soft bg-white p-6 shadow-sh-1 space-y-4">
                  <h2 className="text-xl font-bold text-text flex items-center gap-2">
                    <Utensils className="w-5 h-5 text-accent" />
                    <span>Meal Plan &amp; Timings</span>
                  </h2>

                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="text-text-2 block">Listed Meal Plan</span>
                      <strong className="text-base text-text">
                        {hotel.meal_plan_label || 'Not provided yet'}
                      </strong>
                    </div>

                    {hotel.meal_plans.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {hotel.meal_plans.map(mp => (
                          <span
                            key={mp}
                            className="px-3 py-1 rounded-pill bg-accent-soft text-accent text-xs font-semibold"
                          >
                            {MEAL_LABELS[mp] || mp}
                          </span>
                        ))}
                      </div>
                    )}

                    {hotel.meal_timings ? (
                      <div className="p-3.5 rounded-input bg-surface border border-line-soft space-y-1 text-xs text-text-2">
                        {hotel.meal_timings.breakfast && (
                          <p>
                            Breakfast: <strong className="text-text">{hotel.meal_timings.breakfast}</strong>
                          </p>
                        )}
                        {hotel.meal_timings.dinner && (
                          <p>
                            Dinner: <strong className="text-text">{hotel.meal_timings.dinner}</strong>
                          </p>
                        )}
                        {hotel.meal_timings.kitchen && (
                          <p>
                            Kitchen Hours: <strong className="text-text">{hotel.meal_timings.kitchen}</strong>
                          </p>
                        )}
                        {hotel.meal_timings.applies_to && (
                          <p className="text-[#5B4710] font-medium pt-1">
                            Note: {hotel.meal_timings.applies_to}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-text-2">Meal timings: Not provided yet.</p>
                    )}
                  </div>
                </section>

                <section className="rounded-card border border-line-soft bg-white p-6 shadow-sh-1 space-y-4">
                  <h2 className="text-xl font-bold text-text flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-accent" />
                    <span>Confirmed Amenities</span>
                  </h2>

                  {hotel.amenities.length === 0 ? (
                    <p className="text-sm text-text-2">
                      Amenities list: <strong>Not provided yet</strong> (we only list amenities confirmed for this property).
                    </p>
                  ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-text">
                      {hotel.amenities.map(item => (
                        <li key={item} className="flex items-center gap-2">
                          <span className="text-accent font-bold">✓</span>
                          <span>{AMENITY_LABELS[item] || item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {/* Honest Guest Notes */}
              <section className="rounded-card border border-line-soft bg-white p-6 shadow-sh-1 space-y-3">
                <h2 className="text-xl font-bold text-text">Honest Property Notes</h2>
                {hotel.notes.length === 0 ? (
                  <p className="text-sm text-text-2">
                    Additional property notes, check-in/out timings, and local house rules have not been provided yet. Our team confirms them before final payment.
                  </p>
                ) : (
                  <ul className="space-y-2 text-sm text-text-2">
                    {hotel.notes.map((n, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-accent font-bold">•</span>
                        <span>{n}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </main>

      {lightboxOpen && galleryItems.length > 0 && (
        <PhotoLightbox
          isOpen={lightboxOpen}
          images={galleryItems}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
        />
      )}

      <Footer />
    </div>
  );
};

export default HotelDetailPage;
