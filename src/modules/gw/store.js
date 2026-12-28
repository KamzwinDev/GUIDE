import { MODULE_ID } from './config.js';

export function defaultGuildData() {
  return {
    giveaways: [],
  };
}

function normalize(gw) {
  if (!gw || typeof gw.id !== 'string') return null;
  return {
    id: gw.id,
    channelId: typeof gw.channelId === 'string' ? gw.channelId : null,
    messageId: typeof gw.messageId === 'string' ? gw.messageId : null,
    hostId: typeof gw.hostId === 'string' ? gw.hostId : null,
    prize: typeof gw.prize === 'string' ? gw.prize : 'Récompense',
    endsAt: Number.isFinite(gw.endsAt) ? gw.endsAt : Date.now(),
    conditions: {
      requiredRoleId: typeof gw.conditions?.requiredRoleId === 'string' ? gw.conditions.requiredRoleId : null,
      forbiddenRoleId: typeof gw.conditions?.forbiddenRoleId === 'string' ? gw.conditions.forbiddenRoleId : null,
      voiceMode: ['whole', 'end'].includes(gw.conditions?.voiceMode)
        ? gw.conditions.voiceMode
        : (gw.conditions?.requireVoice ? 'whole' : 'none'),
      requireVoice: Boolean(gw.conditions?.requireVoice) || gw.conditions?.voiceMode === 'whole',
      minMessages: Number.isFinite(gw.conditions?.minMessages) ? Math.max(0, gw.conditions.minMessages) : 0,
      minServerDays: Number.isFinite(gw.conditions?.minServerDays) ? Math.max(0, gw.conditions.minServerDays) : 0,
      minAccountDays: Number.isFinite(gw.conditions?.minAccountDays) ? Math.max(0, gw.conditions.minAccountDays) : 0,
    },
    entries: Array.isArray(gw.entries) ? gw.entries.filter((id) => typeof id === 'string') : [],
    tried: Array.isArray(gw.tried) ? gw.tried.filter((id) => typeof id === 'string') : [],
    status: gw.status === 'ended' ? 'ended' : 'active',
    winnerId: typeof gw.winnerId === 'string' ? gw.winnerId : null,
  };
}

function normalizeData(data) {
  return {
    giveaways: (Array.isArray(data?.giveaways) ? data.giveaways : [])
      .map(normalize)
      .filter(Boolean),
  };
}

export class GwStore {
  constructor(storage) {
    this.storage = storage;
  }

  async #all() {
    return (await this.storage.read(MODULE_ID, { guilds: {} }))?.guilds ?? {};
  }

  async get(guildId) {
    return normalizeData((await this.#all())[guildId]);
  }

  async update(guildId, mutator) {
    await this.storage.update(MODULE_ID, (file) => {
      file.guilds ??= {};
      const current = normalizeData(file.guilds[guildId]);
      const result = mutator(current);
      file.guilds[guildId] = normalizeData(result === undefined ? current : result);
      return file;
    }, { guilds: {} });
    return this.get(guildId);
  }

  async listGuildIds() {
    return Object.keys(await this.#all());
  }
}

export function getStore(client) {
  return new GwStore(client.storage);
}

export function createGiveawayId() {
  return `gw_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
