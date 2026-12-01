import React from 'react';
import {
  Sparkles,
  UserCheck,
  Headphones,
  Lock,
  ShieldCheck,
  PhoneCall,
} from 'lucide-react';
import { SITE_CONFIG, getWhatsAppLink } from '../../config/site';

const WHY_US_PILLARS = [
  {
    icon: Sparkles,
    title: 'Clean, inspected private cars',
    description:
      'Sanitized, comfortable vehicles verified before departure — reserved exclusively for your group with zero seat-sharing.',
  },
  {
    icon: UserCheck,
    title: 'Experienced mountain drivers',
    description:
      'Skilled local chauffeurs experienced on Himachal and Uttarakhand steep climbs, hairpin bends, and weather advisories.',
  },
  {
    icon: Lock,
    title: 'Fixed all-inclusive price',
    description:
      'Your total fare is finalized upfront before confirmation — no post-trip per-km shock or surprise surge multipliers.',
  },
  {
    icon: ShieldCheck,
    title: 'Zero hidden charges',
    description:
      'Driver allowance, overnight driver stay, highway tolls, hill green taxes, and GST covered inside your quotation.',
  },
  {
    icon: Headphones,
    title: '24/7 support on your route',
    description:
      'Human trip coordinators reachable from departure until drop-off to resolve delays, weather reroutes, or stop adjustments.',
  },
];

export const CabWhyChooseUs: React.FC = () => {
  return (
    <section className="section bg-bg">
      <div className="container-page space-y-10">
        <div className="max-w-2xl">
          <span className="text-xs font-bold text-accent uppercase tracking-wider block mb-2">
            Built for Peace of Mind
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-text">
            Why families & groups choose AadiYatra Cabs
          </h2>
          <p className="mt-2 text-secondary">
            Most outstation cab stress happens over hidden toll demands and unverified drivers. We eliminate both upfront.
          </p>
        </div>

        {/* 5 Core Trust Pillars + Dedicated Highlighted "If asked by driver, call us" Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {WHY_US_PILLARS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="rounded-card border border-line-soft bg-surface p-6 flex flex-col gap-3.5"
              >
                <div className="w-11 h-11 rounded-input bg-white border border-line-soft text-accent flex items-center justify-center shadow-sh-1">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-text">{item.title}</h3>
                <p className="text-sm text-text-2 leading-relaxed">{item.description}</p>
              </div>
            );
          })}

          {/* Standout Card 6: Direct "If asked by driver, call us" Protection */}
          <div className="rounded-card border-2 border-accent bg-accent text-white p-6 flex flex-col justify-between gap-4 shadow-sh-2">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-input bg-white/15 text-white flex items-center justify-center">
                <PhoneCall className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">
                If asked by driver for extra cash — call us
              </h3>
              <p className="text-sm text-white/90 leading-relaxed">
                Never pay extra or argue mid-trip over tolls, state entry taxes, or driver allowance included in your confirmed quote. Call us on the spot and our ops team handles it directly.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <a
                href={`tel:${SITE_CONFIG.displayPhone.replace(/\s+/g, '')}`}
                className="min-h-[44px] px-4 rounded-btn bg-white text-text font-semibold text-sm inline-flex items-center gap-2 hover:bg-surface transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-accent" />
                <span>{SITE_CONFIG.displayPhone}</span>
              </a>
              <a
                href={getWhatsAppLink('Hi AadiYatra, I need urgent help regarding my cab quotation or driver.')}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 rounded-btn border border-white/40 text-white font-semibold text-sm inline-flex items-center hover:bg-white/10 transition-colors"
              >
                WhatsApp Support
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
