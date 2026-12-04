// Engine calls can finish after a later render changed the requested element.
export class EngineLifecycle {
  #scheduled = false;
  #busy = false;
  #stale = false;
  #pass: () => Promise<void>;
  #fail: (error: unknown) => void;

  constructor(pass: () => Promise<void>, fail: (error: unknown) => void) {
    this.#pass = pass;
    this.#fail = fail;
  }

  get stale(): boolean {
    return this.#stale;
  }

  schedule(): void {
    // Combine source writes and React's detach and attach in one task.
    if (this.#scheduled) return;
    this.#scheduled = true;
    queueMicrotask(() => {
      this.#scheduled = false;
      void this.run();
    });
  }

  async run(): Promise<void> {
    if (this.#busy) {
      this.#stale = true;
      return;
    }
    this.#busy = true;
    try {
      do {
        this.#stale = false;
        try {
          await this.#pass();
        } catch (error) {
          // A failed attach for a previous render must not discard the next request.
          if (!this.#stale) this.#fail(error);
        }
      } while (this.#stale);
    } finally {
      this.#busy = false;
    }
  }
}
