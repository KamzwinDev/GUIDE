import { Client, GatewayIntentBits, Partials } from 'discord.js';
import { config } from './Config.js';
import { logger } from './Logger.js';
import { ErrorHandler } from './ErrorHandler.js';
import { Storage } from './Storage.js';
import { Permissions } from './Permissions.js';
import { UpdateQueue } from './UpdateQueue.js';
import { CommandRegistry } from './CommandLoader.js';
import { InteractionRouter } from './InteractionRouter.js';
import { loadModules, runModuleStartup } from './ModuleLoader.js';
import { loadEvents } from './EventLoader.js';

export class GUIDEClient extends Client {
  constructor() {
    super({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.MessageContent,
      ],
      partials: [Partials.Channel, Partials.GuildMember, Partials.Message, Partials.User],
    });

    this.settings = config;
    this.logger = logger;
    this.errors = new ErrorHandler(logger);
    this.storage = new Storage(config.dataDir);
    this.permissions = new Permissions(config);
    this.updates = new UpdateQueue(logger);
    this.commands = new CommandRegistry(this);
    this.router = new InteractionRouter(this);
    this.modules = new Map();
  }

  async load() {
    await loadModules(this);
    await loadEvents(this, this.settings.eventsDir);
    await this.commands.loadFrom(this.settings.commandsDir);
  }

  async startup() {
    await runModuleStartup(this);
  }
}
