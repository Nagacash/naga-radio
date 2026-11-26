import { Play, Pause, ListPlus, FileText } from 'lucide-react';
import { MixItem } from '../data/mixes';
import { CoverArtwork } from './CoverArtwork';

interface FeaturedHeroProps {
  mix: MixItem;
  isActive: boolean;
  isPlaying: boolean;
  onPlayMix: (mix: MixItem) => void;
  onOpenDetail: (mix: MixItem) => void;
  onQueueNext: (mix: MixItem) => void;
}

export function FeaturedHero({
  mix,
  isActive,
  isPlaying,
  onPlayMix,
  onOpenDetail,
  onQueueNext,
}: FeaturedHeroProps) {
  const isCurrentlyPlaying = isActive && isPlaying;

  return (
    <section aria-labelledby="featured-rotation-title" className="pt-6 sm:pt-8 pb-8">
      <div className="border-[3px] border-[#121316] bg-[#FFFDF7] shadow-[7px_7px_0px_#121316]">
        {/* Top Comic Issue Banner Strip */}
        <div className="bg-[#F4C430] border-b-[3px] border-[#121316] px-5 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono font-bold uppercase tracking-[0.08em] text-[#121316] tabular-nums">
          <span>
            SET OF THE WEEK · ISSUE {mix.episode} · {mix.shelf}
          </span>
          <span>
            {mix.genre} · {mix.bpm} · {mix.duration}
          </span>
        </div>

        {/* Two-Column Comic Feature Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-7">
            <div className="space-y-5">
              {/* Headline */}
              <div className="space-y-2.5">
                <h1
                  id="featured-rotation-title"
                  className="font-display text-3xl sm:text-4xl lg:text-[48px] font-extrabold uppercase tracking-[-0.03em] leading-[1.02] text-[#121316] text-balance"
                >
                  {mix.title}
                </h1>
                <p className="text-sm sm:text-base font-medium text-[#121316]">
                  Selected &amp; Mixed by{' '}
                  <span className="font-bold text-[#2E6BFF]">{mix.djName}</span>
                  <span className="text-[#4B525C]"> · {mix.location}</span>
                </p>
              </div>

              {/* Comic Narration Box for Curator's Note */}
              <div className="bg-[#FAF5E8] border-2 border-[#121316] p-4 sm:p-5 shadow-[4px_4px_0px_#FF5A36]">
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#FF5A36] mb-1.5">
                  CURATOR NOTE — BY {mix.curatorName.toUpperCase()}
                </p>
                <p className="text-[15px] leading-[1.6] text-[#121316]">
                  {mix.curatorNote}
                </p>
              </div>
            </div>

            {/* Metadata & Tactile Comic Action Buttons */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono font-bold uppercase tracking-[0.06em] text-[#4B525C] tabular-nums">
                <span className="text-[#121316]">{mix.tags.join(' / ')}</span>
                <span aria-hidden="true">·</span>
                <span>{mix.platform.toUpperCase()} STREAM</span>
                <span aria-hidden="true">·</span>
                <span>RECORDED {mix.recordedDate}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onPlayMix(mix)}
                  className={`inline-flex items-center gap-2.5 px-6 py-3 border-2 border-[#121316] shadow-[4px_4px_0px_#121316] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.05em] transition-all cursor-pointer min-h-[44px] whitespace-nowrap ${
                    isCurrentlyPlaying
                      ? 'bg-[#22C58B] text-[#121316]'
                      : 'bg-[#2E6BFF] text-white hover:bg-[#1D58EB]'
                  }`}
                >
                  {isCurrentlyPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                      PAUSE SET
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      {isActive ? 'RESUME SET' : 'PLAY SET'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onOpenDetail(mix)}
                  className="inline-flex items-center gap-2 px-4 py-3 bg-white text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FAF5E8] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-mono text-xs font-bold uppercase tracking-[0.05em] transition-all cursor-pointer min-h-[44px] whitespace-nowrap"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  TRACKLIST ({mix.tracklist.length})
                </button>

                <button
                  type="button"
                  onClick={() => onQueueNext(mix)}
                  className="inline-flex items-center gap-2 px-4 py-3 bg-[#F4C430] text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#ffd44d] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-mono text-xs font-bold uppercase tracking-[0.05em] transition-all cursor-pointer min-h-[44px] whitespace-nowrap"
                >
                  <ListPlus className="w-4 h-4" aria-hidden="true" />
                  QUEUE NEXT
                </button>
              </div>
            </div>
          </div>

          {/* Right Artwork Comic Frame */}
          <div
            onClick={() => onOpenDetail(mix)}
            className="lg:col-span-5 relative border-t-[3px] lg:border-t-0 lg:border-l-[3px] border-[#121316] bg-[#121316] min-h-[280px] sm:min-h-[340px] lg:min-h-full overflow-hidden group cursor-pointer flex flex-col"
          >
            <div className="relative flex-1 overflow-hidden">
              <CoverArtwork
                src={mix.coverArt}
                cloudcastKey={mix.cloudcastKey}
                alt={`${mix.title} by ${mix.djName}`}
                title={mix.title}
                djName={mix.djName}
                episode={mix.episode}
                fallbackHue={mix.coverFallbackHue}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 comic-halftone-overlay pointer-events-none opacity-65"
              />
            </div>

            <div className="px-5 py-3 bg-[#121316] border-t-2 border-[#121316] flex items-center justify-between gap-4">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#FAF5E8] tabular-nums">
                {mix.tracklist.length} TRACKS INDEXED
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#F4C430] whitespace-nowrap">
                {isCurrentlyPlaying ? 'ON AIR NOW' : 'READ NOTES ↗'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
