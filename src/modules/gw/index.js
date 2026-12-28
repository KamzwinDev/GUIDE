import { MODULE_ID } from './config.js';
import { dispatchInteraction } from './interactions.js';
import { resumeGiveaways } from './service.js';

export default {
  id: MODULE_ID,
  name: 'Giveaways',
  description: 'Giveaways avec conditions vérifiées au tirage : rôle requis, vocal du début à la fin, activité dans le chat, reroll ou nuke du salon.',
  async handleInteraction(interaction, context) {
    return dispatchInteraction(interaction, context);
  },
  async startup(client) {
    await resumeGiveaways(client);
  },
};
