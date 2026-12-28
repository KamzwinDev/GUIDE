import { getStore } from '../store.js';
import { recordMessage } from '../tracker.js';

export default {
  event: 'messageCreate',
  async execute(client, message) {
    if (message.author?.bot || message.webhookId || !message.inGuild()) return;
    const data = await getStore(client).get(message.guildId);
    const activeIds = data.giveaways
      .filter((gw) => gw.status === 'active' && gw.conditions.minMessages > 0)
      .map((gw) => gw.id);
    if (activeIds.length) recordMessage(activeIds, message.author.id);
  },
};
