import { BotError } from '../../core/Errors.js';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from './config.js';

export async function resolveImage(input) {
  let buffer;
  let contentType = '';

  if (Buffer.isBuffer(input)) {
    buffer = input;
  } else {
    const url = String(input ?? '').trim();
    if (!/^https?:\/\//i.test(url)) {
      throw new BotError('Fournis une URL d’image valide (https://…) ou joins une image à la commande.');
    }
    let response;
    try {
      response = await fetch(url);
    } catch {
      throw new BotError('Impossible de récupérer cette image.');
    }
    if (!response.ok) throw new BotError('Cette image est inaccessible.');
    contentType = response.headers.get('content-type') ?? '';
    buffer = Buffer.from(await response.arrayBuffer());
  }

  if (!buffer.length) throw new BotError('L’image est vide.');
  if (buffer.length > MAX_IMAGE_BYTES) throw new BotError('L’image dépasse la limite de 8 Mo.');
  if (contentType && !ALLOWED_IMAGE_TYPES.has(contentType.split(';')[0].trim().toLowerCase())) {
    throw new BotError('Format non pris en charge : utilise PNG, JPEG, GIF ou WebP.');
  }
  return buffer;
}

function describeProfileError(error, action) {
  if (error instanceof BotError) return error;
  if (error?.code === 50035) {
    return new BotError(`Discord refuse cette valeur pour ${action}. Vérifie le format et les restrictions.`);
  }
  if (error?.code === 50013 || error?.code === 50001) {
    return new BotError(`GUIDE n’a pas les droits pour modifier ${action}.`);
  }
  if (error?.status === 429 || error?.code === 22009) {
    return new BotError('Discord limite les changements de profil : réessaie dans une heure.');
  }
  return error;
}

export async function setAvatar(client, input) {
  const buffer = await resolveImage(input);
  try {
    await client.user.setAvatar(buffer);
  } catch (error) {
    throw describeProfileError(error, 'l’avatar');
  }
}

export async function setBanner(client, input) {
  const buffer = await resolveImage(input);
  try {
    await client.user.setBanner(buffer);
  } catch (error) {
    throw describeProfileError(error, 'la bannière');
  }
}

export async function setUsername(client, username) {
  const name = String(username ?? '').trim();
  if (name.length < 2 || name.length > 32) {
    throw new BotError('Le pseudo doit contenir entre 2 et 32 caractères.');
  }
  try {
    await client.user.setUsername(name);
  } catch (error) {
    throw describeProfileError(error, 'le pseudo');
  }
}

export async function setNickname(client, guild, nickname) {
  const name = String(nickname ?? '').trim() || null;
  try {
    await guild.members.me.setNickname(name);
  } catch (error) {
    throw describeProfileError(error, 'le surnom');
  }
}

export async function setProfileField(client, field, value) {
  const body = {};
  if (field === 'description') body.description = String(value ?? '').trim() || null;
  if (field === 'accentColor') {
    const hex = String(value ?? '').trim();
    if (!hex) body.accent_color = null;
    else if (/^#?[0-9a-fA-F]{6}$/.test(hex)) body.accent_color = parseInt(hex.replace('#', ''), 16);
    else throw new BotError('Indique une couleur hexadécimale à 6 chiffres, par exemple #60A5FA.');
  }
  try {
    await client.rest.patch('/users/@me', { body });
  } catch (error) {
    throw describeProfileError(error, 'le profil');
  }
}
