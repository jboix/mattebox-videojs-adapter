import type { MatteboxAdapter } from '@mattebox/videojs';
import { MatteboxVideo } from '@mattebox/videojs/react/hls';
import { LiveVideoPlayer, LiveVideoSkin } from '@videojs/react/live-video';
import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { mountDvr } from '../../examples/dvr.js';
import { STREAMS, track, unmountAll, until } from './helpers.js';

afterEach(unmountAll);

function Page({ src }: { src: string }) {
  const [media, setMedia] = useState<MatteboxAdapter | null>(null);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (media && host.current) return mountDvr(media, host.current);
  }, [media]);
  return (
    <>
      <LiveVideoPlayer>
        <LiveVideoSkin>
          <MatteboxVideo src={src} mediaRef={setMedia} muted playsInline />
        </LiveVideoSkin>
      </LiveVideoPlayer>
      <div ref={host} />
    </>
  );
}

it('mounts one clock in StrictMode and hides it after switching to VOD', async () => {
  const host = track(document.createElement('div'));
  document.body.append(host);
  const root = createRoot(host);
  const show = (src: string) =>
    root.render(
      <StrictMode>
        <Page src={src} />
      </StrictMode>,
    );
  try {
    show(STREAMS.liveEvent());
    await until(() => !!host.querySelector('time')?.textContent, 'the broadcast clock');
    expect(host.querySelectorAll('input[type=range]')).toHaveLength(1);
    show(STREAMS.hls);
    await until(
      () => host.querySelector('time')?.parentElement?.hidden === true,
      'the hidden controls',
    );
  } finally {
    root.unmount();
  }
});
