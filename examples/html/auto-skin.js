import '@videojs/html/video/skin';
import '@videojs/html/live-video/skin';
import { createPlayer, liveFeature, videoFeatures } from '@videojs/html';

// One player with the features of both stock players of Video.js.
const { PlayerElement } = createPlayer({ features: [...videoFeatures, liveFeature] });
class AutoPlayer extends PlayerElement {
  constructor() {
    super();
    // The event does not bubble. Listen only inside this player.
    this.addEventListener('streamtypechange', swap, true);
  }
}
customElements.define('auto-player', AutoPlayer);

const SKINS = { 'on-demand': 'video-skin', live: 'live-video-skin' };

/** Puts the stock skin of the stream type around the media element. */
function swap({ target: media }) {
  const tag = SKINS[media.streamType];
  const old = media.closest('video-skin, live-video-skin');
  if (!tag || !old || old.localName === tag) return;
  const skin = document.createElement(tag);
  for (const { name, value } of old.attributes) skin.setAttribute(name, value);
  skin.append(...old.childNodes);
  old.replaceWith(skin);
}
