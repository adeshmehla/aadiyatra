import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, ChevronDown, ShieldCheck } from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { CabBookingForm } from '../components/cabs/CabBookingForm';
import {
  CabListingSection,
  MultiCabEstimateItem,
} from '../components/cabs/CabListingSection';
import { CabWhyChooseUs } from '../components/cabs/CabWhyChooseUs';
import { useAuth } from '../context/AuthContext';
import { usePageSeo } from '../lib/seo';
import { CAB_FAQS } from '../data/cabFaqs';
import {
  CabBookingDraft,
  VehicleCategoryId,
  getDefaultCabDraft,
  loadCabDraft,
  saveCabDraft,
} from '../features/cabs/types';

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    title: 'Choose route & dates',
    description:
      'Enter pickup, destination, advance date (4h+ ahead), and passenger count inside the trip planner.',
  },
  {
    num: '02',
    title: 'Compare cabs & submit request',
    description:
      'Compare Sedan, SUV, Premium SUV & Tempo fares with all inclusions, sign in, and submit your request.',
  },
  {
    num: '03',
    title: 'Operations verifies vehicle',
    description:
      'Our team checks vehicle availability, road permits, and locks your all-inclusive quotation before confirming.',
  },
  {
    num: '04',
    title: 'Driver assigned & pickup ready',
    description:
      'Receive confirmed booking ID, driver name, phone, and cab number. Your driver calls before pickup.',
  },
];

export const CabBookingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [minAdvanceHours, setMinAdvanceHours] = useState<number>(4);
  const [draft, setDraft] = useState<CabBookingDraft>(() => loadCabDraft(4));

  const [estimates, setEstimates] = useState<MultiCabEstimateItem[]>([]);
  const [isLoadingCabs, setIsLoadingCabs] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string>('private-vs-shared');

  usePageSeo({
    title: 'Private Outstation Cab Booking | Rawaana New Delhi',
    description:
      'Book private Sedan, SUV, Innova Crysta, or Tempo Traveller cabs for Shimla, Manali, Spiti, Mussoorie & Rishikesh from New Delhi and Chandigarh with all tolls included.',
    canonicalPath: '/cabs',
  });

  // Load minAdvanceHours config
  useEffect(() => {
    let active = true;
    fetch('/api/cabs/config')
      .then(r => r.json())
      .then(data => {
        if (!active) return;
        if (typeof data.minAdvanceHours === 'number') {
          setMinAdvanceHours(data.minAdvanceHours);
          setDraft(prev => {
            const stored = loadCabDraft(data.minAdvanceHours);
            return prev.pickup ? prev : stored || getDefaultCabDraft(data.minAdvanceHours);
          });
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  // Sync draft to sessionStorage so login redirect restores customer inputs cleanly
  useEffect(() => {
    saveCabDraft(draft);
  }, [draft]);

  // Fetch server-calculated estimates across ALL 4 vehicle types simultaneously
  const fetchAllCabEstimates = useCallback(async (currentDraft: CabBookingDraft) => {
    if (!currentDraft.pickup.trim() || !currentDraft.destination.trim()) {
      setEstimates([]);
      setValidationError('Enter both pickup city and destination.');
      return;
    }

    setIsLoadingCabs(true);
    try {
      const res = await fetch('/api/cabs/estimates-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          journeyType: currentDraft.journeyType,
          pickup: currentDraft.pickup,
          destination: currentDraft.destination,
          travelDate: currentDraft.travelDate,
          returnDate: currentDraft.journeyType === 'round-trip' ? currentDraft.returnDate : undefined,
          adults: currentDraft.adults,
          children: currentDraft.children,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstimates([]);
        setValidationError(data.error || 'Please verify your route or date details.');
      } else {
        setValidationError(null);
        setEstimates(data.estimates || []);
      }
    } catch {
      setValidationError('Unable to reach fare estimation service.');
    } finally {
      setIsLoadingCabs(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAllCabEstimates(draft);
    }, 220);
    return () => clearTimeout(timer);
  }, [draft, fetchAllCabEstimates]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectAndBook = (vehicleId: VehicleCategoryId) => {
    const updatedDraft: CabBookingDraft = { ...draft, vehicleId };
    setDraft(updatedDraft);
    saveCabDraft(updatedDraft);
    if (!user) {
      navigate('/login?redirect=/cabs/review');
    } else {
      navigate('/cabs/review');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <Header />

      <main id="main" className="flex-1 w-full">
        {/* ── SECTION A: UBER-INSPIRED SPLIT HERO WITH EMBEDDED ROUTE PLANNER ── */}
        <section className="bg-white border-b border-line-soft">
          <div className="container-page py-10 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left 6 Cols: Headline + Connected Trip Planner Card */}
              <div className="lg:col-span-6 space-y-6">
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-pill bg-surface border border-line-soft text-xs font-semibold text-text">
                    <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
                    Private Outstation Cabs · Himachal & Uttarakhand
                  </span>

                  <h1 className="text-[clamp(2.25rem,1.4rem+3.2vw,3.75rem)] font-bold text-text tracking-[-0.03em] leading-[1.06]">
                    Your Journey. Your Private Ride.
                  </h1>

                  <p className="text-base sm:text-lg text-text-2 leading-relaxed max-w-xl">
                    Book a dedicated private outstation vehicle with fixed all-inclusive pricing, driver allowance & tolls covered — never shared, never surge-priced.
                  </p>
                </div>

                <CabBookingForm
                  draft={draft}
                  onChange={setDraft}
                  minAdvanceHours={minAdvanceHours}
                  validationError={validationError}
                  onSeePrices={() => scrollToSection('available-cabs')}
                />
              </div>

              {/* Right 6 Cols: Clean Mountain Highway Editorial Frame */}
              <div className="lg:col-span-6 space-y-5">
                <div className="relative rounded-card overflow-hidden border border-line-soft bg-surface aspect-[4/3] lg:aspect-[5/4] shadow-sh-2">
                  <img
                    src="/images/hero-image.jpg"
                    alt="Private SUV driving on scenic Himalayan outstation road"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                  {/* Bottom Trust Overlay inside Photo */}
                  <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 rounded-card bg-white/95 backdrop-blur-md p-4 sm:p-5 border border-line-soft shadow-sh-1 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-text flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-accent" />
                        Private journeys. Fixed price.
                      </span>
                      <button
                        type="button"
                        onClick={() => scrollToSection('cab-how-it-works')}
                        className="text-xs font-semibold text-accent underline hover:text-accent-hover cursor-pointer"
                      >
                        How It Works →
                      </button>
                    </div>
                    <p className="text-xs text-text-2 leading-relaxed">
                      Your cab is reserved exclusively for your group. Operations verifies every driver, vehicle & route before confirmation.
                    </p>
                  </div>
                </div>

                {/* Quick Metric Strip below Image */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-input bg-surface border border-line-soft">
                    <span className="text-xs text-text-2 block">Sharing Policy</span>
                    <strong className="text-sm font-bold text-text">100% Private</strong>
                  </div>
                  <div className="p-3.5 rounded-input bg-surface border border-line-soft">
                    <span className="text-xs text-text-2 block">Tolls & Driver</span>
                    <strong className="text-sm font-bold text-text">All-Inclusive</strong>
                  </div>
                  <div className="p-3.5 rounded-input bg-surface border border-line-soft">
                    <span className="text-xs text-text-2 block">Booking Window</span>
                    <strong className="text-sm font-bold text-text">{minAdvanceHours}h+ Advance</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── SECTION B: FILTERABLE CAB LISTING CARDS + ROUTE MAP ────────────── */}
        <CabListingSection
          draft={draft}
          estimates={estimates}
          isLoading={isLoadingCabs}
          validationError={validationError}
          onSelectAndBook={handleSelectAndBook}
        />

        {/* ── SECTION C: WHY CHOOSE US (CLEAN CAR, DRIVER, FIXED PRICE, CALL US) */}
        <CabWhyChooseUs />

        {/* ── SECTION D: HOW IT WORKS (4 STEPS) ──────────────────────────────── */}
        <section id="cab-how-it-works" className="section bg-surface border-y border-line-soft">
          <div className="container-page">
            <div className="section-head text-center max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-text">
                What happens after you submit?
              </h2>
              <p className="mt-2 text-secondary">
                Submitting a request starts human verification — bookings are never auto-confirmed without checking vehicle & route availability.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {HOW_IT_WORKS_STEPS.map(step => (
                <div
                  key={step.num}
                  className="bg-white rounded-card border border-line-soft p-6 shadow-sh-1 space-y-3"
                >
                  <div className="w-11 h-11 rounded-full bg-text text-white font-bold text-sm flex items-center justify-center">
                    {step.num}
                  </div>
                  <h3 className="text-lg font-semibold text-text">{step.title}</h3>
                  <p className="text-sm text-text-2 leading-relaxed">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SECTION E: IS THIS SERVICE FOR YOU? ────────────────────────────── */}
        <section className="section bg-bg">
          <div className="container-page">
            <div className="section-head max-w-2xl">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-text">
                Is this service right for your trip?
              </h2>
              <p className="mt-2 text-secondary">
                We focus strictly on planned private outstation journeys so every booking gets reliable mountain drivers and clear fares.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-card border-2 border-accent bg-accent-soft/40 p-6 sm:p-8 space-y-5">
                <div>
                  <span className="inline-block px-3 py-1 rounded-pill bg-accent text-white text-xs font-semibold mb-3">
                    Recommended for you
                  </span>
                  <h3 className="text-xl sm:text-2xl font-semibold text-text">
                    This service is for you if:
                  </h3>
                </div>

                <ul className="space-y-3 text-base text-text">
                  {[
                    'You are travelling with family.',
                    'You are a couple looking for a private vehicle.',
                    'You are travelling with friends or a group.',
                    'You need a dedicated vehicle for an outstation journey.',
                    'You want one-way or round-trip cab arrangements.',
                    'You prefer a confirmed fixed price before travelling.',
                    `You can plan and book at least ${minAdvanceHours} hours in advance.`,
                  ].map((line, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-card border border-line bg-surface p-6 sm:p-8 space-y-5">
                <div>
                  <span className="inline-block px-3 py-1 rounded-pill bg-text text-white text-xs font-semibold mb-3">
                    Not offered here
                  </span>
                  <h3 className="text-xl sm:text-2xl font-semibold text-text">
                    This service is not for you if:
                  </h3>
                </div>

                <ul className="space-y-3 text-base text-text-2">
                  {[
                    'You want a shared cab or individual seat.',
                    'You need an airport transfer.',
                    'You need a railway station transfer.',
                    'You need an immediate or last-minute taxi.',
                    'You want local hourly cab rental.',
                    'You want an unplanned on-demand ride.',
                  ].map((line, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-danger/15 text-danger flex items-center justify-center shrink-0 mt-0.5">
                        <X className="w-3.5 h-3.5" />
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ── SECTION F: 17 POLICY FAQs ──────────────────────────────────────── */}
        <section id="cab-faqs" className="section bg-surface border-t border-line-soft">
          <div className="container-page max-w-[960px]">
            <div className="section-head max-w-2xl">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-text">
                Private cab booking FAQs
              </h2>
              <p className="mt-2 text-secondary">
                Direct policy answers covering pricing, driver allowance, vehicle categories, and cancellations.
              </p>
            </div>

            <div className="divide-y divide-line-soft border border-line-soft bg-white rounded-card px-5 sm:px-8 shadow-sh-1">
              {CAB_FAQS.map(faq => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="py-5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      className="w-full flex items-center justify-between gap-4 text-left cursor-pointer min-h-[44px]"
                    >
                      <h3 className="text-base sm:text-lg font-semibold text-text">
                        {faq.question}
                      </h3>
                      <ChevronDown
                        className={`w-5 h-5 text-text-2 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-text' : ''
                          }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-base text-text-2 leading-relaxed pr-4">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default CabBookingPage;
