import { buildMainPanel } from '../panel.js';
import { getStore } from '../store.js';

export default {
  name: 'gw',
  aliases: ['giveaway', 'tirage'],
  description: 'Ouvre le panneau des giveaways (création, conditions, tirage).',
  permissions: 'admin',
  async execute({ client, message }) {
    const data = await getStore(client).get(message.guildId);
    await message.reply({
      ...(await buildMainPanel(data)),
      allowedMentions: { repliedUser: false },
    });
  },
};
