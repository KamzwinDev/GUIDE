export class UpdateQueue {
  constructor(logger) {
    this.logger = logger;
    this.states = new Map();
  }

  schedule(key, task, { delay = 250 } = {}) {
    const state = this.states.get(key) ?? { running: false, timer: null, pending: false, task: null };
    state.task = task;
    if (state.timer) clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      state.timer = null;
      this.#drain(key);
    }, delay);
    this.states.set(key, state);
  }

  async #drain(key) {
    const state = this.states.get(key);
    if (!state || state.running) {
      if (state) state.pending = true;
      return;
    }

    state.running = true;
    state.pending = false;
    const task = state.task;
    state.task = null;

    try {
      await task();
    } catch (error) {
      this.logger.error('UpdateQueue', `Échec d'actualisation pour ${key}: ${error.message}`);
    } finally {
      state.running = false;
      if (state.pending && state.task) {
        this.states.set(key, state);
        this.#drain(key);
      } else if (!state.timer) {
        this.states.delete(key);
      }
    }
  }
}
