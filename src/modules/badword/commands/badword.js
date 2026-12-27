import { buildMainPanel } from '../panel.js';
import { getStore } from '../store.js';

export default {
  name: 'badword',
  aliases: ['badwords', 'filtre'],
  description: 'Ouvre le panneau interactif du module Badword.',
  permissions: 'admin',
  async execute({ client, message }) {
    const data = await getStore(client).get(message.guildId);
    await message.reply({
      ...(await buildMainPanel(data)),
      allowedMentions: { repliedUser: false },
    });
  },
};
