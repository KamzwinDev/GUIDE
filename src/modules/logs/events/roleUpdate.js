import { PANEL_EMOJIS } from '../config.js';
import { timestamp } from '../format.js';
import { emitCategory } from '../helpers.js';

export default {
  event: 'roleUpdate',
  async execute(client, oldRole, newRole) {
    const changes = [];
    if (oldRole.name !== newRole.name) changes.push(`Nom : ${oldRole.name} → ${newRole.name}`);
    if (oldRole.hexColor !== newRole.hexColor) changes.push(`Couleur : ${oldRole.hexColor} → ${newRole.hexColor}`);
    if (!oldRole.permissions.bitfield.equals(newRole.permissions.bitfield)) changes.push('Permissions modifiées');
    if (!changes.length) return;

    await emitCategory(client, newRole.guild, 'roles', [
      `## ${PANEL_EMOJIS.settings} Rôle modifié`,
      `Rôle : <@&${newRole.id}> (\`${newRole.name}\`)`,
      ...changes,
      `Date : ${timestamp()}`,
    ]);
  },
};
