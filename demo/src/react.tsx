import type { MatteboxSource } from '@mattebox/videojs';
import { createMatteboxVideo, type MatteboxVideoComponent } from '@mattebox/videojs/react';
import { StrictMode, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { AutoPlayer } from '../../examples/react/auto-skin.js';
import { createDemo, type Demo } from './page.js';
import { REACT_ENTRIES } from './react-entries.js';
import { reactProject } from './react-project.js';

/** The source the player shows. The shared page sets it, and the component reads it. */
function sourceStore() {
  /** Undefined before the first load. */
  let source: MatteboxSource | null | undefined;
  const listeners = new Set<() => void>();
  return {
    get: (): MatteboxSource | null | undefined => source,
    set(next: MatteboxSource | null): void {
      source = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const store = sourceStore();

function Player({ MatteboxVideo, demo }: { MatteboxVideo: MatteboxVideoComponent; demo: Demo }) {
  const source = useSyncExternalStore(store.subscribe, store.get);
  if (source === undefined) return null;
  // The components of the examples, as a page of your own uses them.
  return (
    <AutoPlayer className="skin">
      <MatteboxVideo source={source} mediaRef={demo.attach} playsInline muted />
    </AutoPlayer>
  );
}

async function main(): Promise<void> {
  const demo = await createDemo('react', reactProject);
  const { composition } = demo;

  // A preset alone is one import, which gives the component. With added
  // stages, the factory gives it. The factory runs once, outside a component.
  const MatteboxVideo =
    composition.added.length === 0
      ? (await REACT_ENTRIES[composition.preset]()).MatteboxVideo
      : createMatteboxVideo({ stages: composition.stages });

  createRoot(demo.stage).render(
    <StrictMode>
      <Player MatteboxVideo={MatteboxVideo} demo={demo} />
    </StrictMode>,
  );
  demo.start({ load: store.set });
}

void main();
