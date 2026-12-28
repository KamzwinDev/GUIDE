import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { BotError } from '../core/Errors.js';

const LOCKED_PERMISSIONS = Object.freeze({
  SendMessages: false,
  CreatePublicThreads: false,
  CreatePrivateThreads: false,
  SendMessagesInThreads: false,
});

export default {
  name: 'lock',
  aliases: ['verrouiller'],
  description: 'Verrouille le salon actuel : @everyone ne peut plus y envoyer de messages.',
  permissions: 'admin',
  async execute({ message }) {
    const channel = message.channel;
    const guild = message.guild;

    if (!channel || channel.isThread?.()) {
      throw new BotError('Utilise -lock dans un salon textuel du serveur.');
    }
    if (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement) {
      throw new BotError('Seuls les salons textuels et d’annonces peuvent être verrouillés.');
    }

    const me = guild?.members?.me;
    if (!me?.permissions?.has(PermissionFlagsBits.ManageChannels)) {
      throw new BotError('GUIDE a besoin de la permission « Gérer les salons » pour verrouiller ce salon.');
    }

    const everyoneId = guild.roles.everyone?.id ?? guild.id;
    const alreadyLocked = channel.permissionOverwrites.cache.get(everyoneId)?.deny.has(PermissionFlagsBits.SendMessages) ?? false;
    if (alreadyLocked) {
      return message.reply({
        content: 'Ce salon est déjà verrouillé.',
        allowedMentions: { repliedUser: false, parse: [] },
      });
    }

    const reason = `Lock par ${message.author.tag}`;
    try {
      await channel.permissionOverwrites.edit(everyoneId, LOCKED_PERMISSIONS, { reason });
    } catch (error) {
      if (error?.code === 50013) {
        throw new BotError('GUIDE n’a pas les droits pour modifier les permissions de ce salon.');
      }
      throw error;
    }

    // Le bot garde le droit d'écrire pour confirmer et gérer le salon.
    await channel.permissionOverwrites.edit(me.id, { SendMessages: true }, { reason }).catch(() => {});

    return message.reply({
      content: 'Salon verrouillé : seuls les administrateurs peuvent y écrire.',
      allowedMentions: { repliedUser: false, parse: [] },
    });
  },
};
