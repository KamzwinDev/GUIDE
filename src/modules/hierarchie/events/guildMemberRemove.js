import { scheduleRefresh } from '../updater.js';

export default {
  event: 'guildMemberRemove',
  async execute(client, member) {
    scheduleRefresh(client, member.guild.id);
  },
};
