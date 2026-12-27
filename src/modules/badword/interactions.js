import { BotError } from '../../core/Errors.js';
import { LIMITS, SANCTION_LABELS } from './config.js';
import { validateRegex } from './detector.js';
import { checkLogChannel } from './logger.js';
import { buildModal } from './modals.js';
import {
  buildConfigPanel,
  buildExceptionsPanel,
  buildHelpPanel,
  buildInstallPanel,
  buildMainPanel,
  buildSanctionsPanel,
  buildWordPanel,
  buildWordsPanel,
} from './panel.js';
import { createEntryId, getStore } from './store.js';

function pushUnique(list, values, max = 50) {
  const set = new Set(list);
  for (const value of values) {
    if (set.size >= max) break;
    set.add(value);
  }
  return [...set];
}

async function render(interaction, payload) {
  if (interaction.isModalSubmit() || interaction.message) return interaction.update(payload);
  return interaction.reply(payload);
}

export async function handleInteraction(interaction, { client, parts }) {
  client.permissions.assertAdmin(interaction.member);
  const [action, sub, ...rest] = parts;
  const guild = interaction.guild;
  const guildId = interaction.guildId;
  const store = getStore(client);
  const data = await store.get(guildId);

  if (action === 'panel') return render(interaction, await buildMainPanel(data));
  if (action === 'aide') return render(interaction, await buildHelpPanel());

  if (action === 'install') {
    if (!sub) return render(interaction, await buildInstallPanel(data));
    if (sub === 'select') {
      const channelId = interaction.values?.[0];
      const channel = await guild.channels.fetch(channelId).catch(() => null);
      const problem = await checkLogChannel(channel, guild);
      if (problem) throw new BotError(problem);
      return render(interaction, await buildInstallPanel(data, { selectedChannelId: channelId }));
    }
    if (sub === 'confirm') {
      const channelId = rest[0];
      const channel = await guild.channels.fetch(channelId).catch(() => null);
      const problem = await checkLogChannel(channel, guild);
      if (problem) throw new BotError(problem);
      const updated = await store.update(guildId, (current) => {
        current.logChannelId = channelId;
        current.enabled = true;
      });
      return render(interaction, await buildInstallPanel(updated, { note: 'Module activé et salon de logs enregistré.' }));
    }
    if (sub === 'toggle') {
      const updated = await store.update(guildId, (current) => {
        current.enabled = !current.enabled;
      });
      const note = updated.enabled
        ? (updated.logChannelId ? 'Module activé.' : 'Module activé : pense à choisir un salon de logs.')
        : 'Module désactivé : la configuration est conservée.';
      return render(interaction, await buildInstallPanel(updated, { note }));
    }
    if (sub === 'uninstall') {
      const updated = await store.update(guildId, (current) => {
        current.enabled = false;
        current.logChannelId = null;
      });
      return render(interaction, await buildInstallPanel(updated, {
        note: 'Salon de logs retiré et module désactivé. La configuration est conservée.',
      }));
    }
  }

  if (action === 'config') {
    if (!sub) return render(interaction, await buildConfigPanel(data));
    if (sub === 'anti') {
      const updated = await store.update(guildId, (current) => {
        current.antiEvasion = !current.antiEvasion;
      });
      return render(interaction, await buildConfigPanel(updated, {
        note: `Anti-contournement ${updated.antiEvasion ? 'activé' : 'désactivé'}.`,
      }));
    }
  }

  if (action === 'words') {
    if (!sub) return render(interaction, await buildWordsPanel(data));
    if (sub === 'page') {
      return render(interaction, await buildWordsPanel(data, { page: Number(rest[0]) || 0 }));
    }
    if (sub === 'add') {
      const kind = rest[0] === 'regex' ? 'regex' : 'word';
      if (data.words.length >= LIMITS.maxWords) {
        throw new BotError(`Limite de ${LIMITS.maxWords} entrées atteinte.`);
      }
      return interaction.showModal(buildModal(kind));
    }
    if (sub === 'select') {
      return render(interaction, await buildWordPanel(data, interaction.values[0]));
    }
    if (sub === 'manage') {
      return render(interaction, await buildWordPanel(data, rest[0]));
    }
    if (sub === 'toggle') {
      const updated = await store.update(guildId, (current) => {
        const entry = current.words.find((item) => item.id === rest[0]);
        if (!entry) throw new BotError('Entrée introuvable.');
        entry.enabled = !entry.enabled;
      });
      return render(interaction, await buildWordPanel(updated, rest[0], {
        note: `Entrée ${updated.words.find((e) => e.id === rest[0])?.enabled ? 'activée' : 'désactivée'}.`,
      }));
    }
    if (sub === 'edit') {
      const entry = data.words.find((item) => item.id === rest[0]);
      if (!entry) throw new BotError('Entrée introuvable.');
      return interaction.showModal(buildModal(entry.mode === 'regex' ? 'editregex' : 'editword', [entry.id]));
    }
    if (sub === 'delete') {
      if (rest[1] !== 'yes') return render(interaction, await buildWordPanel(data, rest[0], { confirmDelete: true }));
      const updated = await store.update(guildId, (current) => {
        current.words = current.words.filter((item) => item.id !== rest[0]);
      });
      return render(interaction, await buildWordsPanel(updated, { note: 'Entrée supprimée.' }));
    }
  }

  if (action === 'exceptions') {
    if (!sub) return render(interaction, await buildExceptionsPanel(guild, data));
    if (sub === 'admins') {
      const updated = await store.update(guildId, (current) => {
        current.exemptAdmins = !current.exemptAdmins;
      });
      return render(interaction, await buildExceptionsPanel(guild, updated, {
        note: `Administrateurs ${updated.exemptAdmins ? 'exemptés' : 'non exemptés'}.`,
      }));
    }
    const map = {
      addrole: 'exemptRoles',
      removerole: 'exemptRoles',
      addchannel: 'exemptChannels',
      removechannel: 'exemptChannels',
      addmember: 'exemptMembers',
      removemember: 'exemptMembers',
    };
    const field = map[sub];
    if (!field) throw new BotError('Action d’exception inconnue.');
    const values = interaction.values ?? [];
    const updated = await store.update(guildId, (current) => {
      current[field] = sub.startsWith('add')
        ? pushUnique(current[field], values)
        : current[field].filter((id) => !values.includes(id));
    });
    return render(interaction, await buildExceptionsPanel(guild, updated, {
      note: sub.startsWith('add') ? 'Exception ajoutée.' : 'Exception retirée.',
    }));
  }

  if (action === 'sanctions') {
    if (!sub) return render(interaction, await buildSanctionsPanel(data));
    if (sub === 'toggle') {
      const key = rest[0];
      if (!(key in SANCTION_LABELS)) throw new BotError('Sanction inconnue.');
      const updated = await store.update(guildId, (current) => {
        current.sanctions[key] = !current.sanctions[key];
      });
      return render(interaction, await buildSanctionsPanel(updated, {
        note: `${SANCTION_LABELS[key]} ${updated.sanctions[key] ? 'activée' : 'désactivée'}.`,
      }));
    }
    if (sub === 'minutes') return interaction.showModal(buildModal('timeout'));
  }

  throw new BotError('Action Badword inconnue.');
}

export async function handleModal(interaction, { client, parts }) {
  client.permissions.assertAdmin(interaction.member);
  const [, kind, ...rest] = parts;
  const guildId = interaction.guildId;
  const store = getStore(client);
  const field = (name) => interaction.fields.getTextInputValue(name)?.trim() ?? '';

  if (['word', 'regex', 'editword', 'editregex'].includes(kind)) {
    const mode = kind.endsWith('regex') ? 'regex' : 'word';
    const value = field('value');
    if (!value) throw new BotError('La valeur est obligatoire.');
    if (mode === 'word' && value.length > LIMITS.maxValueLength) {
      throw new BotError(`Le mot ne doit pas dépasser ${LIMITS.maxValueLength} caractères.`);
    }
    if (mode === 'regex') {
      const problem = validateRegex(value);
      if (problem) throw new BotError(problem);
    }
    const label = field('label');

    if (kind.startsWith('edit')) {
      const entryId = rest[0];
      const updated = await store.update(guildId, (current) => {
        const entry = current.words.find((item) => item.id === entryId);
        if (!entry) throw new BotError('Entrée introuvable.');
        entry.value = value;
        entry.label = label;
      });
      return render(interaction, await buildWordPanel(updated, entryId, { note: 'Entrée mise à jour.' }));
    }

    const data = await store.get(guildId);
    if (data.words.length >= LIMITS.maxWords) {
      throw new BotError(`Limite de ${LIMITS.maxWords} entrées atteinte.`);
    }
    const entryId = createEntryId();
    const updated = await store.update(guildId, (current) => {
      current.words.push({ id: entryId, value, mode, label, enabled: true });
    });
    return render(interaction, await buildWordPanel(updated, entryId, { note: 'Entrée ajoutée.' }));
  }

  if (kind === 'timeout') {
    const minutes = Number(field('minutes'));
    if (!Number.isInteger(minutes) || minutes < LIMITS.minTimeoutMinutes || minutes > LIMITS.maxTimeoutMinutes) {
      throw new BotError(`La durée doit être un entier entre ${LIMITS.minTimeoutMinutes} et ${LIMITS.maxTimeoutMinutes} minutes.`);
    }
    const updated = await store.update(guildId, (current) => {
      current.sanctions.timeoutMinutes = minutes;
    });
    return render(interaction, await buildSanctionsPanel(updated, {
      note: `Durée du timeout : ${minutes} minutes.`,
    }));
  }

  throw new BotError('Formulaire Badword inconnu.');
}

export async function dispatchInteraction(interaction, context) {
  if (interaction.isModalSubmit()) return handleModal(interaction, context);
  return handleInteraction(interaction, context);
}
