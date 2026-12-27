import { PermissionFlagsBits } from 'discord.js';
import { LIMITS } from './config.js';
import { detectInfraction } from './detector.js';
import { sendLog } from './logger.js';

const cooldowns = new Map();

function isCoolingDown(guildId, memberId) {
  const key = `${guildId}:${memberId}`;
  const last = cooldowns.get(key) ?? 0;
  if (Date.now() - last < LIMITS.cooldownMs) return true;
  cooldowns.set(key, Date.now());
  if (cooldowns.size > 500) {
    for (const [entry, timestamp] of cooldowns) {
      if (Date.now() - timestamp > LIMITS.cooldownMs) cooldowns.delete(entry);
    }
  }
  return false;
}

export function isExempt(client, message, data) {
  if (message.author?.bot || message.webhookId || message.system) return true;
  const { guild, member, channelId } = message;
  if (!guild || !member) return true;
  if (guild.ownerId === message.author.id) return true;
  if (data.exemptAdmins && client.permissions.isAdmin(member)) return true;
  if (data.exemptChannels.includes(channelId)) return true;
  if (data.exemptMembers.includes(message.author.id)) return true;
  if (member.roles.cache.some((role) => data.exemptRoles.includes(role.id))) return true;

  const botMember = guild.members.me;
  if (!botMember) return true;
  if (member.roles.highest.position >= botMember.roles.highest.position) return true;
  return false;
}

export async function handleMessage(client, message, data) {
  if (!data.enabled || !data.words.some((entry) => entry.enabled)) return;
  if (isExempt(client, message, data)) return;

  const infraction = detectInfraction(message.content, data);
  if (!infraction) return;

  if (isCoolingDown(message.guild.id, message.author.id)) {
    client.logger.debug('badword', `Infraction ignorée (cooldown) pour ${message.author.id} sur ${message.guild.id}.`);
    return;
  }

  const { sanctions } = data;
  const actions = [];
  const channel = message.channel;
  const me = message.guild.members.me;
  const channelPerms = channel.permissionsFor?.(me);

  if (sanctions.delete && message.deletable && channelPerms?.has(PermissionFlagsBits.ManageMessages)) {
    await message.delete().catch((error) => {
      client.logger.warn('badword', `Suppression impossible: ${error.message}`);
    });
    actions.push('message supprimé');
  }

  if (sanctions.warn && channelPerms?.has(PermissionFlagsBits.SendMessages)) {
    await channel.send({
      content: `<@${message.author.id}> — langage interdit détecté (${infraction.matched}).`,
      allowedMentions: { parse: [] },
    }).catch((error) => {
      client.logger.warn('badword', `Avertissement impossible: ${error.message}`);
    });
    actions.push('avertissement');
  }

  if (sanctions.timeout && me?.permissions?.has(PermissionFlagsBits.ModerateMembers)) {
    const minutes = Math.min(
      LIMITS.maxTimeoutMinutes,
      Math.max(LIMITS.minTimeoutMinutes, Number(sanctions.timeoutMinutes) || 10),
    );
    await message.member.timeout(minutes * 60_000, `Badword : ${infraction.matched}`).catch((error) => {
      client.logger.warn('badword', `Timeout impossible: ${error.message}`);
    });
    actions.push(`timeout ${minutes} min`);
  }

  if (sanctions.log && data.logChannelId) {
    const logged = await sendLog(client, message.guild, data, {
      member: message.member,
      channel,
      matched: infraction.matched,
      actions,
    }).catch((error) => {
      client.logger.warn('badword', `Journalisation impossible: ${error.message}`);
      return false;
    });
    if (logged) actions.push('journalisé');
  }
}
