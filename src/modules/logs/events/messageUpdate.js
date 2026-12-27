import { sanitizeContent, timestamp } from '../format.js';
import { emitCategory, messageContext } from '../helpers.js';
import { PANEL_EMOJIS } from '../config.js';

export default {
  event: 'messageUpdate',
  async execute(client, oldMessage, newMessage) {
    if (!newMessage.inGuild?.()) return;
    if (oldMessage.content === newMessage.content) return;
    const { skip } = await messageContext(client, newMessage);
    if (skip) return;

    await emitCategory(client, newMessage.guild, 'messages', [
      `## ${PANEL_EMOJIS.book} Message modifié`,
      `Auteur : ${newMessage.author ? `<@${newMessage.author.id}>` : 'inconnu'}`,
      `Salon : <#${newMessage.channelId}>`,
      `Avant : ${sanitizeContent(oldMessage.content)}`,
      `Après : ${sanitizeContent(newMessage.content)}`,
      `Date : ${timestamp()}`,
    ]);
  },
};
