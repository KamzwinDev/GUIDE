import { ContainerBuilder, MessageFlags, SeparatorBuilder, SeparatorSpacingSize, TextDisplayBuilder } from 'discord.js';

const BOOK_EMOJI = '<:guide_book:1586801458299535504>';

export default {
  name: 'help',
  aliases: ['aide', 'commandes'],
  description: 'Affiche la liste des commandes disponibles.',
  async execute({ client, message }) {
    const { prefix } = client.settings;
    const commands = [...new Set(client.commands.commands.values())].sort((a, b) =>
      a.name.localeCompare(b.name, 'fr'),
    );

    const lines = commands.map((command) => {
      const aliases = command.aliases?.length ? ` (alias : ${command.aliases.map((a) => `\`-${a}\``).join(', ')})` : '';
      const permission = command.permissions === 'admin' ? ' · admin' : command.permissions === 'owner' ? ' · propriétaire' : '';
      return `- \`-${command.name}\`${aliases} — ${command.description ?? ''}${permission}`;
    });

    const content = [
      `## ${BOOK_EMOJI} Aide — GUIDE`,
      `Préfixe : \`${prefix}\``,
      '',
      '### Commandes',
      ...(lines.length ? lines : ['Aucune commande chargée.']),
      '',
      'Les commandes « admin » demandent Gérer le serveur, Administrateur ou un rôle listé dans `ADMIN_ROLE_IDS`.',
    ].join('\n');

    const container = new ContainerBuilder()
      .setAccentColor(0x60a5fa)
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
      .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));

    await message.reply({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { repliedUser: false },
    });
  },
};
