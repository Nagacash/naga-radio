export interface SwitchableWidget {
  load: (key: string, startPlaying?: boolean) => Promise<void> | void;
  play: () => Promise<void> | void;
  getIsPaused?: () => Promise<boolean>;
  seek?: (seconds: number) => Promise<unknown> | void;
}

export type SwitchResult = 'playing' | 'loaded' | 'blocked' | 'failed' | 'superseded';

const LOAD_TIMEOUT_MS = 8000;
const CHECK_DELAY_MS = 2500;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Loads one track, then confirms it is really playing instead of assuming it. */
export async function switchTrack(
  widget: SwitchableWidget,
  key: string,
  // Read when needed: the listener may press pause while the track is still loading.
  wantsPlay: () => boolean,
  isStale: () => boolean,
  wait: (ms: number) => Promise<void> = sleep,
  startAt: () => number = () => 0
): Promise<SwitchResult> {
  // Mixcloud can carry the previous track's position into the next one. Seek only once it
  // is playing: seeking a track that has not started leaves the play button unresponsive.
  const settle = async (result: SwitchResult): Promise<SwitchResult> => {
    try {
      await widget.seek?.(startAt());
    } catch {
      // Some shows do not allow seeking; they play from wherever Mixcloud starts them.
    }
    return isStale() ? 'superseded' : result;
  };

  if (isStale()) return 'superseded';
  try {
    const timedOut = wait(LOAD_TIMEOUT_MS).then(() => {
      throw new Error('load timeout');
    });
    // Load silently: a load told to autoplay cannot be called back.
    await Promise.race([widget.load(key, false), timedOut]);
  } catch {
    return isStale() ? 'superseded' : 'failed';
  }
  if (isStale()) return 'superseded';
  if (!wantsPlay()) return 'loaded';
  await widget.play();
  if (!widget.getIsPaused) return settle('playing');

  // One retry: a play command sent while the track is still buffering can be lost.
  for (let attempt = 0; attempt < 2; attempt++) {
    await wait(CHECK_DELAY_MS);
    if (isStale()) return 'superseded';
    if (!wantsPlay()) return 'loaded';
    if (!(await widget.getIsPaused())) return settle('playing');
    if (attempt === 0) await widget.play();
  }
  return 'blocked';
}
