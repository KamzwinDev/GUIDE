import { PANEL_EMOJIS } from '../config.js';
import { timestamp } from '../format.js';
import { emitCategory } from '../helpers.js';

export default {
  event: 'roleDelete',
  async execute(client, role) {
    await emitCategory(client, role.guild, 'roles', [
      `## ${PANEL_EMOJIS.settings} Rôle supprimé`,
      `Nom : ${role.name} (\`${role.id}\`)`,
      `Date : ${timestamp()}`,
    ]);
  },
};
