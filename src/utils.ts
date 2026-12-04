// Small functions that know nothing of the engine and nothing of Video.js.

/** What `listen` takes: an element, or a track list of the browser or of Video.js. */
type Listenable = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;

/** An object without the keys that hold `undefined`. */
type Defined<T> = { [K in keyof T]?: Exclude<T[K], undefined> };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Whether two values hold the same data. Objects and arrays compare member by
 * member. A missing key equals one that holds `undefined`. Every other value,
 * a function included, equals only itself.
 */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!isObject(a) || !isObject(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => deepEqual(a[key], b[key]));
}

/** Returns a copy of an object without the keys that hold `undefined`. */
export function defined<T extends object>(object: T): Defined<T> {
  const entries = Object.entries(object).filter(([, value]) => value !== undefined);
  return Object.fromEntries(entries) as Defined<T>;
}

/** Adds one listener for several event types. Returns the function that removes it. */
export function listen(
  target: Listenable,
  types: readonly string[],
  listener: (event: Event) => void,
): () => void {
  for (const type of types) target.addEventListener(type, listener);
  return () => {
    for (const type of types) target.removeEventListener(type, listener);
  };
}
