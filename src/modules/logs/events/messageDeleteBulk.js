import { timestamp } from '../format.js';
import { emitCategory, messageContext } from '../helpers.js';
import { PANEL_EMOJIS } from '../config.js';

export default {
  event: 'messageDeleteBulk',
  async execute(client, messages) {
    const first = messages.first();
    if (!first?.inGuild?.()) return;
    const { skip } = await messageContext(client, first);
    if (skip) return;

    await emitCategory(client, first.guild, 'messages', [
      `## ${PANEL_EMOJIS.book} Suppression en masse`,
      `Salon : <#${first.channelId}>`,
      `Messages supprimés : ${messages.size}`,
      `Date : ${timestamp()}`,
    ]);
  },
};
