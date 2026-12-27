import { BotError } from '../../core/Errors.js';
import { CATEGORIES } from './config.js';
import { checkLogChannel } from './format.js';
import { buildConfigPanel, buildHelpPanel, buildInstallPanel, buildMainPanel } from './panel.js';
import { getStore } from './store.js';

async function render(interaction, payload) {
  if (interaction.isModalSubmit() || interaction.message) return interaction.update(payload);
  return interaction.reply(payload);
}

export async function dispatchInteraction(interaction, { client, parts }) {
  client.permissions.assertAdmin(interaction.member);
  const [action, sub, ...rest] = parts;
  const guild = interaction.guild;
  const guildId = interaction.guildId;
  const store = getStore(client);
  const data = await store.get(guildId);

  if (action === 'panel') return render(interaction, await buildMainPanel(data));
  if (action === 'aide') return render(interaction, await buildHelpPanel());

  if (action === 'install') {
    if (!sub) return render(interaction, await buildInstallPanel(data));
    if (sub === 'select') {
      const channelId = interaction.values?.[0];
      const channel = await guild.channels.fetch(channelId).catch(() => null);
      const problem = checkLogChannel(channel, guild);
      if (problem) throw new BotError(problem);
      return render(interaction, await buildInstallPanel(data, { selectedChannelId: channelId }));
    }
    if (sub === 'confirm') {
      const channelId = rest[0];
      const channel = await guild.channels.fetch(channelId).catch(() => null);
      const problem = checkLogChannel(channel, guild);
      if (problem) throw new BotError(problem);
      const updated = await store.update(guildId, (current) => {
        current.channelId = channelId;
        current.enabled = true;
      });
      return render(interaction, await buildInstallPanel(updated, { note: 'Module activé et salon enregistré.' }));
    }
    if (sub === 'toggle') {
      const updated = await store.update(guildId, (current) => {
        current.enabled = !current.enabled;
      });
      return render(interaction, await buildInstallPanel(updated, {
        note: updated.enabled ? 'Module activé.' : 'Module désactivé : la configuration est conservée.',
      }));
    }
    if (sub === 'uninstall') {
      const updated = await store.update(guildId, (current) => {
        current.enabled = false;
        current.channelId = null;
      });
      return render(interaction, await buildInstallPanel(updated, {
        note: 'Salon retiré et module désactivé. La configuration est conservée.',
      }));
    }
  }

  if (action === 'config') {
    if (!sub) return render(interaction, await buildConfigPanel(guild, data));
    if (sub === 'category') {
      const key = rest[0];
      if (!(key in CATEGORIES)) throw new BotError('Catégorie inconnue.');
      const updated = await store.update(guildId, (current) => {
        current.categories[key] = !current.categories[key];
      });
      return render(interaction, await buildConfigPanel(guild, updated, {
        note: `${CATEGORIES[key]} ${updated.categories[key] ? 'activé' : 'désactivé'}.`,
      }));
    }
    if (sub === 'ignorebots' || sub === 'ignoreadmins') {
      const field = sub === 'ignorebots' ? 'ignoreBots' : 'ignoreAdmins';
      const updated = await store.update(guildId, (current) => {
        current[field] = !current[field];
      });
      return render(interaction, await buildConfigPanel(guild, updated, { note: 'Réglage mis à jour.' }));
    }
    if (sub === 'ignorechannel' || sub === 'unignorechannel') {
      const values = interaction.values ?? [];
      const updated = await store.update(guildId, (current) => {
        if (sub === 'ignorechannel') {
          const set = new Set(current.ignoredChannels);
          for (const id of values) set.add(id);
          current.ignoredChannels = [...set];
        } else {
          current.ignoredChannels = current.ignoredChannels.filter((id) => !values.includes(id));
        }
      });
      return render(interaction, await buildConfigPanel(guild, updated, { note: 'Salons ignorés mis à jour.' }));
    }
  }

  throw new BotError('Action Logs inconnue.');
}
