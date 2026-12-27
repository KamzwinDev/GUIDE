import { buildHierarchyPayload } from './builder.js';
import { HierarchyStore } from './store.js';

export function getStore(client) {
  return new HierarchyStore(client.storage);
}

export async function refresh(client, guildId) {
  const hierarchyStore = getStore(client);
  const data = await hierarchyStore.get(guildId);
  if (!data.installed || !data.channelId || !data.messageId) return false;

  const guild = await client.guilds.fetch(guildId).catch(() => null);
  if (!guild) return false;

  const channel = await guild.channels.fetch(data.channelId).catch(() => null);
  if (!channel) {
    client.logger.warn('hierarchie', `Salon ${data.channelId} introuvable pour ${guildId}.`);
    return false;
  }

  client.permissions.assertBotChannel(channel, guild);
  const { components, flags } = await buildHierarchyPayload(client, guild, data);

  let message = await channel.messages.fetch(data.messageId).catch(() => null);
  if (message) {
    await message.edit({ components, flags, embeds: [], attachments: [] });
  } else {
    message = await channel.send({ components, flags });
    await hierarchyStore.update(guildId, (current) => {
      current.messageId = message.id;
    });
  }
  return true;
}

export function scheduleRefresh(client, guildId, delay = 250) {
  if (!guildId) return;
  client.updates.schedule(`hierarchie:${guildId}`, () => refresh(client, guildId), { delay });
}

function enqueue(client, guildId, task) {
  return new Promise((resolve, reject) => {
    client.updates.schedule(`hierarchie:${guildId}`, async () => {
      try {
        resolve(await task());
      } catch (error) {
        reject(error);
      }
    }, { delay: 0 });
  });
}

export function install(client, guild, channel) {
  return enqueue(client, guild.id, async () => {
    client.permissions.assertBotChannel(channel, guild);
    const hierarchyStore = getStore(client);
    const data = await hierarchyStore.get(guild.id);
    const { components, flags } = await buildHierarchyPayload(client, guild, data);

    if (data.installed && data.channelId === channel.id && data.messageId) {
      const existing = await channel.messages.fetch(data.messageId).catch(() => null);
      if (existing) {
        await existing.edit({ components, flags, embeds: [], attachments: [] });
        await hierarchyStore.update(guild.id, (current) => {
          current.autoRefresh = true;
        });
        return 'already';
      }
    }

    if (data.installed && data.messageId) {
      const previousChannel = await guild.channels.fetch(data.channelId).catch(() => null);
      const previousMessage = await previousChannel?.messages?.fetch(data.messageId).catch(() => null);
      await previousMessage?.delete().catch(() => {});
    }

    const message = await channel.send({ components, flags });
    await hierarchyStore.update(guild.id, (current) => {
      current.installed = true;
      current.channelId = channel.id;
      current.messageId = message.id;
      current.autoRefresh = true;
    });
    return 'installed';
  });
}

export function uninstall(client, guild) {
  return enqueue(client, guild.id, async () => {
    const hierarchyStore = getStore(client);
    const data = await hierarchyStore.get(guild.id);
    if (data.channelId && data.messageId) {
      const channel = await guild.channels.fetch(data.channelId).catch(() => null);
      const message = await channel?.messages?.fetch(data.messageId).catch(() => null);
      await message?.delete().catch(() => {});
    }
    await hierarchyStore.update(guild.id, (current) => {
      current.installed = false;
      current.channelId = null;
      current.messageId = null;
      current.autoRefresh = false;
    });
  });
}

export async function startup(client) {
  const hierarchyStore = getStore(client);
  for (const guildId of await hierarchyStore.listInstalledGuilds()) {
    const data = await hierarchyStore.get(guildId);
    if (!data.autoRefresh) continue;
    try {
      await refresh(client, guildId);
      client.logger.info('hierarchie', `Synchronisation au démarrage effectuée pour ${guildId}.`);
    } catch (error) {
      client.errors.describe(error, `Startup:hierarchie:${guildId}`);
    }
  }
}
