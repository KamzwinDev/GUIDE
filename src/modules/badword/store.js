import { DEFAULT_SANCTIONS, LIMITS, MODULE_ID } from './config.js';

export function defaultGuildData() {
  return {
    enabled: false,
    logChannelId: null,
    words: [],
    exemptRoles: [],
    exemptChannels: [],
    exemptMembers: [],
    exemptAdmins: true,
    antiEvasion: true,
    sanctions: { ...DEFAULT_SANCTIONS },
  };
}

function normalize(data) {
  const base = defaultGuildData();
  const list = (value) => (Array.isArray(value) ? value.filter((entry) => typeof entry === 'string' && entry.trim()) : []);
  const words = Array.isArray(data?.words)
    ? data.words
      .filter((entry) => entry && typeof entry.value === 'string' && entry.value.trim())
      .slice(0, LIMITS.maxWords)
      .map((entry) => ({
        id: String(entry.id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`),
        value: entry.value.trim(),
        mode: entry.mode === 'regex' ? 'regex' : 'word',
        label: typeof entry.label === 'string' ? entry.label.trim().slice(0, 60) : '',
        enabled: entry.enabled !== false,
      }))
    : [];

  return {
    enabled: Boolean(data?.enabled),
    logChannelId: data?.logChannelId ?? null,
    words,
    exemptRoles: list(data?.exemptRoles),
    exemptChannels: list(data?.exemptChannels),
    exemptMembers: list(data?.exemptMembers),
    exemptAdmins: data?.exemptAdmins !== false,
    antiEvasion: data?.antiEvasion !== false,
    sanctions: { ...DEFAULT_SANCTIONS, ...(data?.sanctions ?? {}) },
  };
}

export class BadwordStore {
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
  return new BadwordStore(client.storage);
}

export function createEntryId() {
  return `bw_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
