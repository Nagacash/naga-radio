import { useEffect } from 'react';
import { X, Play, Pause, ListPlus, ExternalLink, Disc3 } from 'lucide-react';
import { MixItem } from '../data/mixes';
import { CoverArtwork } from './CoverArtwork';

interface MixDetailModalProps {
  mix: MixItem | null;
  isActive: boolean;
  isPlaying: boolean;
  onClose: () => void;
  onPlayMix: (mix: MixItem, seekSeconds?: number) => void;
  onQueueNext: (mix: MixItem) => void;
}

export function MixDetailModal({
  mix,
  isActive,
  isPlaying,
  onClose,
  onPlayMix,
  onQueueNext,
}: MixDetailModalProps) {
  useEffect(() => {
    if (!mix) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mix, onClose]);

  if (!mix) return null;

  const isCurrentlyPlaying = isActive && isPlaying;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#121316]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mix-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] overflow-y-auto overflow-x-hidden overscroll-contain bg-[#FFFDF7] border-[3px] border-[#121316] shadow-[8px_8px_0px_#121316] text-[#121316]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 sm:px-6 py-3.5 bg-[#F4C430] border-b-[3px] border-[#121316]">
          <div className="flex flex-wrap items-center min-w-0 gap-x-2.5 gap-y-1 text-xs font-mono font-bold uppercase tracking-[0.08em] text-[#121316] tabular-nums">
            <span>ISSUE {mix.episode}</span>
            <span aria-hidden="true">·</span>
            <span>{mix.shelf}</span>
            <span aria-hidden="true">·</span>
            <span>{mix.platform.toUpperCase()}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close episode details"
            className="p-2 text-[#121316] border-2 border-[#121316] bg-white hover:bg-[#FF5A36] shadow-[2px_2px_0px_#121316] cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Main Content */}
        <div className="p-5 sm:p-8 space-y-8">
          {/* Split Header: Artwork + Core Credits */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 aspect-square border-[2.5px] border-[#121316] shadow-[5px_5px_0px_#121316] bg-[#121316] overflow-hidden">
              <CoverArtwork
                src={mix.coverArt}
                cloudcastKey={mix.cloudcastKey}
                alt={`${mix.title} cover art`}
                title={mix.title}
                djName={mix.djName}
                episode={mix.episode}
                fallbackHue={mix.coverFallbackHue}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-7 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="text-xs font-mono font-bold uppercase tracking-[0.08em] text-[#4B525C] tabular-nums">
                  {mix.genre} · {mix.bpm} · {mix.duration}
                </div>

                <h2
                  id="mix-detail-title"
                  className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#121316] text-balance"
                >
                  {mix.title}
                </h2>

                <div className="text-sm text-[#4B525C] space-y-1">
                  <p>
                    Original Selector:{' '}
                    <span className="text-[#2E6BFF] font-bold">{mix.djName}</span> ({mix.location})
                  </p>
                  <p>
                    Naga Curator: <span className="text-[#121316] font-semibold">{mix.curatorName}</span> · Recorded {mix.recordedDate}
                  </p>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onPlayMix(mix)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 border-2 border-[#121316] shadow-[3px_3px_0px_#121316] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-display text-xs font-extrabold uppercase tracking-[0.05em] transition-all cursor-pointer min-h-[44px] ${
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
                  onClick={() => onQueueNext(mix)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F4C430] text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-mono text-xs font-bold uppercase tracking-[0.05em] transition-all cursor-pointer min-h-[44px]"
                >
                  <ListPlus className="w-4 h-4" aria-hidden="true" />
                  QUEUE NEXT
                </button>

                <a
                  href={mix.creatorProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FAF5E8] font-mono text-xs font-bold uppercase tracking-[0.05em] transition-colors min-h-[44px]"
                >
                  CREATOR PROFILE
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              {/* Editorial Notes Narration Box */}
              <div className="bg-[#FAF5E8] border-2 border-[#121316] p-4 shadow-[4px_4px_0px_#FF5A36]">
                <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#FF5A36] mb-1.5">
                  CURATOR EDITORIAL NOTES
                </h3>
                <p className="text-[15px] leading-[1.6] text-[#121316]">
                  {mix.curatorNote}
                </p>
              </div>
            </div>
          </div>

          {/* Timestamped Tracklist */}
          <div className="pt-6 border-t-[2.5px] border-[#121316]">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="font-display text-base font-extrabold uppercase tracking-[0.04em] text-[#121316] flex items-center gap-2">
                <Disc3 className="w-4 h-4 text-[#FF5A36]" aria-hidden="true" />
                TIMESTAMPED TRACKLIST
              </h3>
              <span className="text-[11px] font-mono font-bold uppercase tracking-[0.06em] text-[#4B525C]">
                CLICK TIMESTAMP TO CUE SET
              </span>
            </div>

            <div className="border-2 border-[#121316] divide-y-2 divide-[#121316] bg-white shadow-[4px_4px_0px_#121316]">
              {mix.tracklist.map((track, index) => (
                <button
                  key={`${track.timestamp}-${index}`}
                  type="button"
                  onClick={() => onPlayMix(mix, track.seconds)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#F4C430] transition-colors cursor-pointer group"
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span className="font-mono text-xs font-bold text-[#2E6BFF] group-hover:text-[#121316] tabular-nums shrink-0">
                      {track.timestamp}
                    </span>
                    <div className="min-w-0 truncate">
                      <span className="text-sm font-bold text-[#121316]">
                        {track.artist}
                      </span>
                      <span className="text-sm text-[#4B525C] group-hover:text-[#121316]"> — </span>
                      <span className="text-sm text-[#121316]">{track.title}</span>
                    </div>
                  </div>
                  {track.label && (
                    <span className="hidden sm:inline-block font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#4B525C] group-hover:text-[#121316] shrink-0">
                      {track.label}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
