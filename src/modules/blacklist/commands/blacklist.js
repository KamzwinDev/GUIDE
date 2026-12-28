import { BotError } from '../../../core/Errors.js';
import { buildListPanel } from '../panel.js';
import { resolveTarget } from '../resolve.js';
import { blacklistUser, removeFromBlacklist } from '../service.js';
import { getStore } from '../store.js';

const REMOVE_SUBCOMMANDS = new Set(['remove', 'del', 'unbl', 'unblacklist', 'retirer']);

export default {
  name: 'bl',
  aliases: ['blacklist'],
  description: 'Gère la blacklist : -bl @membre raison, -bl seul affiche la liste, -bl remove @membre pour retirer.',
  permissions: 'admin',
  async execute({ client, message, args }) {
    const guild = message.guild;
    const store = getStore(client);

    if (!args.length) {
      const payload = await buildListPanel(await store.get(guild.id));
      return message.reply({ ...payload, allowedMentions: { repliedUser: false } });
    }

    const [first, ...rest] = args;

    if (REMOVE_SUBCOMMANDS.has(first.toLowerCase())) {
      const targetToken = rest[0];
      if (!targetToken) throw new BotError('Indique qui retirer : `-bl remove @membre`.');
      const target = await resolveTarget(message, guild, targetToken);
      const removed = await removeFromBlacklist(client, guild, target.id);
      if (!removed) throw new BotError('Cette personne n’est pas dans la blacklist.');
      return message.reply(`<@${target.id}> retiré de la blacklist et dé-banni.`);
    }

    const target = await resolveTarget(message, guild, first);
    const reason = rest.join(' ').trim();
    const { entry, already } = await blacklistUser(client, guild, {
      userId: target.id,
      username: target.username,
      reason,
      actorId: message.author.id,
    });

    const note = already
      ? `<@${target.id}> était déjà blacklisté : entrée mise à jour et ban réappliqué.`
      : `<@${target.id}> ajouté à la blacklist et banni${reason ? ` (raison : ${entry.reason})` : ''}.`;
    return message.reply({ content: note, allowedMentions: { users: [target.id] } });
  },
};
