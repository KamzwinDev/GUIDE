const CUSTOM_EMOJI = /^<(a?):([A-Za-z0-9_]{2,32}):(\d{17,20})>$/;
const STREAM_URL = /^https:\/\/(www\.)?(twitch\.tv|youtube\.com)\/.+/i;

export function parseActivityEmoji(raw) {
  const value = String(raw ?? '').trim();
  if (!value) return undefined;
  const match = value.match(CUSTOM_EMOJI);
  if (match) {
    return { name: match[2], id: match[3], animated: match[1] === 'a' };
  }
  return { name: value };
}

export function buildActivity(activity) {
  if (!activity?.name) return null;

  if (activity.type === 4) {
    return {
      type: 4,
      name: 'Custom Status',
      state: activity.state || activity.name,
      emoji: parseActivityEmoji(activity.emoji),
    };
  }

  const payload = {
    type: Number.isInteger(activity.type) ? activity.type : 0,
    name: activity.name,
  };
  if (activity.details) payload.details = activity.details;
  if (activity.state) payload.state = activity.state;
  if (activity.type === 1 && STREAM_URL.test(activity.url ?? '')) payload.url = activity.url;

  const emoji = parseActivityEmoji(activity.emoji);
  if (emoji) payload.emoji = emoji;

  if (activity.timestampStart) {
    payload.timestamps = { start: activity.timestampStart };
  }

  if (Array.isArray(activity.buttons) && activity.buttons.length) {
    const buttons = activity.buttons
      .filter((button) => button?.label && button?.url)
      .slice(0, 2)
      .map((button) => ({ label: button.label, url: button.url }));
    if (buttons.length) payload.buttons = buttons;
  }

  return payload;
}

export function applyPresence(client, config) {
  const activity = buildActivity(config.activity);
  const packet = {
    status: config.status ?? 'online',
    afk: false,
    since: null,
    activities: activity ? [activity] : [],
  };
  client.ws.broadcast({ op: 3, d: packet });
  return packet;
}
