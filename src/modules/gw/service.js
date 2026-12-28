import { PermissionFlagsBits } from 'discord.js';
import { BotError } from '../../core/Errors.js';
import { evaluateConditions, getCustomStatus, pickRandom, remainingPool } from './conditions.js';
import { failureComponents, giveawayEmbed, participateButton } from './panel.js';
import { createGiveawayId, getStore } from './store.js';
import { clearTracker, getTracker, initTracker } from './tracker.js';

const timers = new Map();

function voiceMemberIds(guild) {
  const ids = [];
  for (const state of guild.voiceStates?.cache?.values() ?? []) {
    if (state.channelId && state.member) ids.push(state.member.id);
  }
  return ids;
}

export function scheduleEnd(client, giveaway) {
  clearTimeout(timers.get(giveaway.id));
  const delay = Math.min(2_147_483_647, Math.max(0, giveaway.endsAt - Date.now()));
  const timer = setTimeout(() => {
    timers.delete(giveaway.id);
    finishDraw(client, giveaway.id).catch((error) => {
      client.logger.error('gw', `Tirage impossible pour ${giveaway.id}: ${error.message}`);
    });
  }, delay);
  timers.set(giveaway.id, timer);
}

export async function createGiveaway(client, guild, channel, hostId, { prize, durationMinutes, conditions }) {
  const me = guild.members.me;
  if (!channel.permissionsFor?.(me)?.has(PermissionFlagsBits.SendMessages)) {
    throw new BotError('GUIDE doit pouvoir envoyer des messages dans ce salon pour publier le giveaway.');
  }

  const giveaway = {
    id: createGiveawayId(),
    channelId: channel.id,
    messageId: null,
    hostId,
    prize,
    endsAt: Date.now() + durationMinutes * 60_000,
    conditions,
    entries: [],
    tried: [],
    status: 'active',
    winnerId: null,
  };

  const message = await channel.send({
    embeds: [giveawayEmbed(giveaway)],
    components: [participateButton(giveaway)],
    allowedMentions: { parse: [] },
  });
  giveaway.messageId = message.id;

  await getStore(client).update(guild.id, (current) => {
    current.giveaways.push(giveaway);
  });

  initTracker(giveaway.id, voiceMemberIds(guild));
  scheduleEnd(client, giveaway);
  return giveaway;
}

export async function toggleEntry(client, guild, giveawayId, userId) {
  const store = getStore(client);
  let updated = null;
  let joined = false;
  await store.update(guild.id, (current) => {
    const gw = current.giveaways.find((item) => item.id === giveawayId && item.status === 'active');
    if (!gw) throw new BotError('Ce giveaway est terminé.');
    if (gw.entries.includes(userId)) {
      gw.entries = gw.entries.filter((id) => id !== userId);
      joined = false;
    } else {
      gw.entries.push(userId);
      joined = true;
    }
    updated = gw;
  });
  return { giveaway: updated, joined };
}

async function memberInfo(guild, userId) {
  const member = guild.members.cache.get(userId)
    ?? await guild.members.fetch(userId).catch(() => null);
  const primaryGuild = member?.user?.primaryGuild ?? null;
  return {
    inVoiceNow: Boolean(member?.voice?.channelId),
    hasServerTag: Boolean(primaryGuild?.identityEnabled && primaryGuild?.identityGuildId === guild.id),
    customStatusText: getCustomStatus(member?.presence ?? null),
  };
}

async function closeGiveawayMessage(client, guild, giveaway) {
  if (!giveaway.messageId || !giveaway.channelId) return;
  try {
    const channel = await guild.channels.fetch(giveaway.channelId).catch(() => null);
    const message = await channel?.messages?.fetch(giveaway.messageId).catch(() => null);
    if (!message) return;
    const fresh = (await getStore(client).get(guild.id)).giveaways.find((gw) => gw.id === giveaway.id) ?? giveaway;
    await message.edit({
      embeds: [giveawayEmbed(fresh, { closed: true })],
      components: [participateButton(fresh, { disabled: true })],
    });
  } catch (error) {
    client.logger.warn('gw', `Fermeture du message du giveaway ${giveaway.id} impossible: ${error.message}`);
  }
}

async function markEnded(client, guild, giveawayId, winnerId = null) {
  clearTimeout(timers.get(giveawayId));
  timers.delete(giveawayId);
  clearTracker(giveawayId);
  await getStore(client).update(guild.id, (current) => {
    const gw = current.giveaways.find((item) => item.id === giveawayId);
    if (gw) {
      gw.status = 'ended';
      gw.winnerId = winnerId ?? gw.winnerId;
    }
  });
}

export async function finishDraw(client, giveawayId) {
  const store = getStore(client);
  // Retrouver le giveaway et sa guilde via les données stockées.
  let targetGuildId = null;
  let giveaway = null;
  for (const guildId of await store.listGuildIds()) {
    const data = await store.get(guildId);
    const found = data.giveaways.find((gw) => gw.id === giveawayId);
    if (found) {
      targetGuildId = guildId;
      giveaway = found;
      break;
    }
  }
  if (!giveaway || targetGuildId === null) {
    client.logger.warn('gw', `Fin de giveaway introuvable: ${giveawayId}`);
    return null;
  }

  const guild = client.guilds.cache.get(targetGuildId)
    ?? await client.guilds.fetch(targetGuildId).catch(() => null);
  if (!guild) {
    client.logger.warn('gw', `Guilde introuvable pour le giveaway ${giveawayId}.`);
    return null;
  }

  const channel = await guild.channels.fetch(giveaway.channelId).catch(() => null);
  if (!channel) {
    client.logger.warn('gw', `Salon introuvable pour le giveaway ${giveawayId}.`);
    await markEnded(client, guild, giveawayId);
    return null;
  }

  client.logger.info('gw', `Fin du giveaway ${giveawayId} dans ${giveaway.channelId}.`);

  return drawNext(client, guild, channel, giveaway);
}

export async function drawNext(client, guild, channel, giveaway) {
  const fresh = (await getStore(client).get(guild.id)).giveaways.find((gw) => gw.id === giveaway.id);
  if (!fresh || fresh.status !== 'active') return null;
  giveaway = fresh;

  const pool = remainingPool(giveaway);
  if (!pool.length) {
    await markEnded(client, guild, giveaway.id);
    await closeGiveawayMessage(client, guild, giveaway);
    await channel.send({
      content: giveaway.entries.length
        ? 'Aucun participant ne remplit les conditions. Pas de gagnant pour ce giveaway.'
        : 'Aucun participant pour ce giveaway.',
      allowedMentions: { parse: [] },
    }).catch((error) => {
      client.logger.warn('gw', `Message de fin (sans gagnant) impossible: ${error.message}`);
    });
    return null;
  }

  const candidateId = pickRandom(pool);
  const info = await memberInfo(guild, candidateId);
  const result = evaluateConditions(giveaway, {
    userId: candidateId,
    inVoiceNow: info.inVoiceNow,
    tracker: getTracker(giveaway.id),
    hasServerTag: info.hasServerTag,
    customStatusText: info.customStatusText,
  });

  if (result.pass) {
    await markEnded(client, guild, giveaway.id, candidateId);
    await closeGiveawayMessage(client, guild, giveaway);
    const content = `<@${candidateId}> t’as gagné ! Va voir <@${giveaway.hostId}> en MP pour réclamer ta récompense : ${giveaway.prize}.`;
    // Dédupliquer : gagnant == hôte donnerait deux fois le même ID, ce que
    // Discord rejette en 400 (allowed_mentions.users en double invalide).
    const mentionIds = [...new Set([candidateId, giveaway.hostId].filter(Boolean))];
    await channel.send({ content, allowedMentions: { users: mentionIds } }).catch(async (error) => {
      client.logger.warn('gw', `Message de victoire impossible avec mentions: ${error.message}`);
      await channel.send({ content, allowedMentions: { parse: [] } }).catch((retryError) => {
        client.logger.error('gw', `Message de victoire impossible: ${retryError.message}`);
      });
    });
    return candidateId;
  }

  const store = getStore(client);
  await store.update(guild.id, (current) => {
    const gw = current.giveaways.find((item) => item.id === giveaway.id);
    if (gw && !gw.tried.includes(candidateId)) gw.tried.push(candidateId);
  });

  await channel.send({
    content: `<@${candidateId}>, tu n’as pas rempli les conditions (${result.reasons.join(', ')}).`,
    components: failureComponents(giveaway, candidateId),
    allowedMentions: { users: [candidateId] },
  }).catch((error) => {
    client.logger.warn('gw', `Message d’échec impossible: ${error.message}`);
  });
  return null;
}

export async function stopGiveaway(client, guild, giveawayId) {
  const data = await getStore(client).get(guild.id);
  const giveaway = data.giveaways.find((gw) => gw.id === giveawayId && gw.status === 'active');
  if (!giveaway) throw new BotError('Giveaway introuvable ou déjà terminé.');

  const channel = await guild.channels.fetch(giveaway.channelId).catch(() => null);
  if (!channel) {
    await markEnded(client, guild, giveawayId);
    return null;
  }
  return drawNext(client, guild, channel, giveaway);
}

export async function nukeChannel(client, guild, giveaway) {
  const oldChannel = await guild.channels.fetch(giveaway.channelId).catch(() => null);
  if (!oldChannel) throw new BotError('Le salon du giveaway est introuvable.');

  const cloned = await oldChannel.clone({ name: oldChannel.name });
  await cloned.setPosition(oldChannel.position).catch(() => {});
  await markEnded(client, guild, giveaway.id);
  await oldChannel.delete('Nuke du salon après un giveaway GUIDE').catch((error) => {
    client.logger.warn('gw', `Suppression du salon impossible: ${error.message}`);
  });
  await cloned.send({
    content: 'Prochain giveaway bientôt !',
    allowedMentions: { parse: [] },
  }).catch(() => {});
  return cloned;
}

export async function resumeGiveaways(client) {
  const store = getStore(client);
  for (const guildId of await store.listGuildIds()) {
    const data = await store.get(guildId);
    const guild = client.guilds.cache.get(guildId)
      ?? await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) continue;

    for (const gw of data.giveaways.filter((item) => item.status === 'active')) {
      if (!getTracker(gw.id)) initTracker(gw.id, voiceMemberIds(guild));
      if (gw.endsAt <= Date.now()) {
        await finishDraw(client, gw.id).catch((error) => {
          client.logger.error('gw', `Reprise du giveaway ${gw.id} impossible: ${error.message}`);
        });
      } else {
        scheduleEnd(client, gw);
      }
    }
  }
}
