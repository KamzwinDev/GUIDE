import { MODULE_ID } from './config.js';
import { dispatchInteraction } from './interactions.js';
import { startup } from './updater.js';

export default {
  id: MODULE_ID,
  name: 'Hiérarchie',
  description: 'Panneau de hiérarchie des rôles avec catégories, priorités et actualisations automatiques.',
  async handleInteraction(interaction, context) {
    return dispatchInteraction(interaction, context);
  },
  async startup(client) {
    await startup(client);
  },
};
