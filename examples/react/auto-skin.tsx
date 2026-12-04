import '@videojs/react/video/skin.css';
import '@videojs/react/live-video/skin.css';
import { createPlayer, liveFeature, streamTypeFeature, videoFeatures } from '@videojs/react';
import { LiveVideoSkin, type LiveVideoSkinProps } from '@videojs/react/live-video';
import { VideoSkin } from '@videojs/react/video';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

// One player with the features of both stock players of Video.js, and the stream type.
const features = [...videoFeatures, liveFeature, streamTypeFeature];
const { Player, usePlayer } = createPlayer({ features });

/** The stock skin of the stream type, around the same media. */
function AutoSkin({ children, ...props }: LiveVideoSkinProps) {
  const type = usePlayer((state) => state.streamType);
  const [live, setLive] = useState(false);
  // An unknown type keeps the skin.
  if (type !== 'unknown' && live !== (type === 'live')) setLive(type === 'live');

  // The media renders into one element, which moves to the current skin. It never mounts again.
  const [holder, setHolder] = useState<Element>();
  useEffect(() => setHolder(document.createElement('slot')), []);
  const place = useCallback((slot: Element | null) => holder && slot?.append(holder), [holder]);

  const Skin = live ? LiveVideoSkin : VideoSkin;
  return (
    <>
      <Skin {...props}>
        <slot ref={place} />
      </Skin>
      {holder && createPortal(children, holder)}
    </>
  );
}

/** A player with the stock skin of the stream type. Its child is the media, its props go to the skin. */
export function AutoPlayer(props: LiveVideoSkinProps) {
  return (
    <Player>
      <AutoSkin {...props} />
    </Player>
  );
}
