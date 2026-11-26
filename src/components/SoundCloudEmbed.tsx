import { useEffect, useRef, useState } from 'react';
import { buildSoundCloudEmbedSrc, ensureSoundCloudWidgetApi } from '../utils/widgetApis';

export interface SoundCloudControls {
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
}

interface SoundCloudEmbedProps {
  url: string;
  title: string;
  autoPlay: boolean;
  onReady: (controls: SoundCloudControls | null) => void;
  onPlayingChange: (playing: boolean) => void;
  onProgress: (seconds: number) => void;
  onDuration: (seconds: number) => void;
  onEnded: () => void;
  onError: () => void;
}

// One widget per track: render with key={url} so a new mix gets a fresh iframe.
export function SoundCloudEmbed(props: SoundCloudEmbedProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [src] = useState(() => buildSoundCloudEmbedSrc(props.url, props.autoPlay));

  const callbacks = useRef(props);
  callbacks.current = props;

  useEffect(() => {
    let cancelled = false;

    void ensureSoundCloudWidgetApi().then((available) => {
      const api = window.SC?.Widget;
      if (cancelled) return;
      if (!available || !api || !iframeRef.current) {
        callbacks.current.onError();
        return;
      }

      const widget = api(iframeRef.current);
      const events = api.Events;
      const on = (name: string, listener: Parameters<typeof widget.bind>[1]) =>
        widget.bind(name, (data) => {
          if (!cancelled) listener(data);
        });

      on(events.READY, () => {
        widget.getDuration((ms) => {
          if (!cancelled && ms > 0) callbacks.current.onDuration(ms / 1000);
        });
        callbacks.current.onReady({
          play: () => widget.play(),
          pause: () => widget.pause(),
          seek: (seconds) => widget.seekTo(seconds * 1000),
        });
      });
      on(events.PLAY, () => callbacks.current.onPlayingChange(true));
      on(events.PAUSE, () => callbacks.current.onPlayingChange(false));
      on(events.PLAY_PROGRESS, (data) => {
        callbacks.current.onProgress((data?.currentPosition ?? 0) / 1000);
      });
      on(events.FINISH, () => callbacks.current.onEnded());
      on(events.ERROR, () => callbacks.current.onError());
    });

    return () => {
      cancelled = true;
      callbacks.current.onReady(null);
    };
  }, []);

  return (
    <iframe
      ref={iframeRef}
      title={props.title}
      src={src}
      width="100%"
      height="70"
      frameBorder="0"
      scrolling="no"
      allow="autoplay; encrypted-media"
      className="w-full h-[70px] block"
    />
  );
}
