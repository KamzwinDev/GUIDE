import { getStore } from '../store.js';
import { recordVoiceState } from '../tracker.js';

export default {
  event: 'voiceStateUpdate',
  async execute(client, oldState, newState) {
    const userId = newState.member?.id ?? oldState.member?.id;
    if (!userId || !newState.guild) return;
    const data = await getStore(client).get(newState.guild.id);
    const activeIds = data.giveaways
      .filter((gw) => gw.status === 'active' && (gw.conditions.voiceMode ?? (gw.conditions.requireVoice ? 'whole' : 'none')) === 'whole')
      .map((gw) => gw.id);
    if (activeIds.length) {
      recordVoiceState(activeIds, userId, oldState.channelId, newState.channelId);
    }
  },
};
