import { DEFAULT_RPC, MODULE_ID } from './config.js';

function normalize(data) {
  const base = DEFAULT_RPC;
  const activity = data?.activity ?? {};
  return {
    status: data?.status ?? base.status,
    activity: {
      name: activity.name ?? base.activity.name,
      type: Number.isInteger(activity.type) ? activity.type : base.activity.type,
      details: activity.details ?? base.activity.details,
      state: activity.state ?? base.activity.state,
      emoji: activity.emoji ?? base.activity.emoji,
      url: activity.url ?? base.activity.url,
      buttons: Array.isArray(activity.buttons) ? activity.buttons : [],
      timestampStart: activity.timestampStart ?? null,
    },
  };
}

export class RpcStore {
  constructor(storage) {
    this.storage = storage;
  }

  async get() {
    return normalize(await this.storage.read(MODULE_ID, DEFAULT_RPC));
  }

  async update(mutator) {
    await this.storage.update(MODULE_ID, (file) => {
      const current = normalize(file);
      const result = mutator(current);
      return result === undefined ? current : normalize(result);
    }, DEFAULT_RPC);
    return this.get();
  }
}

export function getStore(client) {
  return new RpcStore(client.storage);
}
