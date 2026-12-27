import { scheduleRefresh } from '../updater.js';

export default {
  event: 'guildMemberAdd',
  async execute(client, member) {
    scheduleRefresh(client, member.guild.id);
  },
};
