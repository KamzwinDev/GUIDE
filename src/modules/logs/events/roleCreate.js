import { PANEL_EMOJIS } from '../config.js';
import { timestamp } from '../format.js';
import { emitCategory } from '../helpers.js';

export default {
  event: 'roleCreate',
  async execute(client, role) {
    await emitCategory(client, role.guild, 'roles', [
      `## ${PANEL_EMOJIS.settings} Rôle créé`,
      `Rôle : <@&${role.id}> (\`${role.name}\`)`,
      `Couleur : ${role.hexColor}`,
      `Date : ${timestamp()}`,
    ]);
  },
};
