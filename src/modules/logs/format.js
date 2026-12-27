import { ChannelType, ContainerBuilder, MessageFlags, TextDisplayBuilder } from 'discord.js';
import { CATEGORY_COLORS, LOG_PERMISSIONS, MAX_LOG_CONTENT } from './config.js';

export function sanitizeContent(text, max = MAX_LOG_CONTENT) {
  const cleaned = String(text ?? '')
    .replace(/https?:\/\/(?:discord\.gg|discord\.com\/invite|discord\.invite)\/\S+/gi, '[invite]')
    .replace(/<@!?\d{17,20}>/g, '@membre')
    .replace(/<@&\d{17,20}>/g, '@rôle')
    .replace(/<#\d{17,20}>/g, '#salon')
    .replace(/[`*_~<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > max ? `${cleaned.slice(0, max)}…` : (cleaned || '—');
}

export function timestamp() {
  return `<t:${Math.floor(Date.now() / 1000)}:f>`;
}

export function shouldSkipMessage(client, message, data) {
  if (!data.enabled || !data.categories.messages) return true;
  if (!message.guildId) return true;
  if (message.channelId === data.channelId) return true;
  if (data.ignoredChannels.includes(message.channelId)) return true;
  if (data.ignoreBots && (message.author?.bot || message.webhookId || message.system)) return true;
  if (data.ignoreAdmins && message.member && client.permissions.isAdmin(message.member)) return true;
  return false;
}

export function checkLogChannel(channel, guild) {
  if (!channel || channel.type !== ChannelType.GuildText) {
    return 'Le salon de logs doit être un salon textuel.';
  }
  const me = guild?.members?.me ?? channel.client?.user;
  const permissions = channel.permissionsFor(me);
  if (!permissions?.has(LOG_PERMISSIONS)) {
    return 'GUIDE doit pouvoir voir le salon de logs, envoyer des messages et intégrer des liens.';
  }
  return null;
}

export async function emitLog(client, guild, data, category, lines) {
  if (!data.enabled || !data.categories[category] || !data.channelId) return false;

  const channel = await guild.channels.fetch(data.channelId).catch(() => null);
  if (!channel || channel.type !== ChannelType.GuildText) return false;
  const me = guild.members.me ?? client.user;
  if (!channel.permissionsFor(me)?.has(LOG_PERMISSIONS)) {
    client.logger.warn('logs', `Permissions manquantes dans le salon ${data.channelId} pour ${guild.id}.`);
    return false;
  }

  const container = new ContainerBuilder()
    .setAccentColor(CATEGORY_COLORS[category] ?? 0x60a5fa)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')));

  await channel.send({
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
  return true;
}
