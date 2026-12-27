import { emitLog, shouldSkipMessage } from './format.js';
import { getStore } from './store.js';

export async function emitCategory(client, guild, category, lines) {
  const data = await getStore(client).get(guild.id);
  return emitLog(client, guild, data, category, lines);
}

export async function messageContext(client, message) {
  const data = await getStore(client).get(message.guildId);
  return { data, skip: shouldSkipMessage(client, message, data) };
}
