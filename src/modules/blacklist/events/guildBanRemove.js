import { rebanIfBlacklisted } from '../service.js';

export default {
  event: 'guildBanRemove',
  async execute(client, ban) {
    await rebanIfBlacklisted(client, ban.guild, ban.user.id, 'dé-bannissement détecté');
  },
};
