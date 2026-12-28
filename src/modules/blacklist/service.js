import { PermissionFlagsBits } from 'discord.js';
import { BotError } from '../../core/Errors.js';
import { MAX_REASON_LENGTH } from './config.js';
import { getStore } from './store.js';

function cleanReason(reason) {
  return String(reason ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_REASON_LENGTH);
}

function assertCanBan(client, guild, userId, actorId) {
  if (userId === client.user.id) throw new BotError('Tu ne peux pas blacklister GUIDE lui-même.');
  if (userId === guild.ownerId) throw new BotError('Tu ne peux pas blacklister le propriétaire du serveur.');
  if (userId === actorId) throw new BotError('Tu ne peux pas te blacklister toi-même.');

  const me = guild.members.me;
  if (!me?.permissions?.has(PermissionFlagsBits.BanMembers)) {
    throw new BotError('GUIDE a besoin de la permission « Bannir des membres » pour appliquer une blacklist.');
  }

  const member = guild.members.cache.get(userId);
  if (member && me && member.roles.highest.position >= me.roles.highest.position) {
    throw new BotError('Ce membre a un rôle égal ou supérieur à celui de GUIDE : le ban est impossible.');
  }
  return member ?? null;
}

async function banUser(guild, userId, reason, rebanned = false) {
  await guild.members.ban(userId, {
    reason: `Blacklist GUIDE${rebanned ? ' — dé-bannissement détecté, re-ban automatique' : ''} — ${reason || 'Aucune raison'}`
      .slice(0, 512),
    deleteMessageSeconds: 0,
  });
}

export async function blacklistUser(client, guild, { userId, username, reason, actorId }) {
  assertCanBan(client, guild, userId, actorId);

  const store = getStore(client);
  const clean = cleanReason(reason);
  const entry = {
    userId,
    username: username || 'inconnu',
    reason: clean,
    addedBy: actorId ?? null,
    addedAt: Date.now(),
  };

  let already = false;
  await store.update(guild.id, (current) => {
    const existing = current.entries.find((item) => item.userId === userId);
    if (existing) {
      already = true;
      entry.addedAt = existing.addedAt;
      if (!entry.reason) entry.reason = existing.reason;
      Object.assign(existing, entry);
      return;
    }
    current.entries.push(entry);
  });

  try {
    await banUser(guild, userId, clean);
  } catch (error) {
    if (!already) {
      await store.update(guild.id, (current) => {
        current.entries = current.entries.filter((item) => item.userId !== userId);
      }).catch(() => {});
    }
    if (error?.code === 50013) throw new BotError('GUIDE n’a pas les droits pour bannir ce membre (hiérarchie des rôles).');
    throw error;
  }

  const data = await store.get(guild.id);
  return { entry: data.entries.find((item) => item.userId === userId) ?? entry, already };
}

export async function removeFromBlacklist(client, guild, userId) {
  const store = getStore(client);
  let removed = null;
  await store.update(guild.id, (current) => {
    removed = current.entries.find((item) => item.userId === userId) ?? null;
    current.entries = current.entries.filter((item) => item.userId !== userId);
  });

  if (removed) {
    await guild.members.unban(userId, 'Blacklist GUIDE retirée').catch((error) => {
      if (error?.code !== 10026) {
        client.logger.warn('blacklist', `Dé-bannissement impossible pour ${userId}: ${error.message}`);
      }
    });
  }
  return removed;
}

export async function rebanIfBlacklisted(client, guild, userId, source = 'dé-bannissement') {
  const data = await getStore(client).get(guild.id);
  const entry = data.entries.find((item) => item.userId === userId);
  if (!entry) return false;

  const me = guild.members.me;
  if (!me?.permissions?.has(PermissionFlagsBits.BanMembers)) {
    client.logger.warn('blacklist', `Re-ban impossible sur ${guild.id}: permission Bannir manquante.`);
    return false;
  }

  try {
    await banUser(guild, userId, entry.reason, true);
    client.logger.info('blacklist', `Re-ban (${source}) de ${userId} sur ${guild.id}.`);
    return true;
  } catch (error) {
    client.logger.error('blacklist', `Re-ban échoué pour ${userId} sur ${guild.id}: ${error.message}`);
    return false;
  }
}

export async function sweepBlacklist(client) {
  const store = getStore(client);
  for (const guildId of await store.listGuildIds()) {
    const data = await store.get(guildId);
    if (!data.entries.length) continue;

    const guild = client.guilds.cache.get(guildId) ?? await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) continue;

    const bans = await guild.bans.fetch().catch(() => null);
    if (!bans) continue;

    for (const entry of data.entries) {
      if (!bans.has(entry.userId)) {
        await rebanIfBlacklisted(client, guild, entry.userId, 'synchronisation au démarrage');
      }
    }
  }
}
