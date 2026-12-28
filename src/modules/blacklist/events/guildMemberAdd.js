import { rebanIfBlacklisted } from '../service.js';

export default {
  event: 'guildMemberAdd',
  async execute(client, member) {
    await rebanIfBlacklisted(client, member.guild, member.id, 'arrivée sur le serveur');
  },
};
