import { BotError } from '../../../core/Errors.js';
import { resolveTarget } from '../resolve.js';
import { removeFromBlacklist } from '../service.js';

export default {
  name: 'unbl',
  aliases: ['unblacklist'],
  description: 'Retire un membre de la blacklist et le dé-bannit : -unbl @membre.',
  permissions: 'admin',
  async execute({ client, message, args }) {
    if (!args[0]) throw new BotError('Indique qui retirer : `-unbl @membre`.');

    const target = await resolveTarget(message, message.guild, args[0]);
    const removed = await removeFromBlacklist(client, message.guild, target.id);
    if (!removed) throw new BotError('Cette personne n’est pas dans la blacklist.');

    return message.reply(`<@${target.id}> retiré de la blacklist et dé-banni.`);
  },
};
