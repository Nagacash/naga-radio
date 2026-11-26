import { Play, Pause, ArrowUpRight, RotateCcw, Search, X, Shuffle } from 'lucide-react';
import {
  MixItem,
  MOOD_GENRES,
  MoodGenre,
  SCENE_CRATES,
  SceneCrate,
  ShelfSection,
} from '../data/mixes';
import { CoverArtwork } from './CoverArtwork';

interface MixGridProps {
  mixes: MixItem[];
  selectedGenre: MoodGenre;
  onSelectGenre: (genre: MoodGenre) => void;
  selectedScene: SceneCrate;
  onSelectScene: (scene: SceneCrate) => void;
  activeShelf: ShelfSection;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSurpriseSpin: () => void;
  onResetFilters: () => void;
  activeMixId: string | null;
  isPlaying: boolean;
  onPlayMix: (mix: MixItem) => void;
  onOpenDetail: (mix: MixItem) => void;
}

const CARD_ACCENTS = [
  { bg: 'bg-[#F4C430]', text: 'text-[#121316]', subtext: 'text-[#121316]/80' },
  { bg: 'bg-[#2E6BFF]', text: 'text-white', subtext: 'text-white/85' },
  { bg: 'bg-[#FF5A36]', text: 'text-[#121316]', subtext: 'text-[#121316]/80' },
  { bg: 'bg-[#22C58B]', text: 'text-[#121316]', subtext: 'text-[#121316]/80' },
  { bg: 'bg-[#A855F7]', text: 'text-white', subtext: 'text-white/85' },
  { bg: 'bg-[#EC4899]', text: 'text-white', subtext: 'text-white/85' },
];

const GENRE_TAB_COLORS: Record<MoodGenre, string> = {
  ALL: 'bg-[#F4C430] text-[#121316]',
  ELECTRONIC: 'bg-[#2E6BFF] text-white',
  'AMBIENT / DUB': 'bg-[#22C58B] text-[#121316]',
  'HIP-HOP / SOUL': 'bg-[#FF5A36] text-[#121316]',
  'CLUB / TECHNO': 'bg-[#A855F7] text-white',
  'LATE NIGHT': 'bg-[#121316] text-[#F4C430]',
};

const SCENE_TAB_COLORS: Record<SceneCrate, string> = {
  'ALL SCENES': 'bg-[#121316] text-[#F4C430]',
  'REGGAE & DUB': 'bg-[#22C58B] text-[#121316]',
  AMAPIANO: 'bg-[#F4C430] text-[#121316]',
  'SHATTA & DANCEHALL': 'bg-[#FF5A36] text-[#121316]',
  'SALSA, CUMBIA & KOMPA': 'bg-[#EC4899] text-white',
  'HIP-HOP & SOUL': 'bg-[#2E6BFF] text-white',
  'HOUSE & UK CLUB': 'bg-[#9333EA] text-white',
};

export function MixGrid({
  mixes,
  selectedGenre,
  onSelectGenre,
  selectedScene,
  onSelectScene,
  activeShelf,
  searchQuery,
  onSearchChange,
  onSurpriseSpin,
  onResetFilters,
  activeMixId,
  isPlaying,
  onPlayMix,
  onOpenDetail,
}: MixGridProps) {
  const hasActiveFilters =
    selectedGenre !== 'ALL' ||
    selectedScene !== 'ALL SCENES' ||
    activeShelf !== 'ALL SETS' ||
    searchQuery.trim().length > 0;

  return (
    <section id="mixes-grid" aria-labelledby="discovery-shelf-heading" className="py-6 sm:py-8">
      {/* Shelf Header & Colorful Comic Mood Tabs */}
      <div className="flex flex-col gap-4 pb-6 border-b-[3px] border-[#121316]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <h2
              id="discovery-shelf-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.02em] text-[#121316]"
            >
              {activeShelf === 'ALL SETS' ? 'CURATED MIX ARCHIVE' : activeShelf}
            </h2>
            <span className="text-xs font-mono font-bold uppercase tracking-[0.08em] text-[#4B525C] tabular-nums">
              {String(mixes.length).padStart(2, '0')} {mixes.length === 1 ? 'ISSUE' : 'ISSUES'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {/* Search Box */}
            <div className="relative w-full sm:w-64 lg:w-72 sm:flex-1">
              <Search
                className="w-4 h-4 text-[#121316] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search DJ, title, genre, city..."
                aria-label="Search mixes by DJ, title, genre, tag, or city"
                className="w-full pl-9 pr-9 py-2 bg-white border-2 border-[#121316] shadow-[3px_3px_0px_#121316] text-sm font-medium text-[#121316] placeholder:text-[#7A838F] focus:bg-[#FFFDF7] focus:outline-none min-h-[40px]"
              />
              {searchQuery.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search query"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#121316] hover:text-[#FF5A36] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Surprise Me Random Spin Button */}
            <button
              type="button"
              onClick={onSurpriseSpin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2E6BFF] text-white border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FF5A36] hover:text-[#121316] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-mono font-bold uppercase tracking-[0.06em] transition-all cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              SURPRISE ME
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border-2 border-[#121316] shadow-[2px_2px_0px_#121316] text-xs font-mono font-bold uppercase tracking-[0.06em] text-[#121316] hover:bg-[#F4C430] transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                RESET
              </button>
            )}
          </div>
        </div>

        {/* Mood / Genre Segmented Filter Bar */}
        <div className="space-y-2.5">
          <div
            role="tablist"
            aria-label="Filter mixes by mood or genre"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#4B525C] mr-1">
              MOODS:
            </span>
            {MOOD_GENRES.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectGenre(genre)}
                  className={`px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-[0.05em] border-2 border-[#121316] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                    active
                      ? `${GENRE_TAB_COLORS[genre]} shadow-[3px_3px_0px_#121316] -translate-x-[1px] -translate-y-[1px]`
                      : 'bg-white text-[#121316] hover:bg-[#FAF5E8]'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>

          {/* Dedicated Scene Crate Buttons */}
          <div
            role="tablist"
            aria-label="Filter mixes by scene crate"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#4B525C] mr-1">
              SCENES:
            </span>
            {SCENE_CRATES.map((scene) => {
              const active = selectedScene === scene;
              return (
                <button
                  key={scene}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectScene(scene)}
                  className={`px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-[0.05em] border-2 border-[#121316] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                    active
                      ? `${SCENE_TAB_COLORS[scene]} shadow-[3px_3px_0px_#121316] -translate-x-[1px] -translate-y-[1px]`
                      : 'bg-[#FFFDF7] text-[#121316] hover:bg-[#FAF5E8]'
                  }`}
                >
                  {scene}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {mixes.length === 0 ? (
        <div className="mt-8 border-[3px] border-[#121316] bg-white shadow-[6px_6px_0px_#121316] p-12 text-center space-y-4">
          <p className="font-display text-xl font-extrabold uppercase tracking-tight text-[#121316]">
            {searchQuery.trim()
              ? `No mixes found for “${searchQuery.trim()}”`
              : 'No mixes match this shelf, mood, and scene filter'}
          </p>
          <p className="text-sm text-[#4B525C] max-w-md mx-auto">
            Clear your search query or active mood/scene filter to browse the full Naga Radio rotation.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F4C430] text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] font-mono text-xs font-bold uppercase tracking-[0.06em] cursor-pointer min-h-[40px]"
          >
            SHOW ALL SETS
          </button>
        </div>
      ) : (
        /* 3-Column Comic Panel Grid */
        <div className="mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {mixes.map((mix, index) => {
            const isLoaded = activeMixId === mix.id;
            const isCurrentlyPlaying = isLoaded && isPlaying;
            const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];

            return (
              <article
                key={mix.id}
                className={`group flex flex-col bg-white border-[2.5px] border-[#121316] transition-all duration-150 ${
                  isLoaded
                    ? 'shadow-[7px_7px_0px_#FF5A36] -translate-x-[1px] -translate-y-[1px]'
                    : 'shadow-[5px_5px_0px_#121316] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[7px_7px_0px_#121316]'
                }`}
              >
                {/* Colorful Comic Header Strip */}
                <div
                  className={`px-4 py-2 border-b-[2.5px] border-[#121316] flex items-center justify-between gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.08em] tabular-nums ${accent.bg} ${accent.text}`}
                >
                  <span className="truncate">
                    {mix.episode} · {mix.shelf}
                  </span>
                  <span className={`shrink-0 ${accent.subtext}`}>{mix.duration}</span>
                </div>

                {/* Cover Artwork Slot */}
                <div className="relative aspect-square overflow-hidden border-b-[2.5px] border-[#121316] bg-[#121316]">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(mix)}
                    className="block w-full h-full text-left cursor-pointer focus-visible:outline-none"
                    aria-label={`Inspect ${mix.title} by ${mix.djName}`}
                  >
                    <CoverArtwork
                      src={mix.coverArt}
                      cloudcastKey={mix.cloudcastKey}
                      alt={`${mix.title} cover art`}
                      title={mix.title}
                      djName={mix.djName}
                      episode={mix.episode}
                      fallbackHue={mix.coverFallbackHue}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#121316]/75 via-transparent to-transparent pointer-events-none"
                    />
                  </button>

                  {/* Bottom Artwork Overlay: Active State + Tactile Comic Play Trigger */}
                  <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3 pointer-events-none">
                    <div className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] tabular-nums">
                      {isCurrentlyPlaying ? (
                        <span className="px-2 py-1 bg-[#22C58B] text-[#121316] border-2 border-[#121316]">
                          ON AIR
                        </span>
                      ) : isLoaded ? (
                        <span className="px-2 py-1 bg-[#F4C430] text-[#121316] border-2 border-[#121316]">
                          IN DECK
                        </span>
                      ) : (
                        <span className="text-[#FAF5E8] drop-shadow-[1px_1px_0px_#121316]">
                          {mix.platform.toUpperCase()}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayMix(mix);
                      }}
                      aria-label={isCurrentlyPlaying ? `Pause ${mix.title}` : `Play ${mix.title}`}
                      className={`pointer-events-auto w-12 h-12 flex items-center justify-center border-2 border-[#121316] shadow-[3px_3px_0px_#121316] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer ${
                        isCurrentlyPlaying
                          ? 'bg-[#22C58B] text-[#121316]'
                          : 'bg-[#F4C430] text-[#121316] hover:bg-[#FF5A36]'
                      }`}
                    >
                      {isCurrentlyPlaying ? (
                        <Pause className="w-5 h-5 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Card Body (Zero-Pill Unboxed Metadata) */}
                <button
                  type="button"
                  onClick={() => onOpenDetail(mix)}
                  className="flex-1 p-5 flex flex-col justify-between gap-4 text-left cursor-pointer focus-visible:outline-none bg-[#FFFDF7]"
                >
                  <div className="space-y-2">
                    <h3 className="font-display text-xl font-extrabold uppercase tracking-[-0.02em] text-[#121316] group-hover:text-[#2E6BFF] transition-colors line-clamp-1">
                      {mix.title}
                    </h3>

                    <p className="text-sm text-[#4B525C] line-clamp-1">
                      DJ: <span className="text-[#121316] font-bold">{mix.djName}</span>
                      <span> · Curated by {mix.curatorName}</span>
                    </p>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-3 border-t-2 border-[#121316]/15 flex items-center justify-between gap-3 text-[11px] font-mono font-bold uppercase tracking-[0.06em] text-[#4B525C] tabular-nums">
                    <span className="truncate text-[#121316]">
                      {mix.genre} · {mix.bpm}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#2E6BFF] group-hover:text-[#FF5A36] transition-colors shrink-0">
                      NOTES <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
