import { MODULE_ID } from './config.js';
import { dispatchInteraction } from './interactions.js';
import { applyPresence } from './presence.js';
import { getStore } from './store.js';

export default {
  id: MODULE_ID,
  name: 'RPC',
  description: 'Pilote la présence et le profil de GUIDE depuis un panneau interactif.',
  async handleInteraction(interaction, context) {
    return dispatchInteraction(interaction, context);
  },
  async startup(client) {
    applyPresence(client, await getStore(client).get());
  },
};
