import { MODULE_ID } from './config.js';

export function defaultGuildData() {
  return {
    enabled: false,
    channelId: null,
    categories: {
      messages: true,
      moderation: true,
      leaves: true,
      roles: true,
    },
    ignoreBots: true,
    ignoreAdmins: false,
    ignoredChannels: [],
  };
}

function normalize(data) {
  const base = defaultGuildData();
  return {
    enabled: Boolean(data?.enabled),
    channelId: data?.channelId ?? null,
    categories: { ...base.categories, ...(data?.categories ?? {}) },
    ignoreBots: data?.ignoreBots !== false,
    ignoreAdmins: Boolean(data?.ignoreAdmins),
    ignoredChannels: Array.isArray(data?.ignoredChannels)
      ? data.ignoredChannels.filter((id) => typeof id === 'string' && id.trim())
      : [],
  };
}

export class LogsStore {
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

  async listEnabledGuilds() {
    const all = await this.#all();
    return Object.entries(all).filter(([, data]) => data?.enabled).map(([guildId]) => guildId);
  }
}

export function getStore(client) {
  return new LogsStore(client.storage);
}
