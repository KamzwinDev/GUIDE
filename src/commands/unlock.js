import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { BotError } from '../core/Errors.js';

const UNLOCKED_PERMISSIONS = Object.freeze({
  SendMessages: null,
  CreatePublicThreads: null,
  CreatePrivateThreads: null,
  SendMessagesInThreads: null,
});

export default {
  name: 'unlock',
  aliases: ['deverrouiller'],
  description: 'Déverrouille le salon actuel verrouillé avec -lock.',
  permissions: 'admin',
  async execute({ message }) {
    const channel = message.channel;
    const guild = message.guild;

    if (!channel || channel.isThread?.()) {
      throw new BotError('Utilise -unlock dans un salon textuel du serveur.');
    }
    if (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement) {
      throw new BotError('Seuls les salons textuels et d’annonces peuvent être déverrouillés.');
    }

    const me = guild?.members?.me;
    if (!me?.permissions?.has(PermissionFlagsBits.ManageChannels)) {
      throw new BotError('GUIDE a besoin de la permission « Gérer les salons » pour déverrouiller ce salon.');
    }

    const everyoneId = guild.roles.everyone?.id ?? guild.id;
    const locked = channel.permissionOverwrites.cache.get(everyoneId)?.deny.has(PermissionFlagsBits.SendMessages) ?? false;
    if (!locked) {
      return message.reply({
        content: 'Ce salon n’est pas verrouillé.',
        allowedMentions: { repliedUser: false, parse: [] },
      });
    }

    const reason = `Unlock par ${message.author.tag}`;
    try {
      await channel.permissionOverwrites.edit(everyoneId, UNLOCKED_PERMISSIONS, { reason });
      await channel.permissionOverwrites.edit(me.id, { SendMessages: null }, { reason }).catch(() => {});
    } catch (error) {
      if (error?.code === 50013) {
        throw new BotError('GUIDE n’a pas les droits pour modifier les permissions de ce salon.');
      }
      throw error;
    }

    return message.reply({
      content: 'Salon déverrouillé : tout le monde peut à nouveau y écrire.',
      allowedMentions: { repliedUser: false, parse: [] },
    });
  },
};
