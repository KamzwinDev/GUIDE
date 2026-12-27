import { sanitizeContent, timestamp } from '../format.js';
import { emitCategory, messageContext } from '../helpers.js';
import { PANEL_EMOJIS } from '../config.js';

export default {
  event: 'messageDelete',
  async execute(client, message) {
    if (!message.inGuild?.()) return;
    const { skip } = await messageContext(client, message);
    if (skip) return;

    await emitCategory(client, message.guild, 'messages', [
      `## ${PANEL_EMOJIS.book} Message supprimé`,
      `Auteur : ${message.author ? `<@${message.author.id}>` : 'inconnu'}`,
      `Salon : <#${message.channelId}>`,
      `Contenu : ${sanitizeContent(message.content)}`,
      `Pièces jointes : ${message.attachments?.size ?? 0}`,
      `Date : ${timestamp()}`,
    ]);
  },
};
