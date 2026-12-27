import { ChannelType, ContainerBuilder, MessageFlags, PermissionFlagsBits, TextDisplayBuilder } from 'discord.js';
import { LOG_CHANNEL_PERMISSIONS } from './config.js';

function sanitize(text, max = 60) {
  return String(text ?? '')
    .replace(/[`*_~<>@]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max) || '—';
}

export async function checkLogChannel(channel, guild) {
  if (!channel || channel.type !== ChannelType.GuildText) {
    return 'Le salon de logs doit être un salon textuel.';
  }
  const me = guild?.members?.me ?? channel.client?.user;
  const permissions = channel.permissionsFor(me);
  if (!permissions?.has(LOG_CHANNEL_PERMISSIONS)) {
    return 'GUIDE doit pouvoir voir le salon de logs, envoyer des messages et intégrer des liens.';
  }
  return null;
}

export async function sendLog(client, guild, data, { member, channel, matched, actions }) {
  if (!data.logChannelId) return false;
  const logChannel = await guild.channels.fetch(data.logChannelId).catch(() => null);
  const problem = await checkLogChannel(logChannel, guild);
  if (problem) {
    client.logger.warn('badword', `Journal indisponible pour ${guild.id}: ${problem}`);
    return false;
  }

  const lines = [
    '## Badword — Infraction',
    `Membre : <@${member.id}> (\`${member.id}\`)`,
    `Salon : <#${channel.id}>`,
    `Mot ou motif : \`${sanitize(matched)}\``,
    `Actions : ${actions.length ? actions.join(', ') : 'aucune (journal uniquement)'}`,
    `Date : <t:${Math.floor(Date.now() / 1000)}:f>`,
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xef4444)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines));

  await logChannel.send({
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
  return true;
}

export function requiredSanctionPermissions(sanctions, channel) {
  const missing = [];
  if (sanctions.delete && !channel.permissionsFor(channel.client.user)?.has(PermissionFlagsBits.ManageMessages)) {
    missing.push('Gérer les messages');
  }
  return missing;
}
