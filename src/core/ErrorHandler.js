import { DiscordAPIError, MessageFlags } from 'discord.js';
import { API_MESSAGES, BotError } from './Errors.js';

const DEFAULT_MESSAGE = "Une erreur est survenue. Réessaie dans un instant ou contacte l'administration.";

export class ErrorHandler {
  constructor(logger) {
    this.logger = logger;
  }

  describe(error, scope) {
    if (error instanceof BotError) return error.userMessage;
    if (error instanceof DiscordAPIError) {
      this.logger.error(scope, `Discord API ${error.code}: ${error.message}`);
      return API_MESSAGES[error.code] ?? DEFAULT_MESSAGE;
    }
    this.logger.error(scope, error?.stack ?? String(error));
    return DEFAULT_MESSAGE;
  }

  async respond(target, error, scope) {
    const message = this.describe(error, scope);
    if (!target) return message;

    const payload = { content: message, flags: MessageFlags.Ephemeral };

    try {
      if (typeof target.replied === 'boolean' && (target.replied || target.deferred)) {
        await target.followUp(payload);
      } else if (typeof target.reply === 'function') {
        await target.reply(payload);
      } else {
        await target.send({ content: message });
      }
    } catch (sendError) {
      this.logger.warn(scope, `Impossible d'envoyer le message d'erreur: ${sendError.message}`);
    }
    return message;
  }
}
