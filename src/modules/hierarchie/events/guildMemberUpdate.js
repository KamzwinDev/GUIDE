import { scheduleRefresh } from '../updater.js';

export default {
  event: 'guildMemberUpdate',
  async execute(client, oldMember, newMember) {
    const rolesChanged = oldMember.roles.cache.size !== newMember.roles.cache.size ||
      newMember.roles.cache.some((role) => !oldMember.roles.cache.has(role.id));
    const nicknameChanged = oldMember.displayName !== newMember.displayName;
    if (rolesChanged || nicknameChanged) scheduleRefresh(client, newMember.guild.id);
  },
};
