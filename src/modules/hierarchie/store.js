import { randomBytes } from 'node:crypto';
import {
  CATEGORY_EMOJI_PRESETS,
  DEFAULT_APPEARANCE,
  MODULE_ID,
  ROLE_EMOJI_ORDER,
} from './config.js';

export function createCategoryId() {
  return `cat_${Date.now().toString(36)}${randomBytes(2).toString('hex')}`;
}

export function defaultGuildData() {
  return {
    installed: false,
    channelId: null,
    messageId: null,
    autoRefresh: false,
    categories: [
      {
        id: 'owner',
        name: 'Owner',
        emoji: CATEGORY_EMOJI_PRESETS.owner,
        priority: 2,
        roles: [
          { id: '1563662886126223380', emoji: '<a:ensoleillement:1586562127030915233>' },
          { id: '1586533852892110999', emoji: '<a:saillant:1586562139878072532>' },
        ],
      },
      {
        id: 'staff',
        name: 'Staff',
        emoji: CATEGORY_EMOJI_PRESETS.staff,
        priority: 1,
        roles: [
          { id: '1586556815611658373', emoji: '<a:eclipse:1586562072370741478>' },
          { id: '1586557370371280896', emoji: '<a:soleil:1586562151969984572>' },
        ],
      },
    ],
    appearance: { ...DEFAULT_APPEARANCE },
  };
}

function normalize(data) {
  const base = defaultGuildData();
  return {
    installed: Boolean(data?.installed),
    channelId: data?.channelId ?? null,
    messageId: data?.messageId ?? null,
    autoRefresh: Boolean(data?.autoRefresh),
    categories: Array.isArray(data?.categories) ? data.categories : base.categories,
    appearance: { ...DEFAULT_APPEARANCE, ...(data?.appearance ?? {}) },
  };
}

export class HierarchyStore {
  constructor(storage) {
    this.storage = storage;
  }

  async #all() {
    return (await this.storage.read(MODULE_ID, { guilds: {} }))?.guilds ?? {};
  }

  async get(guildId) {
    const all = await this.#all();
    return normalize(all[guildId]);
  }

  async update(guildId, mutator) {
    return this.storage.update(MODULE_ID, (file) => {
      file.guilds ??= {};
      const current = normalize(file.guilds[guildId]);
      const result = mutator(current);
      file.guilds[guildId] = result === undefined ? current : result;
      return file;
    }, { guilds: {} }).then(() => this.get(guildId));
  }

  async listInstalledGuilds() {
    const all = await this.#all();
    return Object.entries(all).filter(([, data]) => data?.installed).map(([guildId]) => guildId);
  }

  nextRoleEmoji(data) {
    const count = data.categories.reduce((sum, category) => sum + category.roles.length, 0);
    return ROLE_EMOJI_ORDER[count % ROLE_EMOJI_ORDER.length];
  }

  findCategory(data, categoryId) {
    return data.categories.find((category) => category.id === categoryId) ?? null;
  }
}
