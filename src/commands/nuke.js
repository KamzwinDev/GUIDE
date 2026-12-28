import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { BotError } from '../core/Errors.js';

export default {
  name: 'nuke',
  aliases: ['nukesalon'],
  description: 'Supprime le salon actuel et le recrée à l’identique (même nom, topic, permissions et position).',
  permissions: 'admin',
  async execute({ message }) {
    const channel = message.channel;
    const guild = message.guild;

    if (!channel || channel.isThread?.()) {
      throw new BotError('Utilise -nuke dans un salon textuel du serveur.');
    }
    if (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement) {
      throw new BotError('Seuls les salons textuels et d’annonces peuvent être nukés.');
    }

    const me = guild?.members?.me;
    if (!me?.permissions?.has(PermissionFlagsBits.ManageChannels)) {
      throw new BotError('GUIDE a besoin de la permission « Gérer les salons » pour nuker ce salon.');
    }

    const reason = `Nuke par ${message.author.tag}`;
    let cloned;
    try {
      cloned = await channel.clone({ reason });
    } catch (error) {
      if (error?.code === 50013) {
        throw new BotError('GUIDE n’a pas les droits pour recréer ce salon (permission « Gérer les salons »).');
      }
      throw error;
    }

    try {
      await channel.delete(reason);
    } catch {
      await channel.send({
        content: 'Le nouveau salon a été créé mais l’ancien n’a pas pu être supprimé. Supprime l’ancien manuellement.',
        allowedMentions: { parse: [] },
      }).catch(() => {});
      throw new BotError('Le nouveau salon a été créé mais l’ancien n’a pas pu être supprimé.');
    }

    await cloned.send({
      content: `Salon nuké par <@${message.author.id}> — tous les messages ont été supprimés.`,
      allowedMentions: { users: [message.author.id] },
    }).catch(() => {});
  },
};
