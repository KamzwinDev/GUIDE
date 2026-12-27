import { MessageFlags } from 'discord.js';
import { BotError } from '../../core/Errors.js';
import { ACCENT_COLORS, CATEGORY_EMOJI_PRESETS, EMOJI_PATTERN } from './config.js';
import { buildModal } from './modals.js';
import { buildHelpPanel, buildMainPanel } from './panel.js';
import { createCategoryId } from './store.js';
import { getStore, install, scheduleRefresh, uninstall } from './updater.js';
import { buildInstallPanel } from './views/install.js';
import {
  buildAppearancePanel,
  buildCategoryEmojiPanel,
  buildCategoryPanel,
  buildConfigPanel,
  buildRoleEmojiPanel,
} from './views/config.js';

function validateEmoji(emoji, guild) {
  const value = String(emoji ?? '').trim();
  if (!EMOJI_PATTERN.test(value)) {
    throw new BotError('Utilise un emoji personnalisé du serveur au format <:nom:id> ou <a:nom:id>.');
  }
  const id = value.slice(value.lastIndexOf(':') + 1, -1);
  if (!guild.emojis.cache.has(id)) {
    throw new BotError('Cet emoji ne fait pas partie de ce serveur.');
  }
  return value;
}

async function render(interaction, payload) {
  const ephemeral = Boolean(payload.flags & MessageFlags.Ephemeral);
  const fromEphemeral = Boolean(interaction.message?.flags?.has(MessageFlags.Ephemeral));

  if (interaction.isModalSubmit()) {
    return interaction.update(payload);
  }
  if (fromEphemeral === ephemeral && interaction.message) {
    return interaction.update(payload);
  }
  return interaction.reply(payload);
}

async function mutate(client, guildId, updater, note = 'Configuration enregistrée.') {
  const store = getStore(client);
  await store.update(guildId, updater);
  scheduleRefresh(client, guildId, 0);
  return note;
}

export async function handleInteraction(interaction, { client, parts }) {
  const [action, sub, ...rest] = parts;
  const isPublicView = action === 'panel' || action === 'aide';
  if (!isPublicView) client.permissions.assertAdmin(interaction.member);

  const guild = interaction.guild;
  const guildId = interaction.guildId;
  const iconsDir = client.settings.iconsDir;
  const store = getStore(client);
  const data = await store.get(guildId);
  const ephemeral = Boolean(interaction.message?.flags?.has(MessageFlags.Ephemeral));

  if (action === 'panel') {
    return render(interaction, await buildMainPanel(iconsDir, { ephemeral }));
  }
  if (action === 'aide') {
    return render(interaction, await buildHelpPanel(iconsDir));
  }

  if (action === 'install') {
    if (!sub) return render(interaction, await buildInstallPanel(iconsDir, data));

    if (sub === 'select') {
      const channelId = interaction.values?.[0];
      const channel = await guild.channels.fetch(channelId).catch(() => null);
      client.permissions.assertBotChannel(channel, guild);
      return render(interaction, await buildInstallPanel(iconsDir, data, { selectedChannelId: channelId }));
    }
    if (sub === 'confirm') {
      const channel = await guild.channels.fetch(rest[0]).catch(() => null);
      client.permissions.assertBotChannel(channel, guild);
      const result = await install(client, guild, channel);
      const updated = await store.get(guildId);
      const note = result === 'already'
        ? 'Déjà installé : le message existant a été actualisé.'
        : 'Installation terminée et actualisations activées.';
      return render(interaction, await buildInstallPanel(iconsDir, updated, { note }));
    }
    if (sub === 'uninstall') {
      if (rest[0] === 'yes') {
        await uninstall(client, guild);
        return render(interaction, await buildInstallPanel(iconsDir, await store.get(guildId), {
          note: 'Module désinstallé.',
        }));
      }
      if (rest[0] === 'no') return render(interaction, await buildInstallPanel(iconsDir, data));
      return render(interaction, await buildInstallPanel(iconsDir, data, { confirmDelete: true }));
    }
  }

  if (action === 'config') {
    if (!sub) return render(interaction, await buildConfigPanel(iconsDir, data, { ephemeral: true }));

    if (sub === 'select') {
      return render(interaction, await buildCategoryPanel(iconsDir, guild, data, interaction.values[0]));
    }
    if (sub === 'newcat') {
      return interaction.showModal(buildModal('newcat'));
    }
    if (sub === 'appearance') {
      return render(interaction, await buildAppearancePanel(iconsDir, data));
    }
    if (sub === 'refresh') {
      scheduleRefresh(client, guildId, 0);
      return render(interaction, await buildConfigPanel(iconsDir, data, { note: 'Embed actualisé.' }));
    }
    if (sub === 'category') {
      return render(interaction, await buildCategoryPanel(iconsDir, guild, data, rest[0]));
    }
    if (sub === 'addroles') {
      const categoryId = rest[0];
      const note = await mutate(client, guildId, (current) => {
        const category = current.categories.find((entry) => entry.id === categoryId);
        if (!category) throw new BotError('Catégorie introuvable.');
        let added = 0;
        for (const roleId of interaction.values) {
          if (!guild.roles.cache.has(roleId)) continue;
          if (category.roles.some((entry) => entry.id === roleId)) continue;
          category.roles.push({ id: roleId, emoji: store.nextRoleEmoji(current) });
          added += 1;
        }
        if (!added) throw new BotError('Aucun nouveau rôle à ajouter.');
      }, 'Rôles associés.');
      return render(interaction, await buildCategoryPanel(iconsDir, guild, await store.get(guildId), categoryId, { note }));
    }
    if (sub === 'removeroles') {
      const categoryId = rest[0];
      const note = await mutate(client, guildId, (current) => {
        const category = current.categories.find((entry) => entry.id === categoryId);
        if (!category) throw new BotError('Catégorie introuvable.');
        const toRemove = new Set(interaction.values);
        category.roles = category.roles.filter((entry) => !toRemove.has(entry.id));
      }, 'Rôles retirés.');
      return render(interaction, await buildCategoryPanel(iconsDir, guild, await store.get(guildId), categoryId, { note }));
    }
    if (sub === 'roleemoji') {
      const categoryId = rest[0];
      const roleId = interaction.values[0];
      return render(interaction, await buildRoleEmojiPanel(iconsDir, guild, data, categoryId, roleId));
    }
    if (sub === 'setroleemoji') {
      const [categoryId, roleId] = rest;
      const emoji = validateEmoji(interaction.values[0], guild);
      const note = await mutate(client, guildId, (current) => {
        const category = current.categories.find((entry) => entry.id === categoryId);
        const role = category?.roles.find((entry) => entry.id === roleId);
        if (!role) throw new BotError('Rôle introuvable dans cette catégorie.');
        role.emoji = emoji;
      }, 'Emoji du rôle mis à jour.');
      return render(interaction, await buildRoleEmojiPanel(iconsDir, guild, await store.get(guildId), categoryId, roleId, { note }));
    }
    if (sub === 'catemoji') {
      return render(interaction, await buildCategoryEmojiPanel(iconsDir, data, rest[0]));
    }
    if (sub === 'setcatemoji') {
      const categoryId = rest[0];
      const emoji = validateEmoji(interaction.values[0], guild);
      const note = await mutate(client, guildId, (current) => {
        const category = current.categories.find((entry) => entry.id === categoryId);
        if (!category) throw new BotError('Catégorie introuvable.');
        category.emoji = emoji;
      }, 'Emoji de la catégorie mis à jour.');
      return render(interaction, await buildCategoryEmojiPanel(iconsDir, await store.get(guildId), categoryId, { note }));
    }
    if (sub === 'deletecat') {
      const [categoryId, confirmation] = rest;
      if (confirmation !== 'yes') {
        return render(interaction, await buildCategoryPanel(iconsDir, guild, data, categoryId, { confirmDelete: true }));
      }
      const note = await mutate(client, guildId, (current) => {
        current.categories = current.categories.filter((entry) => entry.id !== categoryId);
      }, 'Catégorie supprimée.');
      return render(interaction, await buildConfigPanel(iconsDir, await store.get(guildId), { note }));
    }
    if (sub === 'appear') {
      const setting = rest[0];
      if (setting === 'color') {
        const key = interaction.values[0];
        if (!(key in ACCENT_COLORS)) throw new BotError('Couleur inconnue.');
        const note = await mutate(client, guildId, (current) => {
          current.appearance.accentColor = ACCENT_COLORS[key];
        }, 'Couleur d’accent mise à jour.');
        return render(interaction, await buildAppearancePanel(iconsDir, await store.get(guildId), { note }));
      }
      const fieldMap = {
        dividers: 'showDividers',
        empty: 'showEmptyCategories',
        bold: 'boldHeadings',
      };
      const field = fieldMap[setting];
      if (!field) throw new BotError('Réglage inconnu.');
      const note = await mutate(client, guildId, (current) => {
        current.appearance[field] = !current.appearance[field];
      }, 'Apparence mise à jour.');
      return render(interaction, await buildAppearancePanel(iconsDir, await store.get(guildId), { note }));
    }
  }

  if (action === 'modal') {
    const modal = buildModal(sub, rest);
    if (!modal) throw new BotError('Formulaire inconnu.');
    return interaction.showModal(modal);
  }

  throw new BotError('Action inconnue.');
}

export async function handleModal(interaction, { client, parts }) {
  const [, kind, ...rest] = parts;
  const guildId = interaction.guildId;
  const guild = interaction.guild;
  const iconsDir = client.settings.iconsDir;
  const store = getStore(client);

  const field = (name) => interaction.fields.getTextInputValue(name)?.trim() ?? '';

  if (kind === 'newcat') {
    const name = field('name');
    if (!name) throw new BotError('Le nom de la catégorie est obligatoire.');
    const data = await store.get(guildId);
    const minPriority = data.categories.reduce((min, entry) => Math.min(min, entry.priority), 0);
    const categoryId = createCategoryId();
    await mutate(client, guildId, (current) => {
      current.categories.push({
        id: categoryId,
        name,
        emoji: CATEGORY_EMOJI_PRESETS.owner,
        priority: Math.max(0, minPriority - 1),
        roles: [],
      });
    }, 'Catégorie créée.');
    return render(interaction, await buildCategoryPanel(iconsDir, guild, await store.get(guildId), categoryId, {
      note: 'Catégorie créée.',
    }));
  }

  if (kind === 'rename') {
    const name = field('name');
    if (!name) throw new BotError('Le nom est obligatoire.');
    const categoryId = rest[0];
    await mutate(client, guildId, (current) => {
      const category = current.categories.find((entry) => entry.id === categoryId);
      if (!category) throw new BotError('Catégorie introuvable.');
      category.name = name;
    });
    return render(interaction, await buildCategoryPanel(iconsDir, guild, await store.get(guildId), categoryId, {
      note: 'Catégorie renommée.',
    }));
  }

  if (kind === 'priority') {
    const raw = field('priority');
    const priority = Number(raw);
    if (!Number.isInteger(priority) || priority < 0 || priority > 99) {
      throw new BotError('La priorité doit être un entier entre 0 et 99.');
    }
    const categoryId = rest[0];
    await mutate(client, guildId, (current) => {
      const category = current.categories.find((entry) => entry.id === categoryId);
      if (!category) throw new BotError('Catégorie introuvable.');
      category.priority = priority;
    });
    return render(interaction, await buildCategoryPanel(iconsDir, guild, await store.get(guildId), categoryId, {
      note: 'Priorité mise à jour.',
    }));
  }

  if (kind === 'catemoji') {
    const emoji = validateEmoji(field('emoji'), guild);
    const categoryId = rest[0];
    await mutate(client, guildId, (current) => {
      const category = current.categories.find((entry) => entry.id === categoryId);
      if (!category) throw new BotError('Catégorie introuvable.');
      category.emoji = emoji;
    });
    return render(interaction, await buildCategoryEmojiPanel(iconsDir, await store.get(guildId), categoryId, {
      note: 'Emoji de la catégorie mis à jour.',
    }));
  }

  if (kind === 'roleemoji') {
    const emoji = validateEmoji(field('emoji'), guild);
    const [categoryId, roleId] = rest;
    await mutate(client, guildId, (current) => {
      const category = current.categories.find((entry) => entry.id === categoryId);
      const role = category?.roles.find((entry) => entry.id === roleId);
      if (!role) throw new BotError('Rôle introuvable dans cette catégorie.');
      role.emoji = emoji;
    });
    return render(interaction, await buildRoleEmojiPanel(iconsDir, guild, await store.get(guildId), categoryId, roleId, {
      note: 'Emoji du rôle mis à jour.',
    }));
  }

  if (kind === 'title' || kind === 'footer') {
    const setting = kind === 'title' ? 'title' : 'footer';
    await mutate(client, guildId, (current) => {
      current.appearance[setting] = field(setting);
    }, 'Apparence mise à jour.');
    return render(interaction, await buildAppearancePanel(iconsDir, await store.get(guildId), {
      note: 'Apparence mise à jour.',
    }));
  }

  throw new BotError('Formulaire inconnu.');
}

export async function dispatchInteraction(interaction, context) {
  if (interaction.isModalSubmit()) return handleModal(interaction, context);
  return handleInteraction(interaction, context);
}
