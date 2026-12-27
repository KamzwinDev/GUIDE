import { buildMainPanel } from '../panel.js';

export default {
  name: 'hiérarchie',
  aliases: ['hierarchie'],
  description: 'Ouvre le panneau interactif du module Hiérarchie.',
  permissions: 'admin',
  async execute({ client, message }) {
    const payload = await buildMainPanel(client.settings.iconsDir);
    await message.reply({ ...payload, allowedMentions: { repliedUser: false } });
  },
};
