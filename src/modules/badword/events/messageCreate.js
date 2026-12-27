import { handleMessage } from '../sanctions.js';
import { getStore } from '../store.js';

export default {
  event: 'messageCreate',
  async execute(client, message) {
    if (message.author?.bot || message.webhookId || !message.inGuild()) return;
    const data = await getStore(client).get(message.guildId);
    await handleMessage(client, message, data);
  },
};
