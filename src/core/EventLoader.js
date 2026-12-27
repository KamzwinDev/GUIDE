import { importDefault, loadFiles } from './loadFiles.js';

export async function loadEvents(client, dir, moduleId = null) {
  for (const file of await loadFiles(dir)) {
    const definition = await importDefault(file);
    if (!definition?.event || typeof definition.execute !== 'function') continue;
    if (moduleId && definition.module && definition.module !== moduleId) continue;

    const bound = async (...args) => {
      try {
        await definition.execute(client, ...args);
      } catch (error) {
        client.errors.respond(args[0], error, `Event:${definition.event}`);
      }
    };

    if (definition.once) client.once(definition.event, bound);
    else client.on(definition.event, bound);

    client.logger.debug('EventLoader', `Événement chargé: ${definition.event} (${file})`);
  }
}
