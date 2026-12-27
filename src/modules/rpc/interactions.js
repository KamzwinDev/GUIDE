import { BotError } from '../../core/Errors.js';
import { ACTIVITY_TYPES, DEFAULT_RPC, STATUSES } from './config.js';
import { buildModal } from './modals.js';
import {
  buildHelpPanel,
  buildMainPanel,
  buildPresencePanel,
  buildProfilePanel,
} from './panel.js';
import { applyPresence } from './presence.js';
import { resolveImage, setAvatar, setBanner, setNickname, setProfileField, setUsername } from './profile.js';
import { getStore } from './store.js';

function validateUrl(value, label) {
  const url = String(value ?? '').trim();
  if (!url) return '';
  if (!/^https:\/\/\S+$/i.test(url)) {
    throw new BotError(`${label} doit être une URL https valide.`);
  }
  return url;
}

async function render(interaction, payload) {
  if (interaction.isModalSubmit() || interaction.message) return interaction.update(payload);
  return interaction.reply(payload);
}

async function updatePresence(client, mutator, note) {
  const store = getStore(client);
  const data = await store.update(mutator);
  applyPresence(client, data);
  return { data, note };
}

export async function handleInteraction(interaction, { client, parts }) {
  client.permissions.assertAdmin(interaction.member);
  const [action, sub] = parts;
  const data = await getStore(client).get();

  if (action === 'panel') return render(interaction, await buildMainPanel(data));
  if (action === 'aide') return render(interaction, await buildHelpPanel());
  if (action === 'presence') return render(interaction, await buildPresencePanel(data));
  if (action === 'profile') return render(interaction, await buildProfilePanel(client, data));

  if (action === 'status' || action === 'type') {
    const value = interaction.values?.[0];
    if (action === 'status' && !Object.values(STATUSES).includes(value)) {
      throw new BotError('Statut inconnu.');
    }
    const type = Number(value);
    if (action === 'type' && !Object.values(ACTIVITY_TYPES).includes(type)) {
      throw new BotError('Type d’activité inconnu.');
    }
    const { data: updated, note } = await updatePresence(client, (current) => {
      if (action === 'status') current.status = value;
      else current.activity.type = type;
    }, action === 'status' ? 'Statut mis à jour.' : 'Type d’activité mis à jour.');
    return render(interaction, await buildPresencePanel(updated, { note }));
  }

  if (action === 'clearactivity') {
    const { data: updated, note } = await updatePresence(client, (current) => {
      current.activity = { ...DEFAULT_RPC.activity };
    }, 'Activité effacée.');
    return render(interaction, await buildPresencePanel(updated, { note }));
  }

  if (action === 'reset') {
    const { data: updated, note } = await updatePresence(() => ({
      status: DEFAULT_RPC.status,
      activity: { ...DEFAULT_RPC.activity },
    }), 'Présence réinitialisée.');
    return render(interaction, await buildPresencePanel(updated, { note }));
  }

  if (action === 'modal') {
    const modal = buildModal(sub);
    if (!modal) throw new BotError('Formulaire inconnu.');
    return interaction.showModal(modal);
  }

  throw new BotError('Action RPC inconnue.');
}

export async function handleModal(interaction, { client, parts }) {
  client.permissions.assertAdmin(interaction.member);
  const [, kind] = parts;
  const field = (name) => interaction.fields.getTextInputValue(name)?.trim() ?? '';

  if (kind === 'activitymain' || kind === 'activityextra') {
    const { data, note } = await updatePresence(client, (current) => {
      if (kind === 'activitymain') {
        current.activity.name = field('name');
        current.activity.details = field('details');
        current.activity.state = field('state');
        current.activity.emoji = field('emoji');
      } else {
        current.activity.url = validateUrl(field('url'), 'L’URL de stream');
        current.activity.buttons = [
          { label: field('button1label'), url: validateUrl(field('button1url'), 'L’URL du bouton 1') },
          { label: field('button2label'), url: validateUrl(field('button2url'), 'L’URL du bouton 2') },
        ].filter((button) => button.label && button.url);
      }
    }, 'Activité mise à jour.');
    return render(interaction, await buildPresencePanel(data, { note }));
  }

  if (kind === 'avatar' || kind === 'banner') {
    const url = field('url');
    if (kind === 'avatar') await setAvatar(client, url);
    else await setBanner(client, url);
    return render(interaction, await buildProfilePanel(client, await getStore(client).get(), {
      note: kind === 'avatar' ? 'Avatar mis à jour.' : 'Bannière mise à jour.',
    }));
  }

  if (kind === 'username') {
    await setUsername(client, field('username'));
    return render(interaction, await buildProfilePanel(client, await getStore(client).get(), {
      note: 'Pseudo mis à jour.',
    }));
  }

  if (kind === 'nickname') {
    await setNickname(client, interaction.guild, field('nickname'));
    return render(interaction, await buildProfilePanel(client, await getStore(client).get(), {
      note: 'Surnom mis à jour.',
    }));
  }

  if (kind === 'description' || kind === 'accentColor') {
    await setProfileField(client, kind, field(kind));
    return render(interaction, await buildProfilePanel(client, await getStore(client).get(), {
      note: 'Profil mis à jour.',
    }));
  }

  throw new BotError('Formulaire RPC inconnu.');
}

export async function dispatchInteraction(interaction, context) {
  if (interaction.isModalSubmit()) return handleModal(interaction, context);
  return handleInteraction(interaction, context);
}
