import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { loadEvents } from './EventLoader.js';
import { importDefault } from './loadFiles.js';

export async function loadModules(client) {
  let entries;
  try {
    entries = await readdir(client.settings.modulesDir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }

  for (const entry of entries.filter((item) => item.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const moduleDir = join(client.settings.modulesDir, entry.name);
    const manifestPath = join(moduleDir, 'index.js');
    let manifest;
    try {
      manifest = await importDefault(manifestPath);
    } catch (error) {
      client.logger.error('ModuleLoader', `Impossible de charger ${entry.name}: ${error.message}`);
      throw error;
    }
    if (!manifest?.id || manifest.id !== entry.name) {
      throw new Error(`Le manifeste de ${entry.name} doit déclarer un id identique au dossier.`);
    }

    const context = {
      storage: client.storage,
      permissions: client.permissions,
      updates: client.updates,
      errors: client.errors,
      logger: client.logger,
      iconsDir: client.settings.iconsDir,
    };

    if (typeof manifest.setup === 'function') await manifest.setup(context, client);
    client.modules.set(manifest.id, { ...manifest, dir: moduleDir });

    await client.commands.loadFrom(join(moduleDir, 'commands'), manifest.id);
    await loadEvents(client, join(moduleDir, 'events'), manifest.id);

    client.logger.info('ModuleLoader', `Module chargé: ${manifest.name} (${manifest.id})`);
  }
}

export async function runModuleStartup(client) {
  for (const [id, module] of client.modules) {
    if (typeof module.startup !== 'function') continue;
    try {
      await module.startup(client);
    } catch (error) {
      client.errors.describe(error, `Startup:${id}`);
    }
  }
}
