import { FormEvent, useState } from 'react';
import { ArrowRight, Disc3, Play, Pause, Mail, ShieldCheck, Radio, Search, Shuffle } from 'lucide-react';
import { MixItem, MoodGenre, SCENE_CRATES, SceneCrate } from '../data/mixes';
import { CoverArtwork } from './CoverArtwork';

interface LandingPageProps {
  allMixes: MixItem[];
  featuredMix: MixItem;
  currentMix: MixItem;
  isPlaying: boolean;
  onEnterHub: (genre?: MoodGenre, search?: string, scene?: SceneCrate) => void;
  onSurpriseSpin: () => void;
  onPlayMix: (mix: MixItem) => void;
  onOpenDetail: (mix: MixItem) => void;
  onOpenSubmit: () => void;
  onOpenPolicy: () => void;
}

const SOUND_LANES: {
  label: string;
  genre: Exclude<MoodGenre, 'ALL'>;
  scene: SceneCrate;
  accent: string;
  copy: string;
}[] = [
  {
    label: 'ROOTS, DUB & REGGAE',
    genre: 'ALL' as unknown as Exclude<MoodGenre, 'ALL'>,
    scene: 'REGGAE & DUB',
    accent: 'bg-[#22C58B] text-[#121316]',
    copy: 'Channel One, Greensleeves Hi-Fi, Dub Hi-Fi, DJ Vadim, Real Roots Radio, and Studio One riddims.',
  },
  {
    label: 'HOUSE, AMAPIANO & CLUB',
    genre: 'ELECTRONIC',
    scene: 'AMAPIANO',
    accent: 'bg-[#2E6BFF] text-white',
    copy: 'Deep soulful house, Amapiano log-drums, Studio Monkey Shoulder, and live UK radio broadcasts.',
  },
  {
    label: 'HIP-HOP, SOUL & AFRO-JAZZ',
    genre: 'HIP-HOP / SOUL',
    scene: 'HIP-HOP & SOUL',
    accent: 'bg-[#F4C430] text-[#121316]',
    copy: 'Afro-jazz grooves, golden-era turntablism, R&B blends, and late-night soulful rotations.',
  },
  {
    label: 'SHATTA, CUMBIA & DANCEHALL',
    genre: 'CLUB / TECHNO',
    scene: 'SHATTA & DANCEHALL',
    accent: 'bg-[#FF5A36] text-[#121316]',
    copy: 'High-energy Shatta, 3-Step Amapiano, Cumbia party mixes, Salsa, Kompa, and festival riddims.',
  },
];

function getCrossGenreSpotlight(mixes: MixItem[]): MixItem[] {
  const preferredGenres: Exclude<MoodGenre, 'ALL'>[] = [
    'AMBIENT / DUB',
    'HIP-HOP / SOUL',
    'ELECTRONIC',
    'CLUB / TECHNO',
  ];

  const picked: MixItem[] = [];
  const usedIds = new Set<string>();

  for (const genre of preferredGenres) {
    const match = mixes.find((m) => m.genre === genre && !usedIds.has(m.id));
    if (match) {
      picked.push(match);
      usedIds.add(match.id);
    }
  }

  for (const mix of mixes) {
    if (picked.length >= 4) break;
    if (!usedIds.has(mix.id)) {
      picked.push(mix);
      usedIds.add(mix.id);
    }
  }

  return picked;
}

export function LandingPage({
  allMixes,
  featuredMix,
  currentMix,
  isPlaying,
  onEnterHub,
  onSurpriseSpin,
  onPlayMix,
  onOpenDetail,
  onOpenSubmit,
  onOpenPolicy,
}: LandingPageProps) {
  const [heroSearch, setHeroSearch] = useState('');
  const spotlightMixes = getCrossGenreSpotlight(allMixes);
  const uniqueLocationsCount = new Set(allMixes.map((m) => m.location)).size;
  const activeMixId = currentMix.id;
  const isFeaturedPlaying = activeMixId === featuredMix.id && isPlaying;

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    onEnterHub('ALL', heroSearch.trim(), 'ALL SCENES');
  };

  return (
    <div className="py-3 sm:py-10 space-y-10 sm:space-y-12">
      {/* 1. SWAGGY COMIC SPLASH HERO */}
      <section aria-labelledby="landing-hero-title">
        <div className="border-[3px] border-[#121316] bg-[#FFFDF7] shadow-[8px_8px_0px_#121316] overflow-hidden">
          {/* Top Zine Issue Header Strip */}
          <div className="bg-[#121316] text-[#FAF5E8] border-b-[3px] border-[#121316] px-4 sm:px-8 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-[0.08em]">
            <div className="flex items-center gap-2.5 text-[#F4C430]">
              <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>NAGA RADIO HUB · INDEPENDENT SELECTOR ZINE</span>
            </div>
            <span className="hidden sm:inline text-[#FAF5E8]/80 tabular-nums">
              {allMixes.length} CURATED SETS · OFFICIAL EMBEDS ONLY
            </span>
          </div>

          {/* Main 2-Column Hero Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Typography & CTA Column */}
            <div className="lg:col-span-7 p-4 sm:p-10 lg:p-12 flex flex-col justify-between gap-5 sm:gap-8 relative">
              <div className="space-y-3 sm:space-y-6">
                <div className="inline-block px-3 py-1 bg-[#F4C430] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#121316]">
                  WELCOME TO THE BOOTH
                </div>

                <h1
                  id="landing-hero-title"
                  className="font-display text-[28px] sm:text-5xl lg:text-[60px] font-extrabold uppercase tracking-[-0.03em] leading-[0.98] text-[#121316] text-balance"
                >
                  RAW SELECTORS.{' '}
                  <span className="inline-block bg-[#2E6BFF] text-white px-2.5 py-0.5 border-2 border-[#121316] shadow-[4px_4px_0px_#121316] my-1">
                    REAL CRATES.
                  </span>{' '}
                  ZERO ALGORITHMS.
                </h1>

                <p className="text-sm sm:text-lg leading-relaxed text-[#4B525C] max-w-2xl font-medium">
                  Naga Radio Hub is a colorful digital crate built for heads who still care about the blend. Spin hand-picked{' '}
                  <strong className="text-[#121316]">Mixcloud</strong> &amp;{' '}
                  <strong className="text-[#121316]">SoundCloud</strong> broadcasts spanning Roots Reggae, Dub, Amapiano, Shatta, Salsa, Cumbia, Soulful House, and Hip-Hop—straight from the DJs who pressed play.
                </p>
              </div>

              {/* Action Strip */}
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => onEnterHub('ALL')}
                    className="inline-flex items-center gap-2.5 px-5 py-3 sm:px-7 sm:py-4 bg-[#FF5A36] text-[#121316] border-[3px] border-[#121316] shadow-[5px_5px_0px_#121316] hover:bg-[#F4C430] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.04em] transition-all cursor-pointer min-h-[48px] whitespace-nowrap"
                  >
                    ENTER THE CRATES
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onPlayMix(featuredMix)}
                    className={`inline-flex items-center gap-2 px-5 py-4 border-[3px] border-[#121316] shadow-[4px_4px_0px_#121316] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-mono text-xs sm:text-sm font-bold uppercase tracking-[0.06em] transition-all cursor-pointer min-h-[48px] whitespace-nowrap ${
                      isFeaturedPlaying
                        ? 'bg-[#22C58B] text-[#121316]'
                        : 'bg-[#121316] text-[#F4C430] hover:bg-[#2E6BFF] hover:text-white'
                    }`}
                  >
                    {isFeaturedPlaying ? (
                      <>
                        <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                        PAUSE {featuredMix.episode}
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                        SPIN LATEST DROP
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onSurpriseSpin}
                    className="inline-flex items-center gap-2 px-5 py-4 bg-[#22C58B] text-[#121316] border-[3px] border-[#121316] shadow-[4px_4px_0px_#121316] hover:bg-[#F4C430] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-mono text-xs sm:text-sm font-bold uppercase tracking-[0.06em] transition-all cursor-pointer min-h-[48px] whitespace-nowrap"
                  >
                    <Shuffle className="w-4 h-4" aria-hidden="true" />
                    SURPRISE ME
                  </button>
                </div>

                {/* Search the Crates Directly from Landing */}
                <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
                  <div className="relative flex-1">
                    <Search
                      className="w-4 h-4 text-[#121316] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={heroSearch}
                      onChange={(e) => setHeroSearch(e.target.value)}
                      placeholder="Search DJ, Reggae, Amapiano, Shatta, Salsa..."
                      aria-label="Search mixes from the landing page"
                      className="w-full pl-10 pr-4 py-3 bg-white border-[2.5px] border-[#121316] shadow-[3px_3px_0px_#121316] text-sm font-medium text-[#121316] placeholder:text-[#7A838F] focus:bg-[#FAF5E8] focus:outline-none min-h-[44px]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-3 bg-[#F4C430] text-[#121316] border-[2.5px] border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#2E6BFF] hover:text-white font-mono text-xs font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                  >
                    SEARCH MIXES
                  </button>
                </form>

                {/* Factual Archive Coordinates */}
                <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono font-bold uppercase tracking-[0.06em] text-[#4B525C] tabular-nums">
                  <span className="text-[#121316]">{allMixes.length} INDEXED SHOWS</span>
                  <span aria-hidden="true">·</span>
                  <span>{uniqueLocationsCount}+ CITIES &amp; SOUNDSYSTEMS</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    POWERED BY{' '}
                    <a
                      href="https://nagaclub.de"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#121316] underline underline-offset-4 hover:text-[#2E6BFF]"
                    >
                      NAGACLUB.DE (NAGA APPAREL)
                    </a>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    DESIGNED BY{' '}
                    <a
                      href="https://nagacodex.cloud"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#121316] underline underline-offset-4 hover:text-[#FF5A36]"
                    >
                      NAGACODEX.CLOUD
                    </a>
                  </span>
                </div>
              </div>
            </div>

            {/* Right Swaggy Naga Emblem & Live Crate Stack */}
            <div className="lg:col-span-5 bg-[#F4C430] border-t-[3px] lg:border-t-0 lg:border-l-[3px] border-[#121316] p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute inset-0 comic-halftone-overlay opacity-50 pointer-events-none"
              />

              {/* Top Emblem Showcase */}
              <div className="relative z-10 flex items-center justify-between gap-4 bg-[#121316] text-[#FAF5E8] border-[3px] border-[#121316] shadow-[5px_5px_0px_#2E6BFF] p-4 sm:p-5">
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src="/assets/aistudio/naga-logo_5bd12d3d.png"
                    alt="Naga Radio Cobra Emblem"
                    className="w-16 h-16 sm:w-20 sm:h-20 object-contain object-top shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#F4C430]">
                      ON DECK RIGHT NOW
                    </p>
                    <p className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-tight text-white truncate">
                      {currentMix.djName}
                    </p>
                    <p className="text-xs text-[#FAF5E8]/80 truncate">{currentMix.title}</p>
                  </div>
                </div>
              </div>

              {/* Featured Sleeve Preview Card */}
              <div
                onClick={() => onOpenDetail(currentMix)}
                className="relative z-10 flex-1 min-h-[240px] border-[3px] border-[#121316] bg-[#121316] shadow-[5px_5px_0px_#121316] overflow-hidden cursor-pointer group flex flex-col"
              >
                <div className="relative flex-1 overflow-hidden">
                  <CoverArtwork
                    src={currentMix.coverArt}
                    cloudcastKey={currentMix.cloudcastKey}
                    alt={`${currentMix.title} by ${currentMix.djName}`}
                    title={currentMix.title}
                    djName={currentMix.djName}
                    episode={currentMix.episode}
                    fallbackHue={currentMix.coverFallbackHue}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="px-4 py-2.5 bg-[#FFFDF7] border-t-2 border-[#121316] flex items-center justify-between gap-3 text-xs font-mono font-bold uppercase tracking-[0.06em] text-[#121316]">
                  <span className="truncate">
                    {currentMix.episode} · {currentMix.genre}
                  </span>
                  <span className="text-[#2E6BFF] shrink-0">INSPECT SET ↗</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PICK YOUR FREQUENCY — GENRE LAUNCHPADS */}
      <section aria-labelledby="sound-lanes-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#2E6BFF]">
              01 · SELECT YOUR FREQUENCY
            </p>
            <h2
              id="sound-lanes-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#121316]"
            >
              JUMP STRAIGHT INTO THE SOUND
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onEnterHub('ALL', '', 'ALL SCENES')}
            className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-[#121316] underline underline-offset-4 hover:text-[#2E6BFF] cursor-pointer"
          >
            BROWSE ALL {allMixes.length} SETS →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SOUND_LANES.map((lane) => (
            <button
              key={lane.label}
              type="button"
              onClick={() => onEnterHub('ALL', '', lane.scene)}
              className="text-left border-[3px] border-[#121316] bg-[#FFFDF7] shadow-[5px_5px_0px_#121316] hover:-translate-y-1 hover:shadow-[7px_7px_0px_#121316] transition-all duration-150 flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className={`px-4 py-2.5 border-b-[3px] border-[#121316] font-mono text-[11px] font-bold uppercase tracking-[0.08em] ${lane.accent}`}>
                  {lane.scene}
                </div>
                <div className="p-5 space-y-2">
                  <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-[#121316] group-hover:text-[#2E6BFF] transition-colors">
                    {lane.label}
                  </h3>
                  <p className="text-sm text-[#4B525C] leading-relaxed">
                    {lane.copy}
                  </p>
                </div>
              </div>
              <div className="px-5 pb-4 pt-1 font-mono text-xs font-bold uppercase tracking-[0.06em] text-[#121316] flex items-center justify-between">
                <span>OPEN CRATE</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>

        {/* Dedicated Scene Crate Jump Row */}
        <div className="pt-1 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#4B525C] mr-1">
            SCENE CRATES:
          </span>
          {SCENE_CRATES.filter((s) => s !== 'ALL SCENES').map((scene) => (
            <button
              key={scene}
              type="button"
              onClick={() => onEnterHub('ALL', '', scene)}
              className="px-3 py-1.5 bg-white text-[#121316] border-2 border-[#121316] shadow-[2px_2px_0px_#121316] hover:bg-[#F4C430] font-mono text-[11px] font-bold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap min-h-[36px]"
            >
              {scene}
            </button>
          ))}
        </div>
      </section>

      {/* 3. FRESH OFF THE DECKS — QUICK PREVIEW */}
      <section aria-labelledby="fresh-decks-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#FF5A36]">
              02 · ACROSS THE CRATES
            </p>
            <h2
              id="fresh-decks-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#121316]"
            >
              REGGAE, SOUL, HOUSE &amp; LATIN SPOTLIGHT
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onEnterHub('ALL', '', 'ALL SCENES')}
            className="px-4 py-2.5 bg-[#121316] text-[#F4C430] border-2 border-[#121316] shadow-[3px_3px_0px_#2E6BFF] hover:bg-[#2E6BFF] hover:text-white font-mono text-xs font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer min-h-[40px]"
          >
            FULL ARCHIVE ({allMixes.length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {spotlightMixes.map((mix) => {
            const isThisPlaying = activeMixId === mix.id && isPlaying;
            return (
              <article
                key={mix.id}
                className="border-[3px] border-[#121316] bg-[#FFFDF7] shadow-[5px_5px_0px_#121316] flex flex-col justify-between"
              >
                <div>
                  <div
                    onClick={() => onOpenDetail(mix)}
                    className="relative aspect-[4/3] border-b-[3px] border-[#121316] bg-[#121316] overflow-hidden cursor-pointer group"
                  >
                    <CoverArtwork
                      src={mix.coverArt}
                      cloudcastKey={mix.cloudcastKey}
                      alt={`${mix.title} by ${mix.djName}`}
                      title={mix.title}
                      djName={mix.djName}
                      episode={mix.episode}
                      fallbackHue={mix.coverFallbackHue}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#4B525C] tabular-nums">
                      {mix.episode} · {mix.genre}
                    </p>
                    <h3 className="font-display text-base font-extrabold uppercase leading-snug text-[#121316] line-clamp-2">
                      {mix.title}
                    </h3>
                    <p className="text-xs font-bold text-[#2E6BFF]">{mix.djName}</p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPlayMix(mix)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 border-2 border-[#121316] font-mono text-xs font-bold uppercase tracking-[0.06em] cursor-pointer transition-colors min-h-[40px] ${
                      isThisPlaying
                        ? 'bg-[#22C58B] text-[#121316]'
                        : 'bg-[#F4C430] text-[#121316] hover:bg-[#FF5A36]'
                    }`}
                  >
                    {isThisPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        PAUSE
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        PLAY
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(mix)}
                    className="px-3 py-2 bg-white text-[#121316] border-2 border-[#121316] hover:bg-[#FAF5E8] font-mono text-xs font-bold uppercase min-h-[40px] cursor-pointer"
                  >
                    INFO
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. CREATOR MANIFESTO & SUBMISSION DESK */}
      <section aria-labelledby="creator-charter-heading">
        <div className="grid grid-cols-1 lg:grid-cols-12 border-[3px] border-[#121316] bg-[#FFFDF7] shadow-[7px_7px_0px_#121316]">
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#9333EA]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>03 · BUILT FOR DJS, BY CRATE DIGGERS</span>
            </div>
            <h2
              id="creator-charter-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#121316]"
            >
              OFFICIAL EMBEDS ONLY. FULL CREATOR CREDIT.
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#4B525C] max-w-2xl">
              Naga Radio Hub never rips, hosts, or claims ownership over any music or artwork. Every playback runs through Mixcloud&rsquo;s and SoundCloud&rsquo;s official widgets so play counts, track IDs, and royalties stay directly with the DJs and rightsholders.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenPolicy}
                className="px-4 py-2.5 bg-white text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FAF5E8] font-mono text-xs font-bold uppercase tracking-[0.06em] cursor-pointer min-h-[40px]"
              >
                READ COPYRIGHT POLICY
              </button>
              <a
                href="mailto:maurice@nagacodex.cloud?subject=Naga%20Radio%20Hub%20Contact"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FAF5E8] font-mono text-xs font-bold tracking-[0.02em] min-h-[40px]"
              >
                <Mail className="w-3.5 h-3.5 text-[#2E6BFF]" aria-hidden="true" />
                maurice@nagacodex.cloud
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#2E6BFF] text-white border-t-[3px] lg:border-t-0 lg:border-l-[3px] border-[#121316] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#F4C430]">
                <Disc3 className="w-4 h-4" aria-hidden="true" />
                <span>GOT A HEATER ON DECK?</span>
              </div>
              <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight">
                SEND YOUR MIX TO THE ROTATION
              </h3>
              <p className="text-sm text-white/90 leading-relaxed">
                DJs, sound systems, and independent radio hosts can submit a public Mixcloud or SoundCloud link directly through the desk or email{' '}
                <a href="mailto:maurice@nagacodex.cloud" className="underline font-bold text-[#F4C430]">
                  maurice@nagacodex.cloud
                </a>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenSubmit}
                className="px-5 py-3 bg-[#F4C430] text-[#121316] border-2 border-[#121316] shadow-[4px_4px_0px_#121316] hover:bg-[#FF5A36] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.05em] transition-all cursor-pointer min-h-[44px]"
              >
                SUBMIT A MIX ↗
              </button>
              <button
                type="button"
                onClick={() => onEnterHub('ALL')}
                className="px-4 py-3 bg-[#121316] text-white border-2 border-[#121316] shadow-[4px_4px_0px_#F4C430] hover:bg-white hover:text-[#121316] font-mono text-xs font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer min-h-[44px]"
              >
                OPEN FULL HUB
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
