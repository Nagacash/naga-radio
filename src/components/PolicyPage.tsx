import { ArrowLeft, ShieldAlert, Radio, ExternalLink, Scale } from 'lucide-react';

interface PolicyPageProps {
  onBack: () => void;
  onOpenSubmit: () => void;
}

export function PolicyPage({ onBack, onOpenSubmit }: PolicyPageProps) {
  return (
    <section aria-labelledby="policy-page-title" className="py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#F4C430] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-mono text-xs font-bold uppercase tracking-[0.06em] transition-all cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          BACK TO MIX ARCHIVE
        </button>

        <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#4B525C]">
          NAGA RADIO HUB · LEGAL &amp; CURATION CHARTER
        </span>
      </div>

      <div className="border-[3px] border-[#121316] bg-[#FFFDF7] shadow-[7px_7px_0px_#121316]">
        {/* Header Banner */}
        <div className="bg-[#121316] text-[#FAF5E8] border-b-[3px] border-[#121316] px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-[0.08em] text-[#F4C430]">
              <Scale className="w-4 h-4" aria-hidden="true" />
              COPYRIGHT, ATTRIBUTION &amp; DJ RESPONSIBILITY POLICY
            </div>
            <h1
              id="policy-page-title"
              className="font-display text-2xl sm:text-4xl font-extrabold uppercase tracking-[-0.02em] text-white"
            >
              NO OWNERSHIP · EMBEDS ONLY · CREATOR FIRST
            </h1>
          </div>

          <img
            src="/assets/aistudio/naga-logo_5bd12d3d.png"
            alt="Naga Radio Emblem"
            className="w-16 h-16 object-contain object-top shrink-0"
          />
        </div>

        {/* Policy Clauses */}
        <div className="p-6 sm:p-8 lg:p-10 space-y-6">
          {/* Primary Disclaimer Box */}
          <div className="bg-[#F4C430] border-2 border-[#121316] p-5 sm:p-6 shadow-[4px_4px_0px_#121316] flex items-start gap-4">
            <ShieldAlert className="w-6 h-6 text-[#121316] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-extrabold uppercase tracking-tight text-[#121316]">
                1. Zero Copyright Ownership &amp; No Audio Hosting
              </h2>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#121316] font-medium">
                <strong>Naga Radio Hub does not own, claim copyright over, host, store, copy, rip, re-encode, or monetize any music, DJ sets, samples, or cover artwork shown on this website.</strong> All audio streams, track copyrights, master recordings, and publishing rights remain 100% the property of their respective artists, record labels, DJs, and rightsholders.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="bg-white border-2 border-[#121316] p-5 shadow-[4px_4px_0px_#2E6BFF] space-y-2.5">
              <span className="inline-block px-2 py-0.5 bg-[#2E6BFF] text-white font-mono text-[11px] font-bold uppercase tracking-[0.06em]">
                CLAUSE 02
              </span>
              <h3 className="font-display text-lg font-extrabold uppercase text-[#121316]">
                All DJs &amp; Uploaders Are Solely Responsible
              </h3>
              <p className="text-sm leading-relaxed text-[#4B525C]">
                Every DJ, selector, radio show host, and uploader featured or submitting links to Naga Radio Hub is <strong className="text-[#121316]">solely responsible</strong> for the content, track selection, clearances, metadata, and artwork uploaded to their third-party Mixcloud or SoundCloud account. Naga Radio Hub acts strictly as a discovery hub linking to public embeds.
              </p>
            </article>

            <article className="bg-white border-2 border-[#121316] p-5 shadow-[4px_4px_0px_#FF5A36] space-y-2.5">
              <span className="inline-block px-2 py-0.5 bg-[#FF5A36] text-[#121316] font-mono text-[11px] font-bold uppercase tracking-[0.06em]">
                CLAUSE 03
              </span>
              <h3 className="font-display text-lg font-extrabold uppercase text-[#121316]">
                Official Embedded Widgets Only
              </h3>
              <p className="text-sm leading-relaxed text-[#4B525C]">
                Playback operates exclusively through official <strong className="text-[#121316]">Mixcloud</strong> (and <strong className="text-[#121316]">SoundCloud</strong>) widget iframes and official APIs. All streaming, play counts, royalty reporting, and platform licensing remain directly inside Mixcloud&rsquo;s licensed infrastructure with their visible widget and outbound links unobstructed.
              </p>
            </article>

            <article className="bg-white border-2 border-[#121316] p-5 shadow-[4px_4px_0px_#22C58B] space-y-2.5">
              <span className="inline-block px-2 py-0.5 bg-[#22C58B] text-[#121316] font-mono text-[11px] font-bold uppercase tracking-[0.06em]">
                CLAUSE 04
              </span>
              <h3 className="font-display text-lg font-extrabold uppercase text-[#121316]">
                Full DJ Credit &amp; Outbound Attribution
              </h3>
              <p className="text-sm leading-relaxed text-[#4B525C]">
                Every curated set prominently credits the original DJ/creator, displays their show artwork directly from their Mixcloud profile, and provides direct external links back to their original Mixcloud page so listeners can follow, support, and discover their catalog.
              </p>
            </article>

            <article className="bg-white border-2 border-[#121316] p-5 shadow-[4px_4px_0px_#9333EA] space-y-2.5">
              <span className="inline-block px-2 py-0.5 bg-[#9333EA] text-white font-mono text-[11px] font-bold uppercase tracking-[0.06em]">
                CLAUSE 05
              </span>
              <h3 className="font-display text-lg font-extrabold uppercase text-[#121316]">
                Submissions &amp; Immediate Removal Requests
              </h3>
              <p className="text-sm leading-relaxed text-[#4B525C]">
                By submitting a mix URL, the DJ confirms they have authority to share the public embed and accept full responsibility for the underlying audio. Any DJ, label, or copyright owner who wants an embedded mix removed from Naga Radio Hub—or wants to send a set directly—can contact{' '}
                <a
                  href="mailto:maurice@nagacodex.cloud?subject=Naga%20Radio%20Hub%20Rights%20%2F%20Mix%20Inquiry"
                  className="font-bold text-[#2E6BFF] underline"
                >
                  maurice@nagacodex.cloud
                </a>{' '}
                for immediate delisting (removing/unlisting a show on Mixcloud also disables its embed instantly).
              </p>
            </article>
          </div>

          {/* Bottom Action Strip */}
          <div className="pt-4 border-t-2 border-[#121316]/15 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold uppercase tracking-[0.06em] text-[#4B525C]">
              <Radio className="w-4 h-4 text-[#FF5A36]" aria-hidden="true" />
              <span>NAGA RADIO HUB · CONTACT:</span>
              <a
                href="mailto:maurice@nagacodex.cloud"
                className="text-[#121316] underline hover:text-[#2E6BFF] normal-case"
              >
                maurice@nagacodex.cloud
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="mailto:maurice@nagacodex.cloud?subject=Naga%20Radio%20Hub%20Contact"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FAF5E8] font-mono text-xs font-bold uppercase tracking-[0.05em]"
              >
                EMAIL DESK
              </a>

              <a
                href="https://www.mixcloud.com/terms/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FAF5E8] font-mono text-xs font-bold uppercase tracking-[0.05em]"
              >
                MIXCLOUD TERMS <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={onOpenSubmit}
                className="px-4 py-2.5 bg-[#F4C430] text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FF5A36] font-display text-xs font-extrabold uppercase tracking-[0.05em] cursor-pointer"
              >
                SUBMIT A MIX
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
