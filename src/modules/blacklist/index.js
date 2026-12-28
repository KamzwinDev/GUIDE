import { MODULE_ID } from './config.js';
import { dispatchInteraction } from './interactions.js';
import { sweepBlacklist } from './service.js';

export default {
  id: MODULE_ID,
  name: 'Blacklist',
  description: 'Blacklist permanente avec ban automatique et re-ban dès qu’une personne blacklistée est dé-bannie.',
  async handleInteraction(interaction, context) {
    return dispatchInteraction(interaction, context);
  },
  async startup(client) {
    await sweepBlacklist(client);
  },
};
