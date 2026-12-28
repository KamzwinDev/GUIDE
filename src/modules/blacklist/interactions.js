import { BotError } from '../../core/Errors.js';
import { buildListPanel } from './panel.js';
import { removeFromBlacklist } from './service.js';
import { getStore } from './store.js';

async function render(interaction, payload) {
  if (interaction.message) return interaction.update(payload);
  return interaction.reply(payload);
}

export async function dispatchInteraction(interaction, { client, parts }) {
  client.permissions.assertAdmin(interaction.member);
  const [action, sub, ...rest] = parts;
  const store = getStore(client);

  if (action === 'list' && sub === 'page') {
    return render(interaction, await buildListPanel(await store.get(interaction.guildId), {
      page: Number(rest[0]) || 0,
    }));
  }

  if (action === 'list' && sub === 'remove') {
    const userId = interaction.values?.[0];
    if (!userId) throw new BotError('Aucune personne sélectionnée.');
    const removed = await removeFromBlacklist(client, interaction.guild, userId);
    const data = await store.get(interaction.guildId);
    return render(interaction, await buildListPanel(data, {
      note: removed
        ? `<@${userId}> retiré de la blacklist et dé-banni.`
        : 'Cette personne n’était pas dans la blacklist.',
    }));
  }

  throw new BotError('Action Blacklist inconnue.');
}
