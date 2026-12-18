import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useRouter } from '../../contexts/RouterContext';
import { AppRoute } from '../../types';
import { VerificationLabel } from '../common/CommonUi';

interface ProcessStepItem {
  number: string;
  title: string;
  description: string;
  actionLabel: string;
  to: AppRoute;
  variant: 'red-left' | 'black-right';
}

const PROCESS_STEPS: ProcessStepItem[] = [
  {
    number: '01',
    title: 'Explore',
    description:
      'Understand the situation through the interactive map and available public information.',
    actionLabel: 'Open Situation Map',
    to: '/peta',
    variant: 'red-left',
  },
  {
    number: '02',
    title: 'Understand',
    description:
      'Read contextual Situation Briefs and review relevant community reports.',
    actionLabel: 'Read Situation Briefs',
    to: '/ringkasan',
    variant: 'black-right',
  },
  {
    number: '03',
    title: 'Navigate',
    description:
      'Explore available route alternatives and public facilities based on reported information.',
    actionLabel: 'Check Routes & Facilities',
    to: '/rute',
    variant: 'red-left',
  },
];

const TRANSPARENCY_PRINCIPLES = [
  {
    num: '01',
    title: 'Show the source of information',
    detail:
      'Every curated brief and update attributes its reference source so readers know where public information originates.',
  },
  {
    num: '02',
    title: 'Display the latest update time',
    detail:
      'Timestamps are displayed clearly in local WIB time so you can judge how recent each update or field report is.',
  },
  {
    num: '03',
    title: 'Distinguish curated context from community reports',
    detail:
      'Structured Situation Briefs and community-submitted observations are kept clearly separated rather than blended together.',
  },
  {
    num: '04',
    title: 'Clearly display verification and information status',
    detail:
      'Every report carries an explicit status label—Verified, Pending Verification, Rejected, or Expired—without ambiguity.',
  },
  {
    num: '05',
    title: 'Avoid presenting unverified or outdated info as confirmed fact',
    detail:
      'Pending, rejected, or expired observations are never elevated into confirmed road closures or verified facility statuses.',
  },
];

export function LandingSectionsBottom() {
  const { navigate } = useRouter();

  return (
    <>
      {/* SECTION 4 — HOW IT WORKS (STAGGERED RED / BLACK PROCESS BANDS) */}
      <section id="how-it-works" className="bg-[#FFFFFF] pt-2 pb-16 sm:pb-20 lg:pb-24 scroll-mt-4">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-[#171717] sm:text-4xl">
            How It <span className="text-[#E60012]">Works</span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-relaxed text-[#595959]">
            Three independent ways to use InfoRaya—enter through the map, context briefs, or route
            and facility access whenever you need it.
          </p>
        </div>

        <div className="mt-10 space-y-4 sm:mt-14 lg:space-y-0">
          {PROCESS_STEPS.map((step) => {
            const isRight = step.variant === 'black-right';
            return (
              <div
                key={step.number}
                className={`w-full ${
                  isRight
                    ? 'bg-[#171717] text-white lg:ml-auto lg:w-[54%]'
                    : 'bg-[#E60012] text-white lg:w-[54%]'
                }`}
              >
                <div
                  className={`flex items-start gap-5 px-5 py-8 sm:items-center sm:gap-7 sm:px-10 sm:py-10 ${
                    isRight
                      ? 'lg:pl-12 lg:pr-[max(2rem,calc((100vw-1280px)/2+2rem))]'
                      : 'lg:pl-[max(2rem,calc((100vw-1280px)/2+2rem))] lg:pr-12'
                  }`}
                >
                  <span className="font-mono text-4xl font-extrabold leading-none tracking-tight text-white tabular-nums sm:text-5xl lg:text-6xl shrink-0">
                    {step.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 max-w-md text-xs leading-relaxed text-white/90 sm:text-sm">
                      {step.description}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(step.to)}
                      className="mt-3.5 inline-flex items-center gap-1 text-xs font-bold text-white underline decoration-white/60 underline-offset-4 hover:decoration-white transition-colors"
                    >
                      <span>{step.actionLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 5 — INFORMATION YOU CAN UNDERSTAND AND EVALUATE */}
      <section
        id="transparency"
        className="border-t border-[#E2E2E2] bg-[#F3F3F3] py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Left Editorial Statement + Status Reference */}
            <div className="lg:col-span-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#E60012]">
                Information Transparency
              </p>
              <h2 className="mt-3 text-3xl font-extrabold leading-[1.12] tracking-tight text-[#171717] sm:text-4xl">
                Information Matters.{' '}
                <span className="block">
                  <span className="text-[#E60012]">Context</span> Matters More.
                </span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#595959] sm:text-[15px]">
                Public situations evolve quickly, and unclear claims create unnecessary confusion.
                InfoRaya is built so you can evaluate where information comes from, when it was
                updated, and whether it has been reviewed before making decisions.
              </p>

              {/* Verification Status Key */}
              <div className="mt-7 rounded-lg border border-[#E2E2E2] bg-[#FFFFFF] p-4 sm:p-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                  Status Labels Used Across InfoRaya
                </p>
                <div className="mt-3.5 grid grid-cols-2 gap-3 text-xs">
                  <VerificationLabel status="verified" />
                  <VerificationLabel status="pending" />
                  <VerificationLabel status="rejected" />
                  <VerificationLabel status="expired" />
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[#595959]">
                <strong className="font-semibold text-[#171717]">Prototype Transparency:</strong>{' '}
                Scenario records displayed in this interactive preview are simulated Jakarta civic
                data for product demonstration and do not represent live operational feeds.
              </p>
            </div>

            {/* Right Editorial Specification List */}
            <div className="lg:col-span-7">
              <ol className="divide-y divide-[#D9D9D9] border-y border-[#D9D9D9]">
                {TRANSPARENCY_PRINCIPLES.map((item) => (
                  <li key={item.num} className="flex items-start gap-4 py-5 sm:gap-6 sm:py-6">
                    <span className="font-mono text-xs font-bold text-[#E60012] tabular-nums pt-1 shrink-0">
                      {item.num}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-[#171717]">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#595959]">{item.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6 — FINAL FULL-WIDTH BLACK CTA */}
      <section className="bg-[#171717] py-20 text-white sm:py-24 lg:py-28">
        <div className="mx-auto max-w-[920px] px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold leading-[1.1] tracking-[-0.025em] text-white sm:text-5xl lg:text-[54px]">
            Stay <span className="text-[#E60012]">Informed.</span> Stay{' '}
            <span className="text-[#E60012]">Aware.</span>
            <span className="block">Stay Connected.</span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base">
            Understand public situations and access relevant information with InfoRaya.
          </p>

          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => navigate('/beranda')}
              className="inline-flex items-center gap-2 rounded-md bg-[#E60012] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#B8000E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717]"
            >
              <span>Explore the Platform</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
