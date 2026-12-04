import { defineMatteboxVideo, type MatteboxVideoElement } from '@mattebox/videojs/html';
import markup from '../../examples/html/auto-skin.html?raw';
import { HTML_ENTRIES } from './html-entries.js';
import { htmlProject } from './html-project.js';
import { createDemo } from './page.js';

async function main(): Promise<void> {
  const demo = await createDemo('html', htmlProject);
  const { composition } = demo;

  // The script of the stock skins, as the examples have it. It registers the
  // player, which comes before the media element, as on a page of your own.
  // @ts-expect-error The script is plain JavaScript for a page, and has no types.
  await import('../../examples/html/auto-skin.js');
  // A preset alone is one import, which registers `<mattebox-video>`. With
  // added stages, the factory registers it with the stages of the page.
  if (composition.added.length === 0) await HTML_ENTRIES[composition.preset]();
  else defineMatteboxVideo({ stages: composition.stages });

  const template = document.createElement('template');
  // The markup of the example, as it is in its file.
  template.innerHTML = markup;
  const media = template.content.querySelector('mattebox-video') as MatteboxVideoElement;
  // The page gives the element its source below.
  media.removeAttribute('src');
  // The page plays on arrival, which a browser allows for a muted video.
  media.toggleAttribute('muted', true);
  demo.stage.replaceChildren(template.content);
  demo.attach(media);

  demo.start({
    load(source) {
      media.source = source;
    },
  });
}

void main();
