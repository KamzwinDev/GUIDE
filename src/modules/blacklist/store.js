import { MODULE_ID } from './config.js';

export function defaultGuildData() {
  return {
    entries: [],
  };
}

function normalize(data) {
  const entries = Array.isArray(data?.entries)
    ? data.entries
      .filter((entry) => entry && /^\d{17,20}$/.test(String(entry.userId ?? '')))
      .map((entry) => ({
        userId: String(entry.userId),
        username: typeof entry.username === 'string' && entry.username.trim() ? entry.username.trim() : 'inconnu',
        reason: typeof entry.reason === 'string' && entry.reason.trim() ? entry.reason.trim().slice(0, 500) : '',
        addedBy: typeof entry.addedBy === 'string' && entry.addedBy ? entry.addedBy : null,
        addedAt: Number.isFinite(entry.addedAt) ? entry.addedAt : Date.now(),
      }))
    : [];

  const seen = new Set();
  return {
    entries: entries.filter((entry) => {
      if (seen.has(entry.userId)) return false;
      seen.add(entry.userId);
      return true;
    }),
  };
}

export class BlacklistStore {
  constructor(storage) {
    this.storage = storage;
  }

  async #all() {
    return (await this.storage.read(MODULE_ID, { guilds: {} }))?.guilds ?? {};
  }

  async get(guildId) {
    return normalize((await this.#all())[guildId]);
  }

  async update(guildId, mutator) {
    await this.storage.update(MODULE_ID, (file) => {
      file.guilds ??= {};
      const current = normalize(file.guilds[guildId]);
      const result = mutator(current);
      file.guilds[guildId] = normalize(result === undefined ? current : result);
      return file;
    }, { guilds: {} });
    return this.get(guildId);
  }

  async listGuildIds() {
    return Object.keys(await this.#all());
  }
}

export function getStore(client) {
  return new BlacklistStore(client.storage);
}
