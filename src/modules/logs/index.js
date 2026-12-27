import { MODULE_ID } from './config.js';
import { dispatchInteraction } from './interactions.js';

export default {
  id: MODULE_ID,
  name: 'Logs',
  description: 'Journaux de messages, modération, départs et rôles dans un salon configurable.',
  async handleInteraction(interaction, context) {
    return dispatchInteraction(interaction, context);
  },
};
