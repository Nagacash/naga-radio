export interface MixcloudWidgetInstance {
  ready: Promise<void>;
  play: () => Promise<void> | void;
  pause: () => Promise<void> | void;
  togglePlay: () => Promise<void> | void;
  seek: (seconds: number) => Promise<boolean> | void;
  load: (cloudcastKey: string, startPlaying?: boolean) => Promise<void> | void;
  getDuration?: () => Promise<number>;
  getPosition?: () => Promise<number>;
  getIsPaused?: () => Promise<boolean>;
  events: {
    play: { on: (cb: () => void) => void; off?: (cb: () => void) => void };
    pause: { on: (cb: () => void) => void; off?: (cb: () => void) => void };
    ended: { on: (cb: () => void) => void; off?: (cb: () => void) => void };
    progress: {
      on: (cb: (position: number, duration: number) => void) => void;
      off?: (cb: (position: number, duration: number) => void) => void;
    };
    error: {
      on: (cb: (err?: unknown) => void) => void;
      off?: (cb: (err?: unknown) => void) => void;
    };
  };
}

export interface SoundCloudWidgetInstance {
  bind: (
    eventName: string,
    listener: (data?: { currentPosition?: number; relativePosition?: number }) => void
  ) => void;
  unbind: (eventName: string) => void;
  play: () => void;
  pause: () => void;
  seekTo: (milliseconds: number) => void;
  getDuration: (cb: (durationMs: number) => void) => void;
  getPosition: (cb: (positionMs: number) => void) => void;
  isPaused: (cb: (paused: boolean) => void) => void;
  load: (url: string, options?: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    Mixcloud?: {
      PlayerWidget: (iframe: HTMLIFrameElement) => MixcloudWidgetInstance;
    };
    SC?: {
      Widget: ((iframe: HTMLIFrameElement) => SoundCloudWidgetInstance) & {
        Events: {
          READY: string;
          PLAY: string;
          PAUSE: string;
          FINISH: string;
          PLAY_PROGRESS: string;
          ERROR: string;
        };
      };
    };
  }
}

const MIXCLOUD_SCRIPT_SRC = 'https://widget.mixcloud.com/media/js/widgetApi.js';
const SOUNDCLOUD_SCRIPT_SRC = 'https://w.soundcloud.com/player/api.js';

const scriptLoadPromises = new Map<string, Promise<boolean>>();

function loadExternalScript(src: string, checkReady: () => boolean): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (checkReady()) return Promise.resolve(true);

  const existing = scriptLoadPromises.get(src);
  if (existing) return existing;

  const promise = new Promise<boolean>((resolve) => {
    const existingTag = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existingTag) {
      if (checkReady()) {
        resolve(true);
        return;
      }
      existingTag.addEventListener('load', () => resolve(checkReady()), { once: true });
      existingTag.addEventListener('error', () => resolve(false), { once: true });
      window.setTimeout(() => resolve(checkReady()), 3000);
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.id = src === MIXCLOUD_SCRIPT_SRC ? 'mixcloud-widget-api' : 'soundcloud-widget-api';
    script.onload = () => resolve(checkReady());
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  scriptLoadPromises.set(src, promise);
  return promise;
}

export function ensureMixcloudWidgetApi(): Promise<boolean> {
  return loadExternalScript(MIXCLOUD_SCRIPT_SRC, () => Boolean(window.Mixcloud?.PlayerWidget));
}

export function ensureSoundCloudWidgetApi(): Promise<boolean> {
  return loadExternalScript(SOUNDCLOUD_SCRIPT_SRC, () => Boolean(window.SC?.Widget));
}

export function normalizeCloudcastKey(keyOrUrl: string): string {
  const trimmed = keyOrUrl.trim();
  if (!trimmed) return '/';

  let rawPath = trimmed;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      rawPath = parsed.pathname;
    } catch {
      rawPath = trimmed;
    }
  }

  try {
    rawPath = decodeURIComponent(rawPath);
  } catch {
    // Keep original path if malformed percent-encoding
  }

  const withLeading = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function buildMixcloudEmbedSrc(cloudcastKey: string): string {
  const normalized = normalizeCloudcastKey(cloudcastKey);
  return `https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&mini=1&light=0&feed=${encodeURIComponent(
    normalized
  )}`;
}

export function buildSoundCloudEmbedSrc(url: string, autoPlay = false): string {
  const params = new URLSearchParams({
    url,
    color: '#E5A93C',
    auto_play: autoPlay ? 'true' : 'false',
    hide_related: 'true',
    show_comments: 'false',
    show_user: 'true',
    show_reposts: 'false',
    show_teaser: 'false',
    visual: 'false',
  });
  return `https://w.soundcloud.com/player/?${params.toString()}`;
}

export function formatTimecode(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const artworkCache = new Map<string, string | null>();
const artworkInFlight = new Map<string, Promise<string | null>>();

export interface MixcloudShowMetadata {
  cloudcastKey: string;
  title: string;
  djName: string;
  creatorProfileUrl: string;
  coverArt: string | null;
  durationSeconds: number;
  duration: string;
  tags: string[];
  description: string;
}

const metadataCache = new Map<string, MixcloudShowMetadata | null>();
const metadataInFlight = new Map<string, Promise<MixcloudShowMetadata | null>>();

export async function fetchMixcloudMetadata(
  cloudcastKeyOrUrl?: string
): Promise<MixcloudShowMetadata | null> {
  if (!cloudcastKeyOrUrl) return null;
  const normalized = normalizeCloudcastKey(cloudcastKeyOrUrl);
  const pathSegments = normalized.split('/').filter(Boolean);
  if (pathSegments.length < 2) return null;

  if (metadataCache.has(normalized)) {
    return metadataCache.get(normalized) ?? null;
  }

  const existing = metadataInFlight.get(normalized);
  if (existing) return existing;

  const request = (async () => {
    try {
      const res = await fetch(`https://api.mixcloud.com${encodeURI(normalized)}`);
      if (!res.ok) {
        metadataCache.set(normalized, null);
        return null;
      }

      const data = (await res.json()) as {
        name?: string;
        description?: string;
        audio_length?: number;
        pictures?: Record<string, string>;
        tags?: Array<{ name?: string }>;
        user?: {
          name?: string;
          url?: string;
          username?: string;
          pictures?: Record<string, string>;
        };
      };

      const picUrl =
        data.pictures?.extra_large ||
        data.pictures?.large ||
        data.pictures?.['640wx640'] ||
        data.pictures?.['320wx320'] ||
        data.user?.pictures?.extra_large ||
        data.user?.pictures?.large ||
        null;

      const audioLen =
        typeof data.audio_length === 'number' && data.audio_length > 0
          ? data.audio_length
          : 3600;

      const tags = (data.tags ?? [])
        .map((t) => (t.name ?? '').trim())
        .filter(Boolean)
        .slice(0, 4);

      const djName = (data.user?.name || pathSegments[0]).trim();
      const creatorProfileUrl =
        data.user?.url || `https://www.mixcloud.com/${pathSegments[0]}/`;

      const metadata: MixcloudShowMetadata = {
        cloudcastKey: normalized,
        title: (data.name || pathSegments[1].replace(/-/g, ' ')).trim(),
        djName,
        creatorProfileUrl,
        coverArt: picUrl,
        durationSeconds: audioLen,
        duration: formatTimecode(audioLen),
        tags,
        description: (data.description ?? '').trim(),
      };

      metadataCache.set(normalized, metadata);
      artworkCache.set(normalized, picUrl);
      return metadata;
    } catch {
      metadataCache.set(normalized, null);
      return null;
    } finally {
      metadataInFlight.delete(normalized);
    }
  })();

  metadataInFlight.set(normalized, request);
  return request;
}

export async function fetchMixcloudArtwork(cloudcastKey?: string): Promise<string | null> {
  if (!cloudcastKey) return null;
  const normalized = normalizeCloudcastKey(cloudcastKey);
  if (artworkCache.has(normalized)) {
    return artworkCache.get(normalized) ?? null;
  }

  const existing = artworkInFlight.get(normalized);
  if (existing) return existing;

  const request = (async () => {
    const meta = await fetchMixcloudMetadata(normalized);
    if (meta) return meta.coverArt;
    artworkCache.set(normalized, null);
    return null;
  })().finally(() => {
    artworkInFlight.delete(normalized);
  });

  artworkInFlight.set(normalized, request);
  return request;
}


export interface SoundCloudMetadata {
  title: string;
  djName: string;
  creatorProfileUrl: string;
  coverArt: string;
  description: string;
}

// SoundCloud's public oEmbed endpoint. It does not return duration or tags.
export async function fetchSoundCloudMetadata(url: string): Promise<SoundCloudMetadata | null> {
  try {
    const res = await fetch(
      `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(url)}`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      title?: string;
      description?: string;
      author_name?: string;
      author_url?: string;
      thumbnail_url?: string;
    };
    const djName = (data.author_name ?? '').trim();
    const rawTitle = (data.title ?? '').trim();
    const suffix = ` by ${djName}`;
    return {
      title: djName && rawTitle.endsWith(suffix) ? rawTitle.slice(0, -suffix.length) : rawTitle,
      djName,
      creatorProfileUrl: data.author_url ?? '',
      coverArt: data.thumbnail_url ?? '',
      // oEmbed descriptions contain HTML; DOMParser extracts the text without running it.
      description: (
        new DOMParser().parseFromString(data.description ?? '', 'text/html').body.textContent ?? ''
      ).trim(),
    };
  } catch {
    return null;
  }
}
