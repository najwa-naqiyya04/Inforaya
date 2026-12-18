import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  FileText,
  Map as MapIcon,
  MessageSquareText,
  Route as RouteIcon,
} from 'lucide-react';
import { useRouter } from '../../contexts/RouterContext';
import { EDITORIAL_IMAGES } from '../../data/mockData';
import { AppRoute } from '../../types';

interface FeatureBlockItem {
  title: string;
  description: string;
  to: AppRoute;
  icon: React.ComponentType<{ className?: string }>;
}

const LEFT_BLACK_FEATURES: FeatureBlockItem[] = [
  {
    title: 'Situation Briefs',
    description:
      'Understand the background, public aspirations, developments, and reported impacts through curated summaries.',
    to: '/ringkasan',
    icon: FileText,
  },
  {
    title: 'Alternative Routes',
    description:
      'Explore available route alternatives while considering reported affected areas.',
    to: '/rute',
    icon: RouteIcon,
  },
];

const RIGHT_RED_FEATURES: FeatureBlockItem[] = [
  {
    title: 'Situation Map',
    description:
      'Explore public action locations, reported affected areas, and relevant map information.',
    to: '/peta',
    icon: MapIcon,
  },
  {
    title: 'Community Reports',
    description:
      'Submit structured observations from the surrounding environment.',
    to: '/komunitas',
    icon: MessageSquareText,
  },
  {
    title: 'Public Facilities',
    description:
      'Find relevant public facilities and view their reported operational or accessibility status when available.',
    to: '/fasilitas',
    icon: Building2,
  },
];

export function LandingSectionsTop() {
  const { navigate } = useRouter();

  return (
    <>
      {/* SECTION 1 — FULL-WIDTH PHOTOGRAPHIC HERO */}
      <section
        id="hero"
        className="relative flex min-h-[540px] sm:min-h-[600px] lg:min-h-[660px] items-end overflow-hidden bg-[#171717]"
      >
        <img
          src={EDITORIAL_IMAGES.heroJakarta}
          alt="Public civic corridor in central Jakarta representing urban mobility and public spaces"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* High-contrast neutral dark scrims for crisp white typography and overlaid header legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#171717]/80 via-[#171717]/45 to-[#171717]/90"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#171717]/75 via-[#171717]/35 to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 pt-28 pb-14 sm:px-6 sm:pt-32 sm:pb-16 lg:px-8 lg:pb-20">
          <div className="max-w-3xl">
            <h1 className="text-[clamp(2rem,4.6vw,3.85rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-white">
              Understand the Situation.
              <span className="block">Know the Impact.</span>
              <span className="block">Plan Your Next Move.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-neutral-200 sm:text-base lg:text-[17px]">
              Get contextual information about public actions, understand their impact on
              surrounding areas, and find relevant public access information through one platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/beranda')}
                className="inline-flex items-center gap-2 rounded-md bg-[#E60012] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#B8000E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717]"
              >
                <span>Explore InfoRaya</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — GET TO KNOW INFORAYA */}
      <section id="about" className="bg-[#FFFFFF] py-16 sm:py-20 lg:py-24 scroll-mt-4">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-[#171717] sm:text-4xl">
            Get to <span className="text-[#E60012]">Know</span> InfoRaya
          </h2>

          <div className="relative mt-10 sm:mt-14">
            {/* Editorial civic photo: stacked above on mobile/tablet, overlapping left edge on desktop */}
            <div className="mb-5 overflow-hidden rounded-xl bg-[#F3F3F3] shadow-md lg:absolute lg:left-0 lg:top-1/2 lg:z-10 lg:mb-0 lg:w-[46%] lg:-translate-y-1/2 lg:shadow-lg">
              <img
                src={EDITORIAL_IMAGES.problemTraffic}
                alt="Pedestrians and public transit navigating a central Jakarta civic intersection"
                loading="lazy"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            {/* Thin red-outlined editorial card on right */}
            <div className="rounded-xl border border-[#E60012] bg-[#FFFFFF] p-6 sm:p-8 lg:ml-[18%] lg:py-11 lg:pl-[37%] lg:pr-10">
              <h3 className="text-lg font-extrabold leading-snug text-[#171717] sm:text-xl">
                Connecting civic context, community observations, and public access in one calm reference.
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-[#595959] sm:text-[15px]">
                InfoRaya is a Civic Awareness &amp; Public Access Platform designed to help people
                understand ongoing public actions and navigate surrounding areas with clarity. It
                organizes curated situation summaries, reported road disruptions, alternative
                corridors, and public facility information in a neutral editorial structure.
              </p>
              <p className="mt-3.5 text-sm leading-relaxed text-[#595959] sm:text-[15px]">
                Instead of sorting through fragmented social feeds, residents can see the context
                behind public events, review structured community field observations alongside clear
                verification statuses, and plan everyday travel with transparent source attribution.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — WHAT WE OFFER */}
      <section id="features" className="bg-[#FFFFFF] pt-2 pb-16 sm:pb-20 lg:pb-24 scroll-mt-4">
        <div className="mx-auto max-w-[1060px] px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-[#171717] sm:text-4xl">
            What We <span className="text-[#E60012]">Offer</span>
          </h2>

          {/* Mobile & Tablet (< lg): Alternating Red / Black priority cadence */}
          <div className="mt-10 space-y-4 sm:mt-12 lg:hidden">
            {[
              { ...RIGHT_RED_FEATURES[0], tone: 'red' as const },
              { ...LEFT_BLACK_FEATURES[0], tone: 'black' as const },
              { ...RIGHT_RED_FEATURES[1], tone: 'red' as const },
              { ...LEFT_BLACK_FEATURES[1], tone: 'black' as const },
              { ...RIGHT_RED_FEATURES[2], tone: 'red' as const },
            ].map((feature) => {
              const Icon = feature.icon;
              const isRed = feature.tone === 'red';
              return (
                <button
                  key={`mobile-${feature.title}`}
                  type="button"
                  onClick={() => navigate(feature.to)}
                  className={`group flex w-full items-start gap-4 rounded-xl p-5 text-left text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:items-center sm:gap-5 sm:p-6 ${
                    isRed
                      ? 'bg-[#E60012] hover:bg-[#C80010] focus-visible:ring-[#171717]'
                      : 'bg-[#171717] hover:bg-[#0A0A0A] focus-visible:ring-[#E60012]'
                  }`}
                >
                  <span
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF] sm:h-16 sm:w-16 ${
                      isRed ? 'text-[#E60012]' : 'text-[#171717]'
                    }`}
                  >
                    <Icon className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-base font-extrabold leading-tight text-white sm:text-lg">
                        {feature.title}
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-white/80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                        aria-hidden="true"
                      />
                    </span>
                    <span
                      className={`mt-1.5 block text-xs leading-relaxed sm:text-sm ${
                        isRed ? 'text-white/90' : 'text-neutral-300'
                      }`}
                    >
                      {feature.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop (>= lg): Staggered asymmetric 2-column layout (2 black left offset down + 3 red right) */}
          <div className="mt-14 hidden lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
            {/* Left column — 2 Black Blocks (vertically offset on desktop to mirror reference composition) */}
            <div className="pt-16 space-y-8">
              {LEFT_BLACK_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <button
                    key={feature.title}
                    type="button"
                    onClick={() => navigate(feature.to)}
                    className="group flex w-full items-center gap-5 rounded-xl bg-[#171717] p-6 text-left text-white transition-colors hover:bg-[#0A0A0A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E60012] focus-visible:ring-offset-2"
                  >
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF] text-[#171717]">
                      <Icon className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-lg font-extrabold leading-tight text-white">
                          {feature.title}
                        </span>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 text-white/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="mt-1.5 block text-sm leading-relaxed text-neutral-300">
                        {feature.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right column — 3 Red Blocks */}
            <div className="space-y-8">
              {RIGHT_RED_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <button
                    key={feature.title}
                    type="button"
                    onClick={() => navigate(feature.to)}
                    className="group flex w-full items-center gap-5 rounded-xl bg-[#E60012] p-6 text-left text-white transition-colors hover:bg-[#C80010] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2"
                  >
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF] text-[#E60012]">
                      <Icon className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-lg font-extrabold leading-tight text-white">
                          {feature.title}
                        </span>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 text-white/80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="mt-1.5 block text-sm leading-relaxed text-white/90">
                        {feature.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
