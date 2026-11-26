import { useEffect, useState } from 'react';
import { fetchMixcloudArtwork } from '../utils/widgetApis';

interface CoverArtworkProps {
  src?: string;
  cloudcastKey?: string;
  alt: string;
  title: string;
  djName?: string;
  episode: string;
  fallbackHue?: string;
  compact?: boolean;
  className?: string;
}

export function CoverArtwork({
  src,
  cloudcastKey,
  alt,
  title,
  djName,
  episode,
  fallbackHue = 'from-[#F4C430] via-[#FF5A36] to-[#2E6BFF]',
  compact = false,
  className = '',
}: CoverArtworkProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src || '');
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
    // Reset first, so the previous mix's cover never lingers while the new one loads.
    setResolvedSrc(src || '');
    if (src) return;

    let cancelled = false;
    if (cloudcastKey) {
      fetchMixcloudArtwork(cloudcastKey).then((url) => {
        if (!cancelled && url) {
          setResolvedSrc(url);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [src, cloudcastKey]);

  // Naga Branded Graphic Sleeve (used while Mixcloud artwork loads or for Naga uploads)
  if (hasError || !resolvedSrc) {
    if (compact) {
      return (
        <div
          className={`relative flex items-center justify-center bg-gradient-to-br ${fallbackHue} p-1 select-none ${className}`}
          role="img"
          aria-label={alt}
        >
          <img
            src="/assets/aistudio/naga-logo_5bd12d3d.png"
            alt={alt}
            className="w-full h-full object-contain object-top"
          />
        </div>
      );
    }

    return (
      <div
        className={`relative flex flex-col justify-between bg-gradient-to-br ${fallbackHue} p-4 sm:p-5 select-none overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        {/* Subtle Ben-Day Comic Halftone Layer */}
        <div
          aria-hidden="true"
          className="absolute inset-0 comic-halftone-overlay opacity-70 pointer-events-none"
        />

        {/* Top Episode Tag */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="px-2 py-1 bg-[#121316] text-[#F4C430] font-mono text-[11px] font-bold uppercase tracking-[0.08em] tabular-nums border border-[#FAF5E8]/30">
            {episode}
          </span>
          <span className="px-2 py-1 bg-[#FAF5E8] text-[#121316] border-2 border-[#121316] font-mono text-[10px] font-bold uppercase tracking-[0.08em]">
            NAGA RADIO
          </span>
        </div>

        {/* Center Authentic Naga Cobra Medallion */}
        <div className="relative z-10 flex-1 flex items-center justify-center py-3">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-[#121316] border-[3px] border-[#121316] shadow-[5px_5px_0px_#121316] p-2 flex items-center justify-center">
            <img
              src="/assets/aistudio/naga-logo_5bd12d3d.png"
              alt="Naga Radio Cobra Sleeve"
              className="w-full h-full object-contain object-top"
            />
          </div>
        </div>

        {/* Bottom Graphic Sleeve Credit Plate */}
        <div className="relative z-10 bg-[#FAF5E8] border-2 border-[#121316] p-2.5 shadow-[3px_3px_0px_#121316]">
          <p className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-tight text-[#121316] line-clamp-1">
            {title}
          </p>
          {djName && (
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#2E6BFF] truncate mt-0.5">
              {djName}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
