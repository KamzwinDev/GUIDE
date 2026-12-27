import { scheduleRefresh } from '../updater.js';

export default {
  event: 'roleUpdate',
  async execute(client, oldRole, newRole) {
    if (oldRole.name === newRole.name && oldRole.hexColor === newRole.hexColor) return;
    scheduleRefresh(client, newRole.guild.id);
  },
};
