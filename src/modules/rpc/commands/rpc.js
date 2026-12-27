import { BotError } from '../../../core/Errors.js';
import { DEFAULT_RPC, STATUSES } from '../config.js';
import { buildMainPanel } from '../panel.js';
import { applyPresence } from '../presence.js';
import { setAvatar, setBanner } from '../profile.js';
import { getStore } from '../store.js';

const STATUS_ALIASES = {
  online: 'online',
  'en ligne': 'online',
  idle: 'idle',
  inactif: 'idle',
  dnd: 'dnd',
  'ne pas deranger': 'dnd',
  invisible: 'invisible',
};

export default {
  name: 'rpc',
  aliases: ['presence'],
  description: 'Ouvre le panneau RPC ou applique un réglage rapidement.',
  permissions: 'admin',
  async execute({ client, message, args }) {
    const [sub, ...rest] = args;

    if (!sub) {
      const payload = await buildMainPanel(await getStore(client).get());
      return message.reply({ ...payload, allowedMentions: { repliedUser: false } });
    }

    if (sub === 'status') {
      const raw = rest.join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const status = STATUS_ALIASES[raw];
      if (!status || !Object.values(STATUSES).includes(status)) {
        throw new BotError('Statut valide : online, idle, dnd ou invisible.');
      }
      const store = getStore(client);
      const data = await store.update((current) => {
        current.status = status;
      });
      applyPresence(client, data);
      return message.reply(`Statut du bot : **${status}**.`);
    }

    if (sub === 'activity') {
      const name = rest.join(' ').trim();
      if (!name) throw new BotError('Indique le nom de l’activité, par exemple `-rpc activity GUIDE`.');
      const store = getStore(client);
      const data = await store.update((current) => {
        current.activity.name = name;
      });
      applyPresence(client, data);
      return message.reply(`Activité du bot : **${name}**.`);
    }

    if (sub === 'avatar' || sub === 'banner') {
      const attachment = message.attachments.first()?.url;
      const url = attachment ?? rest.join(' ').trim();
      if (!url) throw new BotError(`Joins une image ou donne une URL : \`-rpc ${sub} <URL>\`.`);
      if (sub === 'avatar') await setAvatar(client, url);
      else await setBanner(client, url);
      return message.reply(sub === 'avatar' ? 'Avatar mis à jour.' : 'Bannière mise à jour.');
    }

    if (sub === 'reset') {
      const store = getStore(client);
      const data = await store.update(() => ({
        status: DEFAULT_RPC.status,
        activity: { ...DEFAULT_RPC.activity },
      }));
      applyPresence(client, data);
      return message.reply('Présence réinitialisée.');
    }

    throw new BotError('Sous-commande inconnue. Utilise `-rpc` pour ouvrir le panneau.');
  },
};
