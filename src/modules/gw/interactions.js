import { BotError } from '../../core/Errors.js';
import { LIMITS } from './config.js';
import { buildModal } from './modals.js';
import {
  buildCreatePanel,
  buildHelpPanel,
  buildMainPanel,
  giveawayEmbed,
  participateButton,
} from './panel.js';
import { createGiveaway, drawNext, nukeChannel, stopGiveaway, toggleEntry } from './service.js';
import { getStore } from './store.js';

const pendingCreations = new Map();

function pendingKey(interaction) {
  return `${interaction.guildId}:${interaction.user.id}`;
}

async function render(interaction, payload) {
  if (interaction.isModalSubmit() || interaction.message) return interaction.update(payload);
  return interaction.reply(payload);
}

async function handlePanelAction(interaction, client, parts) {
  client.permissions.assertAdmin(interaction.member);
  const [action, sub] = parts;
  const data = await getStore(client).get(interaction.guildId);

  if (action === 'panel') return render(interaction, await buildMainPanel(data));
  if (action === 'aide') return render(interaction, await buildHelpPanel());

  if (action === 'stopselect') {
    const giveawayId = interaction.values?.[0];
    const winner = await stopGiveaway(client, interaction.guild, giveawayId);
    const note = winner ? 'Giveaway terminé.' : 'Giveaway terminé sans gagnant pour le moment.';
    return render(interaction, await buildMainPanel(await getStore(client).get(interaction.guildId)));
  }

  if (action === 'create') {
    if (sub === 'start') return interaction.showModal(buildModal('create'));

    const key = pendingKey(interaction);
    const pending = pendingCreations.get(key);
    if (!pending) throw new BotError('Commence par créer un giveaway depuis le panneau.');

    if (sub === 'status') {
      return interaction.showModal(buildModal('status'));
    }
    if (sub === 'tag') {
      pending.requireServerTag = !pending.requireServerTag;
      return render(interaction, await buildCreatePanel(pending));
    }
    if (sub === 'channel') {
      pending.channelId = interaction.values?.[0] ?? pending.channelId;
      return render(interaction, await buildCreatePanel(pending));
    }
    if (sub === 'voice') {
      const order = ['none', 'whole', 'end'];
      const current = pending.voiceMode ?? (pending.requireVoice ? 'whole' : 'none');
      pending.voiceMode = order[(order.indexOf(current) + 1) % order.length];
      return render(interaction, await buildCreatePanel(pending));
    }

    if (sub === 'cancel') {
      pendingCreations.delete(key);
      return render(interaction, await buildMainPanel(data));
    }
    if (sub === 'launch') {
      pendingCreations.delete(key);
      const targetChannel = pending.channelId
        ? await interaction.guild.channels.fetch(pending.channelId).catch(() => null) ?? interaction.channel
        : interaction.channel;
      const giveaway = await createGiveaway(client, interaction.guild, targetChannel, interaction.user.id, {
        prize: pending.prize,
        durationMinutes: pending.durationMinutes,
        conditions: {
          requiredStatusText: pending.requiredStatusText ?? '',
          requireServerTag: Boolean(pending.requireServerTag),
          voiceMode: pending.voiceMode ?? (pending.requireVoice ? 'whole' : 'none'),
          minMessages: pending.minMessages,
        },
      });
      const payload = await buildMainPanel(await getStore(client).get(interaction.guildId));
      await interaction.update(payload);
      return interaction.followUp({
        content: `Giveaway « ${giveaway.prize} » lancé dans <#${giveaway.channelId}>.`,
        flags: 0,
      }).catch(() => {});
    }
  }

  throw new BotError('Action Giveaway inconnue.');
}

async function handleJoin(interaction, client, parts) {
  const [, giveawayId] = parts;
  const { giveaway } = await toggleEntry(client, interaction.guild, giveawayId, interaction.user.id);
  return interaction.update({
    embeds: [giveawayEmbed(giveaway)],
    components: [participateButton(giveaway)],
  });
}

async function handleFail(interaction, client, parts) {
  const [, giveawayId, verb] = parts;
  const store = getStore(client);
  const data = await store.get(interaction.guildId);
  const giveaway = data.giveaways.find((gw) => gw.id === giveawayId);
  if (!giveaway || giveaway.status !== 'active') throw new BotError('Ce giveaway est terminé.');

  const isHost = interaction.user.id === giveaway.hostId;
  const isAdmin = client.permissions.isAdmin(interaction.member);
  if (!isHost && !isAdmin) throw new BotError('Seul l’hôte du giveaway peut utiliser ces boutons.');

  if (verb === 'reroll') {
    await interaction.update({ components: [] }).catch(() => {});
    await drawNext(client, interaction.guild, interaction.channel, giveaway);
    return;
  }
  if (verb === 'nuke') {
    await nukeChannel(client, interaction.guild, giveaway);
    return;
  }
  throw new BotError('Action inconnue.');
}

export async function handleInteraction(interaction, { client, parts }) {
  const [action] = parts;
  if (action === 'join') return handleJoin(interaction, client, parts);
  if (action === 'fail') return handleFail(interaction, client, parts);
  return handlePanelAction(interaction, client, parts);
}

export async function handleModal(interaction, { client, parts }) {
  client.permissions.assertAdmin(interaction.member);
  const [, kind] = parts;

  if (kind === 'status') {
    const pending = pendingCreations.get(pendingKey(interaction));
    if (!pending) throw new BotError('Commence par créer un giveaway depuis le panneau.');
    pending.requiredStatusText = field('status');
    return render(interaction, await buildCreatePanel(pending));
  }

  if (kind !== 'create') throw new BotError('Formulaire Giveaway inconnu.');

  const field = (name) => interaction.fields.getTextInputValue(name)?.trim() ?? '';
  const prize = field('prize');
  if (!prize) throw new BotError('La récompense est obligatoire.');

  const durationMinutes = Number(field('duration'));
  if (!Number.isInteger(durationMinutes) || durationMinutes < LIMITS.minDurationMinutes || durationMinutes > LIMITS.maxDurationMinutes) {
    throw new BotError(`La durée doit être un entier entre ${LIMITS.minDurationMinutes} et ${LIMITS.maxDurationMinutes} minutes.`);
  }

  const rawMessages = field('minMessages');
  const minMessages = rawMessages === '' ? 0 : Number(rawMessages);
  if (!Number.isInteger(minMessages) || minMessages < 0 || minMessages > LIMITS.maxMinMessages) {
    throw new BotError(`Le minimum de messages doit être un entier entre 0 et ${LIMITS.maxMinMessages}.`);
  }

  const pending = {
    prize: prize.slice(0, LIMITS.maxPrizeLength),
    durationMinutes,
    minMessages,
    requiredStatusText: '',
    requireServerTag: false,
    voiceMode: 'none',
    channelId: interaction.channelId ?? null,
  };
  pendingCreations.set(pendingKey(interaction), pending);
  return render(interaction, await buildCreatePanel(pending));
}

export async function dispatchInteraction(interaction, context) {
  if (interaction.isModalSubmit()) return handleModal(interaction, context);
  return handleInteraction(interaction, context);
}
