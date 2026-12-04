/** One link between the engine and a Video.js list, kept while the engine holds the element. */
export interface Bridge {
  /** Reads the engine again. The engine has no event for an unload or a failed load. */
  sync(): void;
  /** Removes every listener and empties the list. */
  dispose(): void;
}
