import { useEffect, useMemo, useRef, useState } from 'react';
import { MoodGenre } from '../data/mixes';

type VisualizerMode = 'SPECTRUM' | 'WAVEFORM' | 'BLOCKS';

interface AudioVisualizerCanvasProps {
  isPlaying: boolean;
  bpmText: string;
  genre: Exclude<MoodGenre, 'ALL'>;
  elapsedSeconds: number;
  mixId: string;
}

const MODE_ORDER: VisualizerMode[] = ['SPECTRUM', 'WAVEFORM', 'BLOCKS'];

function parseBpm(bpmText: string): number {
  const match = bpmText.match(/\d+/);
  const parsed = match ? Number(match[0]) : 118;
  return Number.isFinite(parsed) && parsed >= 60 && parsed <= 190 ? parsed : 118;
}

function getGenreCurve(genre: Exclude<MoodGenre, 'ALL'>) {
  switch (genre) {
    case 'AMBIENT / DUB':
      return { subWeight: 1.25, midWeight: 0.78, highWeight: 0.62, swing: 0.35 };
    case 'HIP-HOP / SOUL':
      return { subWeight: 1.18, midWeight: 0.98, highWeight: 0.82, swing: 0.52 };
    case 'CLUB / TECHNO':
      return { subWeight: 1.15, midWeight: 1.05, highWeight: 1.12, swing: 0.28 };
    case 'ELECTRONIC':
      return { subWeight: 1.02, midWeight: 1.12, highWeight: 1.05, swing: 0.42 };
    case 'LATE NIGHT':
    default:
      return { subWeight: 1.08, midWeight: 0.92, highWeight: 0.74, swing: 0.46 };
  }
}

function getBarColor(ratio: number): string {
  if (ratio < 0.25) return '#22C58B'; // Mint sub-bass
  if (ratio < 0.55) return '#F4C430'; // Cobra Gold low-mids
  if (ratio < 0.8) return '#FF5A36';  // Pop Coral upper-mids
  return '#2E6BFF';                   // Pop Cobalt highs
}

export function AudioVisualizerCanvas({
  isPlaying,
  bpmText,
  genre,
  elapsedSeconds,
  mixId,
}: AudioVisualizerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [modeIndex, setModeIndex] = useState(0);
  const mode = MODE_ORDER[modeIndex];

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const elapsedRef = useRef(elapsedSeconds);
  elapsedRef.current = elapsedSeconds;

  const bpm = useMemo(() => parseBpm(bpmText), [bpmText]);
  const curve = useMemo(() => getGenreCurve(genre), [genre]);

  const mixSeed = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < mixId.length; i += 1) {
      hash = (hash * 31 + mixId.charCodeAt(i)) % 997;
    }
    return hash / 997;
  }, [mixId]);

  const binsRef = useRef<Float32Array>(new Float32Array(64));
  const peaksRef = useRef<Float32Array>(new Float32Array(64));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const syncDimensions = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncDimensions();
    const resizeObserver = new ResizeObserver(syncDimensions);
    resizeObserver.observe(canvas);

    let rafId = 0;
    let lastTimestamp = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      const playing = isPlayingRef.current;
      const bins = binsRef.current;
      const peaks = peaksRef.current;
      const numBins = bins.length;

      // Sync phase to real stream elapsed seconds + monotonic clock so motion matches tempo
      const streamClock = elapsedRef.current + now / 1000;
      const beatsPerSec = bpm / 60;
      const beatPhase = (streamClock * beatsPerSec + mixSeed) % 1;
      const kickEnvelope = Math.pow(Math.max(0, 1 - beatPhase * 2.1), 2.2);
      const offbeatPhase = ((streamClock * beatsPerSec + 0.5) % 1);
      const snareEnvelope = Math.pow(Math.max(0, 1 - offbeatPhase * 2.8), 2.0);
      const grooveWave = 0.5 + 0.5 * Math.sin(streamClock * Math.PI * beatsPerSec * 0.5);

      for (let i = 0; i < numBins; i += 1) {
        const freqRatio = i / (numBins - 1);
        let target = 0.06;

        if (playing) {
          const bandWeight =
            freqRatio < 0.25
              ? curve.subWeight * (0.45 + 0.55 * kickEnvelope)
              : freqRatio < 0.65
                ? curve.midWeight * (0.38 + 0.45 * snareEnvelope + 0.25 * grooveWave)
                : curve.highWeight * (0.3 + 0.5 * Math.abs(Math.sin(streamClock * 9.5 + i * 0.9)));

          const harmonic1 = Math.sin(streamClock * 4.2 + i * 0.42 + mixSeed * 6.28);
          const harmonic2 = Math.cos(streamClock * 7.8 - i * 0.73 + curve.swing * 4);
          const harmonic3 = Math.sin(streamClock * 13.4 + i * 1.35);

          const rawEnergy =
            bandWeight * (0.46 + 0.24 * harmonic1 + 0.18 * harmonic2 + 0.12 * harmonic3);
          target = Math.max(0.1, Math.min(0.96, rawEnergy));
        }

        if (prefersReducedMotion) {
          bins[i] = playing ? 0.28 + 0.32 * Math.sin(i * 0.45 + mixSeed * 5) ** 2 : 0.08;
          peaks[i] = bins[i];
        } else {
          const lerpSpeed = playing ? (target > bins[i] ? 18 : 7.5) : 5.5;
          bins[i] += (target - bins[i]) * Math.min(1, dt * lerpSpeed);
          if (bins[i] >= peaks[i]) {
            peaks[i] = bins[i];
          } else {
            peaks[i] = Math.max(bins[i], peaks[i] - dt * 0.42);
          }
        }
      }

      // Clear canvas with deep comic ink backdrop + subtle halftone horizontal rule
      ctx.fillStyle = '#0D0E11';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(250, 245, 232, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, Math.floor(height * 0.5) + 0.5);
      ctx.lineTo(width, Math.floor(height * 0.5) + 0.5);
      ctx.stroke();

      const usableWidth = width;
      const bottomPad = 2;
      const topPad = 3;
      const maxH = Math.max(4, height - topPad - bottomPad);

      if (mode === 'SPECTRUM') {
        const gap = width < 640 ? 2 : 3;
        const barCount = width < 520 ? 32 : width < 960 ? 48 : 64;
        const barW = Math.max(3, (usableWidth - gap * (barCount - 1)) / barCount);

        for (let b = 0; b < barCount; b += 1) {
          const srcIdx = Math.min(numBins - 1, Math.floor((b / barCount) * numBins));
          const val = bins[srcIdx];
          const peak = peaks[srcIdx];
          const x = b * (barW + gap);
          const barH = Math.max(2, val * maxH);
          const y = height - bottomPad - barH;

          ctx.fillStyle = getBarColor(b / barCount);
          ctx.fillRect(x, y, barW, barH);

          // Crisp peak cap
          const peakY = Math.max(topPad, height - bottomPad - peak * maxH - 2);
          ctx.fillStyle = '#FAF5E8';
          ctx.fillRect(x, peakY, barW, 1.5);
        }
      } else if (mode === 'BLOCKS') {
        const gap = width < 640 ? 2 : 3;
        const barCount = width < 520 ? 28 : width < 960 ? 44 : 56;
        const barW = Math.max(4, (usableWidth - gap * (barCount - 1)) / barCount);
        const blockH = 3;
        const blockGap = 2;
        const step = blockH + blockGap;
        const maxRows = Math.max(2, Math.floor(maxH / step));

        for (let b = 0; b < barCount; b += 1) {
          const srcIdx = Math.min(numBins - 1, Math.floor((b / barCount) * numBins));
          const litRows = Math.max(1, Math.round(bins[srcIdx] * maxRows));
          const x = b * (barW + gap);
          const color = getBarColor(b / barCount);

          for (let r = 0; r < litRows; r += 1) {
            const y = height - bottomPad - (r + 1) * step + blockGap;
            ctx.fillStyle = r === litRows - 1 && isPlayingRef.current ? '#FAF5E8' : color;
            ctx.fillRect(x, y, barW, blockH);
          }
        }
      } else {
        // WAVEFORM mode: layered comic ribbon + gold crest line
        const points = 64;
        const stepX = usableWidth / (points - 1);

        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let p = 0; p < points; p += 1) {
          const val = bins[p];
          const x = p * stepX;
          const y = height - bottomPad - val * maxH;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, 0, width, 0);
        grad.addColorStop(0, 'rgba(34, 197, 139, 0.35)');
        grad.addColorStop(0.35, 'rgba(244, 196, 48, 0.4)');
        grad.addColorStop(0.7, 'rgba(255, 90, 54, 0.4)');
        grad.addColorStop(1, 'rgba(46, 107, 255, 0.4)');
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.beginPath();
        for (let p = 0; p < points; p += 1) {
          const val = bins[p];
          const x = p * stepX;
          const y = height - bottomPad - val * maxH;
          if (p === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#F4C430';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [bpm, curve, mixSeed, mode]);

  const handleCycleMode = () => {
    setModeIndex((prev) => (prev + 1) % MODE_ORDER.length);
  };

  return (
    <div className="hidden sm:block relative w-full h-6 bg-[#0D0E11] border-b-2 border-[#2A2E37] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onClick={handleCycleMode}
        aria-label={`Audio frequency visualizer (${mode} mode). Click to change style.`}
        className="w-full h-full block cursor-pointer"
      />
      <button
        type="button"
        onClick={handleCycleMode}
        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 px-1.5 py-0.5 bg-[#121316]/90 border border-[#FAF5E8]/25 text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-[0.06em] text-[#F4C430] hover:text-white hover:border-[#F4C430] transition-colors cursor-pointer tabular-nums"
      >
        {mode} · {bpm} BPM
      </button>
    </div>
  );
}
