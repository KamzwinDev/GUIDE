import { buildMainPanel } from '../panel.js';
import { getStore } from '../store.js';

export default {
  name: 'logs',
  aliases: ['journal', 'journaux'],
  description: 'Ouvre le panneau interactif des journaux de modération.',
  permissions: 'admin',
  async execute({ client, message }) {
    const data = await getStore(client).get(message.guildId);
    await message.reply({
      ...(await buildMainPanel(data)),
      allowedMentions: { repliedUser: false },
    });
  },
};
