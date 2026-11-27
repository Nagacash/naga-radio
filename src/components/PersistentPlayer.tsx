import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Radio,
  ListMusic,
  X,
  AlertCircle,
} from 'lucide-react';
import { MixItem } from '../data/mixes';
import {
  buildMixcloudEmbedSrc,
  ensureMixcloudWidgetApi,
  formatTimecode,
  MixcloudWidgetInstance,
  normalizeCloudcastKey,
} from '../utils/widgetApis';
import { switchTrack } from '../../shared/trackSwitch';
import { CoverArtwork } from './CoverArtwork';
import { AudioVisualizerCanvas } from './AudioVisualizerCanvas';
import { SoundCloudEmbed, SoundCloudControls } from './SoundCloudEmbed';

interface PersistentPlayerProps {
  currentMix: MixItem;
  playTriggerNonce: number;
  isPlaying: boolean;
  onSetPlaying: (playing: boolean) => void;
  onNext: () => void;
  onPrevious: () => void;
  radioFlow: boolean;
  onToggleRadioFlow: () => void;
  queue: MixItem[];
  onPlayFromQueue: (mix: MixItem) => void;
  onRemoveFromQueue: (mixId: string) => void;
  onClearQueue: () => void;
  onOpenDetail: (mix: MixItem) => void;
  seekRequest: { mixId: string; seconds: number; nonce: number } | null;
  /** True once the featured mix is known, so autoplay does not start the wrong set. */
  autoStart: boolean;
}

export function PersistentPlayer({
  currentMix,
  playTriggerNonce,
  isPlaying,
  onSetPlaying,
  onNext,
  onPrevious,
  radioFlow,
  onToggleRadioFlow,
  queue,
  onPlayFromQueue,
  onRemoveFromQueue,
  onClearQueue,
  onOpenDetail,
  seekRequest,
  autoStart,
}: PersistentPlayerProps) {
  const isSoundCloud = currentMix.platform === 'soundcloud';
  const isSoundCloudRef = useRef(isSoundCloud);
  isSoundCloudRef.current = isSoundCloud;
  const [soundCloud, setSoundCloud] = useState<SoundCloudControls | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const autoStartTriedRef = useRef(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const widgetRef = useRef<MixcloudWidgetInstance | null>(null);

  const initialIframeSrcRef = useRef<string>(buildMixcloudEmbedSrc(currentMix.cloudcastKey));
  const loadedCloudcastKeyRef = useRef<string>(normalizeCloudcastKey(currentMix.cloudcastKey));
  const lastHandledTriggerRef = useRef<number>(0);
  const switchTokenRef = useRef(0);
  const switchChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const switchingRef = useRef(false);
  const wantsPlayRef = useRef(false);
  const startAtRef = useRef(0);
  const pendingSeekRef = useRef<number | null>(null);

  const [widgetReady, setWidgetReady] = useState(false);
  const [widgetError, setWidgetError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(currentMix.durationSeconds);
  const [showQueueDrawer, setShowQueueDrawer] = useState(false);

  const radioFlowRef = useRef(radioFlow);
  radioFlowRef.current = radioFlow;

  const onNextRef = useRef(onNext);
  onNextRef.current = onNext;

  const onSetPlayingRef = useRef(onSetPlaying);
  onSetPlayingRef.current = onSetPlaying;

  useEffect(() => {
    let cancelled = false;

    const setupMixcloudWidget = async () => {
      const apiAvailable = await ensureMixcloudWidgetApi();
      if (cancelled || !apiAvailable || !window.Mixcloud?.PlayerWidget || !iframeRef.current) {
        return;
      }

      try {
        const widget = window.Mixcloud.PlayerWidget(iframeRef.current);
        widgetRef.current = widget;

        await widget.ready;
        if (cancelled) return;

        setWidgetReady(true);
        setWidgetError(null);

        widget.events.play.on(() => {
          if (cancelled || isSoundCloudRef.current || switchingRef.current) return;
          const pending = pendingSeekRef.current;
          if (pending !== null) {
            pendingSeekRef.current = null;
            void widget.seek(pending);
          }
          setWidgetError(null);
          onSetPlayingRef.current(true);
        });

        widget.events.pause.on(() => {
          // Mixcloud emits stray play and pause events while swapping tracks.
          if (cancelled || isSoundCloudRef.current || switchingRef.current) return;
          onSetPlayingRef.current(false);
        });

        widget.events.progress.on((position, duration) => {
          if (cancelled || isSoundCloudRef.current) return;
          if (Number.isFinite(position)) {
            setElapsedSeconds(position);
          }
          if (Number.isFinite(duration) && duration > 0) {
            setDurationSeconds(duration);
          }
        });

        widget.events.ended.on(() => {
          if (cancelled || isSoundCloudRef.current) return;
          if (radioFlowRef.current) {
            onNextRef.current();
          } else {
            onSetPlayingRef.current(false);
          }
        });

        widget.events.error.on(() => {
          if (cancelled || isSoundCloudRef.current) return;
          onSetPlayingRef.current(false);
          setWidgetError('Stream unavailable in widget — press Play inside the Mixcloud bar or skip set.');
        });
      } catch {
        if (!cancelled) {
          setWidgetError('Unable to initialize Mixcloud Widget API.');
        }
      }
    };

    setupMixcloudWidget();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setElapsedSeconds(0);
    setDurationSeconds(currentMix.durationSeconds);
    setWidgetError(null);
  }, [currentMix.id, currentMix.durationSeconds]);

  useEffect(() => {
    const triggerChanged = playTriggerNonce !== lastHandledTriggerRef.current;
    const widget = widgetRef.current;
    const mixcloud = widget && widgetReady ? widget : null;

    if (isSoundCloud) {
      if (switchingRef.current) {
        switchTokenRef.current++;
        switchingRef.current = false;
        loadedCloudcastKeyRef.current = '';
      }
      mixcloud?.pause();
      // Keep the click pending until the SoundCloud widget exists.
      if (triggerChanged && soundCloud) {
        lastHandledTriggerRef.current = playTriggerNonce;
        if (isPlaying) soundCloud.play();
        else soundCloud.pause();
      }
      return;
    }

    // Keep the click pending until the Mixcloud widget is ready.
    if (!mixcloud) return;
    if (triggerChanged) {
      lastHandledTriggerRef.current = playTriggerNonce;
    }

    const nextKey = normalizeCloudcastKey(currentMix.cloudcastKey);
    if (nextKey !== loadedCloudcastKeyRef.current) {
      loadedCloudcastKeyRef.current = nextKey;
      const token = ++switchTokenRef.current;
      const isStale = () => token !== switchTokenRef.current;
      // Only autoplay here after a play press; first-visit autoplay is handled below.
      wantsPlayRef.current = playTriggerNonce > 0 && isPlaying;
      switchingRef.current = true;
      startAtRef.current = 0;
      pendingSeekRef.current = null;
      autoStartTriedRef.current = false;

      // One load at a time, so quick clicks cannot overlap inside the widget.
      switchChainRef.current = switchChainRef.current
        .then(() =>
          switchTrack(
            mixcloud,
            nextKey,
            () => wantsPlayRef.current,
            isStale,
            undefined,
            () => startAtRef.current
          )
        )
        .then((result) => {
          if (isStale()) return;
          switchingRef.current = false;
          if (result === 'playing') {
            onSetPlayingRef.current(true);
          } else if (result === 'loaded') {
            pendingSeekRef.current = startAtRef.current;
            mixcloud.pause();
            onSetPlayingRef.current(false);
          } else if (result === 'blocked') {
            onSetPlayingRef.current(false);
            setWidgetError('Playback did not start. Tap ▶ on the Mixcloud bar below.');
          } else if (result === 'failed') {
            loadedCloudcastKeyRef.current = '';
            onSetPlayingRef.current(false);
            setWidgetError('Could not load this set. Tap play to try again.');
          }
        })
        .catch(() => {
          if (!isStale()) switchingRef.current = false;
        });
    } else if (triggerChanged) {
      if (switchingRef.current) {
        // The loader applies this once the new track is in.
        wantsPlayRef.current = isPlaying;
        return;
      }
      try {
        if (isPlaying) {
          mixcloud.play();
        } else {
          mixcloud.pause();
        }
      } catch {
        setWidgetError('Click Play directly inside the Mixcloud mini-widget to authorize audio.');
      }
    }
  }, [currentMix.cloudcastKey, isSoundCloud, soundCloud, playTriggerNonce, isPlaying, widgetReady]);

  // A blocked autoplay can briefly report "playing", so wait for the clock to move.
  useEffect(() => {
    if (isPlaying && elapsedSeconds > 1) setHasStarted(true);
  }, [isPlaying, elapsedSeconds]);

  const activeControls = isSoundCloud ? soundCloud : widgetReady ? widgetRef.current : null;

  // First visit: try to start the featured mix. Browsers may block sound until the
  // visitor taps, in which case the TUNE IN button below stays on screen.
  useEffect(() => {
    if (!autoStart || !activeControls || autoStartTriedRef.current || playTriggerNonce > 0) return;
    const timer = window.setTimeout(() => {
      autoStartTriedRef.current = true;
      if (switchingRef.current) wantsPlayRef.current = true;
      else void activeControls.play();
    }, 600);
    return () => window.clearTimeout(timer);
  }, [autoStart, activeControls, currentMix.id, playTriggerNonce]);

  useEffect(() => {
    if (!seekRequest || seekRequest.mixId !== currentMix.id) return;
    setElapsedSeconds(seekRequest.seconds);
    if (switchingRef.current) {
      // A tracklist time clicked on a new mix: the loader seeks there once it is in.
      startAtRef.current = seekRequest.seconds;
      return;
    }
    try {
      activeControls?.seek(seekRequest.seconds);
    } catch {
      // Ignore seek error while buffering
    }
  }, [seekRequest, currentMix.id, activeControls]);

  const handleTogglePlay = async () => {
    const widget = widgetRef.current;
    setWidgetError(null);

    if (isSoundCloud) {
      if (isPlaying) soundCloud?.pause();
      else soundCloud?.play();
      return;
    }

    // While a set is loading, just record the choice; the loader applies it.
    if (switchingRef.current) {
      wantsPlayRef.current = !isPlaying;
      onSetPlaying(!isPlaying);
      return;
    }

    if (widget && widgetReady) {
      try {
        if (typeof widget.togglePlay === 'function') {
          await widget.togglePlay();
        } else if (isPlaying) {
          await widget.pause();
        } else {
          await widget.play();
        }
        return;
      } catch {
        setWidgetError('Click Play directly inside the Mixcloud mini-widget to authorize audio.');
      }
    }

    onSetPlaying(!isPlaying);
  };

  return (
    <aside
      aria-label="Global Persistent Mixcloud Audio Player"
      className="fixed bottom-0 inset-x-0 z-40 bg-[#121316] border-t-[3px] border-[#121316] text-[#FAF5E8]"
    >
      {/* Station Queue Drawer (Comic Newsprint Popover) */}
      {showQueueDrawer && (
        <div className="border-b-[3px] border-[#121316] bg-[#FFFDF7] text-[#121316]">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-xs font-mono font-bold uppercase tracking-[0.08em]">
                <span className="px-2 py-0.5 bg-[#F4C430] border-2 border-[#121316]">
                  STATION QUEUE
                </span>
                <span className="text-[#4B525C] tabular-nums">
                  {queue.length} {queue.length === 1 ? 'SET' : 'SETS'} UP NEXT
                </span>
              </div>
              <div className="flex items-center gap-3">
                {queue.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearQueue}
                    className="text-[11px] font-mono font-bold uppercase tracking-[0.06em] text-[#FF5A36] hover:underline cursor-pointer"
                  >
                    CLEAR QUEUE
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowQueueDrawer(false)}
                  aria-label="Close station queue"
                  className="p-1.5 border-2 border-[#121316] bg-white hover:bg-[#F4C430] text-[#121316] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {queue.length === 0 ? (
              <p className="text-xs font-mono text-[#4B525C] py-2">
                Queue is empty. Hit &ldquo;Queue Next&rdquo; on any set, or keep Radio Flow ON to roll through the archive automatically.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto divide-y-2 divide-[#121316] border-2 border-[#121316] bg-white shadow-[4px_4px_0px_#121316]">
                {queue.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs hover:bg-[#FAF5E8]"
                  >
                    <button
                      type="button"
                      onClick={() => onPlayFromQueue(item)}
                      className="flex items-center gap-3 min-w-0 text-left hover:text-[#2E6BFF] cursor-pointer"
                    >
                      <span className="font-mono font-bold text-[#FF5A36] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-bold text-[#121316] truncate">{item.title}</span>
                      <span className="text-[#4B525C] truncate hidden sm:inline">
                        — {item.djName}
                      </span>
                    </button>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-bold text-[11px] text-[#4B525C] tabular-nums">
                        {item.duration}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveFromQueue(item.id)}
                        aria-label={`Remove ${item.title} from queue`}
                        className="text-[#4B525C] hover:text-[#FF5A36] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {!hasStarted && (
        <button
          type="button"
          disabled={!activeControls}
          onClick={() => {
            if (switchingRef.current) wantsPlayRef.current = true;
            else void activeControls?.play();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] bg-[#22C58B] hover:bg-[#F4C430] disabled:opacity-70 text-[#121316] border-b-2 border-[#121316] font-display text-xs font-extrabold uppercase tracking-[0.06em] cursor-pointer"
        >
          <Radio className="w-4 h-4" aria-hidden="true" />
          {activeControls ? 'Tune in · Start the radio' : 'Warming up the decks…'}
        </button>
      )}

      {/* Optional Error Strip */}
      {widgetError && (
        <div className="border-b-2 border-[#2A2F36] bg-[#1A1C21] px-4 sm:px-6 lg:px-8 py-1.5">
          <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-3 text-[11px] font-mono text-[#F4C430]">
            <span className="flex items-center gap-2 truncate">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {widgetError}
            </span>
            <button
              type="button"
              onClick={() => setWidgetError(null)}
              aria-label="Dismiss widget notice"
              className="text-[#FAF5E8] hover:text-[#FF5A36] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Reactive Comic Frequency Spectrum Canvas */}
      <AudioVisualizerCanvas
        isPlaying={isPlaying}
        bpmText={currentMix.bpm}
        genre={currentMix.genre}
        elapsedSeconds={elapsedSeconds}
        mixId={currentMix.id}
      />

      {/* Main Dock: Bold Graphic Controls + Always-Visible Compliant Mixcloud Mini-Widget */}
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 py-1.5 sm:py-2.5 flex flex-col lg:flex-row lg:items-center gap-1.5 sm:gap-2.5 lg:gap-4">
        {/* Left Zone: Active Set Info + Tactile Transport Buttons */}
        <div className="flex items-center justify-between lg:justify-start gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 lg:w-[235px]">
            <button
              type="button"
              onClick={() => onOpenDetail(currentMix)}
              className="hidden sm:block w-11 h-11 shrink-0 border-2 border-[#F4C430] bg-[#1E2026] overflow-hidden cursor-pointer"
              aria-label={`Open details for ${currentMix.title}`}
            >
              <CoverArtwork
                src={currentMix.coverArt}
                cloudcastKey={currentMix.cloudcastKey}
                alt={currentMix.title}
                title={currentMix.title}
                djName={currentMix.djName}
                episode={currentMix.episode}
                fallbackHue={currentMix.coverFallbackHue}
                compact
                className="w-full h-full object-cover"
              />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.08em] tabular-nums whitespace-nowrap">
                <span className={isPlaying ? 'text-[#22C58B]' : 'text-[#F4C430]'}>
                  {isPlaying ? '● ON AIR' : 'READY'}
                </span>
                <span aria-hidden="true" className="text-[#7A838F]">·</span>
                <span className="text-[#FAF5E8]">{currentMix.episode}</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenDetail(currentMix)}
                className="block w-full text-left truncate font-display text-xs sm:text-sm font-extrabold uppercase tracking-tight text-white hover:text-[#F4C430] transition-colors cursor-pointer"
              >
                {currentMix.title}
              </button>
              <p className="text-[11px] text-[#A1A8B3] truncate">{currentMix.djName}</p>
            </div>
          </div>

          {/* Tactile Transport Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPrevious}
              aria-label="Previous set"
              className="w-10 h-10 flex items-center justify-center border-2 border-[#FAF5E8]/30 bg-[#1C1E24] text-white hover:border-[#F4C430] hover:text-[#F4C430] transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? `Pause ${currentMix.title}` : `Play ${currentMix.title}`}
              className={`w-11 h-10 flex items-center justify-center border-2 border-[#FAF5E8] transition-colors cursor-pointer ${
                isPlaying
                  ? 'bg-[#22C58B] text-[#121316] hover:bg-[#36d89e]'
                  : 'bg-[#F4C430] text-[#121316] hover:bg-[#FF5A36]'
              }`}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next set"
              className="w-10 h-10 flex items-center justify-center border-2 border-[#FAF5E8]/30 bg-[#1C1E24] text-white hover:border-[#F4C430] hover:text-[#F4C430] transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>

            {/* Mobile Queue Toggle */}
            <button
              type="button"
              onClick={() => setShowQueueDrawer((prev) => !prev)}
              aria-label="Toggle station queue"
              aria-expanded={showQueueDrawer}
              className="lg:hidden w-10 h-10 flex items-center justify-center border-2 border-[#FAF5E8]/30 bg-[#1C1E24] text-white cursor-pointer"
            >
              <ListMusic className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Center Zone: Visible & Unobstructed Mixcloud Dark Mini-Embed */}
        <div className="flex-1 min-w-0 border-2 border-[#F4C430]/60 bg-[#0E1012]">
          <iframe
            ref={iframeRef}
            title={`Mixcloud Player — ${currentMix.title} by ${currentMix.djName}`}
            src={initialIframeSrcRef.current}
            width="100%"
            height="70"
            frameBorder="0"
            allow="encrypted-media; fullscreen; autoplay; idle-detection; speaker-selection; web-share;"
            className={isSoundCloud ? 'hidden' : 'w-full h-[70px] block'}
          />
          {isSoundCloud && (
            <SoundCloudEmbed
              key={currentMix.embedUrl}
              url={currentMix.embedUrl}
              title={`SoundCloud Player — ${currentMix.title} by ${currentMix.djName}`}
              autoPlay={playTriggerNonce > 0 && isPlaying}
              onReady={setSoundCloud}
              onPlayingChange={onSetPlaying}
              onProgress={setElapsedSeconds}
              onDuration={setDurationSeconds}
              onEnded={() => (radioFlow ? onNext() : onSetPlaying(false))}
              onError={() => {
                onSetPlaying(false);
                setWidgetError('SoundCloud stream unavailable — try another set.');
              }}
            />
          )}
        </div>

        {/* Right Zone: Tabular Timecode, Radio Flow & Queue Controls */}
        <div className="hidden lg:flex items-center justify-end gap-2.5 shrink-0">
          <div className="font-mono text-xs text-[#A1A8B3] tabular-nums whitespace-nowrap mr-1">
            <span className="text-[#F4C430] font-bold">{formatTimecode(elapsedSeconds)}</span>
            <span className="mx-1">/</span>
            <span>{formatTimecode(durationSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={onToggleRadioFlow}
            aria-pressed={radioFlow}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-mono font-bold uppercase tracking-[0.05em] border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
              radioFlow
                ? 'border-[#F4C430] bg-[#F4C430] text-[#121316]'
                : 'border-[#FAF5E8]/30 bg-[#1C1E24] text-[#FAF5E8] hover:border-[#F4C430]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            FLOW {radioFlow ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setShowQueueDrawer((prev) => !prev)}
            aria-expanded={showQueueDrawer}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-mono font-bold uppercase tracking-[0.05em] border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
              showQueueDrawer
                ? 'border-[#FF5A36] bg-[#FF5A36] text-[#121316]'
                : 'border-[#FAF5E8]/30 bg-[#1C1E24] text-[#FAF5E8] hover:border-[#FF5A36]'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" aria-hidden="true" />
            QUEUE ({queue.length})
          </button>
        </div>
      </div>
    </aside>
  );
}
