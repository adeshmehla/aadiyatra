import React from 'react';
import { VEHICLE_OPTIONS, MEAL_PLANS, AVAILABLE_ADDONS, VehicleOption, MealPlanOption, AddonOption } from '../data/customization';

interface CustomizationModulesProps {
  selectedVehicleId: string;
  onSelectVehicle: (vehicleId: string) => void;
  selectedMealPlan: 'room-only' | 'breakfast' | 'breakfast-dinner';
  onSelectMealPlan: (meal: 'room-only' | 'breakfast' | 'breakfast-dinner') => void;
  selectedAddons: string[];
  onToggleAddon: (addonId: string) => void;
  pickupCity: string;
  onChangePickup: (city: string) => void;
  dropCity: string;
  onChangeDrop: (city: string) => void;
  availablePickups: string[];
  travellersCount: number;
}

export const CustomizationModules: React.FC<CustomizationModulesProps> = ({
  selectedVehicleId,
  onSelectVehicle,
  selectedMealPlan,
  onSelectMealPlan,
  selectedAddons,
  onToggleAddon,
  pickupCity,
  onChangePickup,
  dropCity,
  onChangeDrop,
  availablePickups,
  travellersCount,
}) => {
  return (
    <div className="space-y-12">
      
      {/* ── 1. CAB & HILL CHAUFFEUR SELECTION ─────────────────────────────────── */}
      <section id="vehicle-selection" className="space-y-4 scroll-mt-24">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-text tracking-tight">
            Select Your Private Cab
          </h2>
          <p className="mt-1 text-base text-text-2">
            Dedicated hill-certified vehicle for your party from pickup to drop-off. Never shared.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {VEHICLE_OPTIONS.map((v: VehicleOption) => {
            const isSelected = selectedVehicleId === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVehicle(v.id)}
                className={`p-4 sm:p-5 rounded-card border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-accent bg-accent/5 ring-2 ring-accent shadow-sm'
                    : 'border-line-soft bg-white hover:border-line hover:shadow-sh-1'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold text-accent uppercase tracking-wider">
                      {v.category}
                    </span>
                    {v.isPopular && (
                      <span className="px-2 py-0.5 rounded-pill bg-accent text-white text-[11px] font-bold">
                        Most Popular
                      </span>
                    )}
                  </div>

                  <h3 className={`text-lg font-bold ${isSelected ? 'text-accent' : 'text-text'}`}>
                    {v.name}
                  </h3>

                  <div className="flex items-center gap-2 text-xs text-text-2 mt-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 font-medium">
                      👤 {v.capacityText}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      🧳 {v.luggageText}
                    </span>
                  </div>

                  <p className="text-xs text-text-2 mt-2 leading-relaxed">
                    {v.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-line-soft flex items-center justify-between">
                  <div>
                    <span className="text-xs text-text-2 block">Upgrade Diff</span>
                    <span className="text-sm font-bold text-text tabular-nums">
                      {v.priceDiffTotal === 0 ? 'Included in Base' : `+₹${v.priceDiffTotal.toLocaleString('en-IN')} total`}
                    </span>
                  </div>

                  <span
                    className={`px-3 py-1.5 rounded-btn text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-accent text-white'
                        : 'bg-surface text-text hover:bg-line-soft'
                    }`}
                  >
                    {isSelected ? '✓ Selected' : 'Choose'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── 2. PICKUP & DROP LOCATIONS ────────────────────────────────────────── */}
      <section id="pickup-selection" className="space-y-4 scroll-mt-24">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-text tracking-tight">
            Pickup & Drop Cities
          </h2>
          <p className="mt-1 text-base text-text-2">
            Your chauffeur arrives directly at your chosen airport terminal, railway platform, or doorstep.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-card border border-line-soft bg-surface">
          <div>
            <label className="block text-xs font-bold text-text-2 uppercase tracking-wider mb-2">
              Pickup Location
            </label>
            <select
              value={pickupCity}
              onChange={e => onChangePickup(e.target.value)}
              className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base font-semibold text-text focus-visible:ring-2 focus-visible:ring-text cursor-pointer"
            >
              {availablePickups.map(p => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)} (Airport / Railway Station / Home)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-text-2 uppercase tracking-wider mb-2">
              Drop-off Location
            </label>
            <select
              value={dropCity}
              onChange={e => onChangeDrop(e.target.value)}
              className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base font-semibold text-text focus-visible:ring-2 focus-visible:ring-text cursor-pointer"
            >
              {availablePickups.map(p => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)} (Airport / Railway Station / Home)
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* ── 3. MEAL PLAN SELECTION ────────────────────────────────────────────── */}
      <section id="meal-selection" className="space-y-4 scroll-mt-24">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-text tracking-tight">
            Choose Your Meal Plan
          </h2>
          <p className="mt-1 text-base text-text-2">
            Freshly prepared meals served at your hotels. No pre-cooked mass catering.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {MEAL_PLANS.map((plan: MealPlanOption) => {
            const isSelected = selectedMealPlan === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => onSelectMealPlan(plan.id)}
                className={`p-4 rounded-card border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-accent bg-accent/5 ring-2 ring-accent shadow-sm'
                    : 'border-line-soft bg-white hover:border-line'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-accent uppercase tracking-wider">
                      {plan.badge}
                    </span>
                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center text-xs font-bold">
                        ✓
                      </span>
                    )}
                  </div>
                  <h3 className={`text-base font-bold ${isSelected ? 'text-accent' : 'text-text'}`}>
                    {plan.name}
                  </h3>
                  <p className="text-xs text-text-2 mt-1 leading-relaxed">
                    {plan.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-line-soft text-right">
                  <span className="text-xs font-bold text-text">
                    {plan.perPersonPerDayDiff === 0
                      ? 'Included in Base'
                      : plan.perPersonPerDayDiff > 0
                      ? `+₹${plan.perPersonPerDayDiff} / person / day`
                      : `-₹${Math.abs(plan.perPersonPerDayDiff)} / person / day`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── 4. CURATED ADD-ONS & SIGHTSEEING EXPERIENCES ───────────────────────── */}
      <section id="addons-selection" className="space-y-4 scroll-mt-24">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-text tracking-tight">
            Curated Activities & Add-ons
          </h2>
          <p className="mt-1 text-base text-text-2">
            Optional experiences with verified mountain operators. Add now or decide later.
          </p>
        </div>

        <div className="space-y-3">
          {AVAILABLE_ADDONS.map((addon: AddonOption) => {
            const isSelected = selectedAddons.includes(addon.id);
            const priceText =
              addon.priceFlat
                ? `₹${addon.priceFlat.toLocaleString('en-IN')} total (covers all ${travellersCount} travellers)`
                : `₹${addon.pricePerPerson.toLocaleString('en-IN')} / person`;

            return (
              <div
                key={addon.id}
                onClick={() => onToggleAddon(addon.id)}
                className={`p-4 sm:p-4.5 rounded-card border transition-all cursor-pointer flex items-center justify-between gap-4 select-none ${
                  isSelected
                    ? 'border-accent bg-accent/5 ring-1 ring-accent'
                    : 'border-line-soft bg-white hover:border-line'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <span className="text-2xl shrink-0 mt-0.5">{addon.icon}</span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className={`text-base font-bold ${isSelected ? 'text-accent' : 'text-text'}`}>
                        {addon.name}
                      </h3>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-pill bg-surface text-text-2 border border-line-soft">
                        {addon.durationText}
                      </span>
                    </div>
                    <p className="text-xs text-text-2 mt-0.5 leading-relaxed">
                      {addon.tagline}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="block text-sm font-bold text-text tabular-nums">
                    {priceText}
                  </span>
                  <button
                    type="button"
                    className={`mt-1.5 px-3 py-1 rounded-pill text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-accent text-white'
                        : 'bg-surface text-text-2 border border-line hover:border-text hover:text-text'
                    }`}
                  >
                    {isSelected ? '✓ Added' : '+ Add'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
};
