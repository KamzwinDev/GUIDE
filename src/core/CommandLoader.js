import { BotError } from './Errors.js';
import { importDefault, loadFiles } from './loadFiles.js';

export function normalizeCommandName(name) {
  return String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export class CommandRegistry {
  constructor(client) {
    this.client = client;
    this.commands = new Map();
    this.slash = new Map();
  }

  register(command) {
    if (!command?.name) throw new Error('Commande sans nom.');
    const names = [command.name, ...(command.aliases ?? [])].map(normalizeCommandName);
    for (const name of names) this.commands.set(name, command);
    if (command.slash?.name) this.slash.set(command.slash.name, command);
  }

  async handleMessage(message) {
    const { prefix } = this.client.settings;
    if (!message.content.startsWith(prefix)) return;

    const body = message.content.slice(prefix.length).trim();
    if (!body) return;

    const [rawName, ...args] = body.split(/\s+/);
    const command = this.commands.get(normalizeCommandName(rawName));
    if (!command) return;

    if (command.module && !this.client.modules.has(command.module)) return;
    if (command.permissions === 'admin') {
      this.client.permissions.assertAdmin(message.member);
    } else if (command.permissions === 'owner') {
      if (!this.client.permissions.isOwner(message.author)) {
        throw new BotError('Cette commande est réservée au propriétaire du bot.');
      }
    }

    await command.execute({ client: this.client, message, args });
  }

  async loadFrom(dir, moduleId = null) {
    for (const file of await loadFiles(dir)) {
      const command = await importDefault(file);
      if (!command) continue;
      this.register({ ...command, module: command.module ?? moduleId });
      this.client.logger.debug('CommandLoader', `Commande chargée: ${command.name} (${file})`);
    }
  }
}
