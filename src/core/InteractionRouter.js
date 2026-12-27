import { MessageFlags } from 'discord.js';

export class InteractionRouter {
  constructor(client) {
    this.client = client;
  }

  async handle(interaction) {
    if (interaction.isChatInputCommand?.()) {
      const command = this.client.commands.slash.get(interaction.commandName);
      if (!command?.executeSlash) return;
      try {
        await command.executeSlash({ client: this.client, interaction });
      } catch (error) {
        await this.client.errors.respond(interaction, error, `Slash:${interaction.commandName}`);
      }
      return;
    }

    const isComponent = interaction.isButton?.() ||
      interaction.isAnySelectMenu?.() ||
      interaction.isModalSubmit?.();
    if (!isComponent) return;

    const [root, moduleId, ...rest] = String(interaction.customId).split(':');
    if (root !== 'guide') return;

    const module = this.client.modules.get(moduleId);
    if (!module?.handleInteraction) {
      try {
        await interaction.reply({
          content: 'Cette action est indisponible.',
          flags: MessageFlags.Ephemeral,
        });
      } catch {
        // Interaction déjà expirée ou répondue.
      }
      return;
    }

    try {
      await module.handleInteraction(interaction, { client: this.client, parts: rest });
    } catch (error) {
      await this.client.errors.respond(interaction, error, `Interaction:${interaction.customId}`);
    }
  }
}
