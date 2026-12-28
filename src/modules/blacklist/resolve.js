import { BotError } from '../../core/Errors.js';

export async function resolveTarget(message, guild, token) {
  const mention = message.mentions?.users?.first();
  const idMatch = String(token ?? '').match(/\d{17,20}/);
  let userId = idMatch?.[0] ?? mention?.id ?? null;

  if (!userId) {
    const wanted = String(token ?? '').trim().toLowerCase().replace(/^@/, '');
    if (wanted) {
      const members = await guild.members.fetch().catch(() => guild.members.cache);
      const matches = [...members.values()].filter((member) =>
        member.user.username.toLowerCase() === wanted ||
        member.displayName.toLowerCase() === wanted,
      );
      if (matches.length === 1) userId = matches[0].id;
      else if (matches.length > 1) {
        throw new BotError('Plusieurs membres correspondent à ce nom : utilise une mention ou son ID Discord.');
      }
    }
  }

  if (!userId || !/^\d{17,20}$/.test(userId)) {
    throw new BotError('Indique un membre avec une mention (@membre), son pseudo ou son ID Discord.');
  }

  const member = guild.members.cache.get(userId) ?? null;
  let username = member?.user.username ?? mention?.username ?? null;
  if (!username) {
    const user = await guild.client.users.fetch(userId).catch(() => null);
    username = user?.username ?? 'inconnu';
  }
  return { id: userId, username, member };
}

export async function resolveTargetFromInteraction(interaction, guild, token) {
  const idMatch = String(token ?? '').match(/\d{17,20}/);
  if (idMatch) {
    const member = guild.members.cache.get(idMatch[0]) ?? null;
    let username = member?.user.username ?? null;
    if (!username) {
      const user = await guild.client.users.fetch(idMatch[0]).catch(() => null);
      username = user?.username ?? 'inconnu';
    }
    return { id: idMatch[0], username };
  }
  throw new BotError('Membre introuvable : utilise une mention ou son ID Discord.');
}
