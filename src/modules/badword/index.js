import { MODULE_ID } from './config.js';
import { dispatchInteraction } from './interactions.js';

export default {
  id: MODULE_ID,
  name: 'Badword',
  description: 'Filtre les mots interdits avec exceptions, sanctions indépendantes et journaux de modération.',
  async handleInteraction(interaction, context) {
    return dispatchInteraction(interaction, context);
  },
};
