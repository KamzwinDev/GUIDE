import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  ContainerBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { PANEL_EMOJIS } from '../config.js';
import { customId, panelFlags, backButton } from '../panel.js';

export async function buildInstallPanel(_iconsDir, data, { selectedChannelId = null, confirmDelete = false, ephemeral = true, note = '' } = {}) {
  const lines = [
    `## ${PANEL_EMOJIS.download} Installation — Hiérarchie`,
    '',
    `État : ${data.installed ? `installé dans <#${data.channelId}>` : 'non installé'}`,
    data.installed ? `Message suivi : \`${data.messageId}\`` : '',
    '',
    '1. Sélectionne un salon textuel où GUIDE peut voir le salon, envoyer des messages, intégrer des liens et joindre des fichiers.',
    '2. Confirme l’installation pour publier l’embed par défaut et activer les actualisations automatiques.',
    '',
    'Aucun doublon n’est créé si le module est déjà installé.',
    note ? `**${note}**` : '',
  ].filter(Boolean);

  const container = new ContainerBuilder()
    .setAccentColor(0x4ade80)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true))
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(customId('install', 'select'))
          .setPlaceholder('Choisir un salon')
          .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
    );

  if (data.installed && confirmDelete) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('install', 'uninstall', 'yes'))
          .setLabel('Confirmer la désinstallation')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId(customId('install', 'uninstall', 'no'))
          .setLabel('Annuler')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
  } else if (data.installed) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('install', 'uninstall'))
          .setLabel('Désinstaller')
          .setStyle(ButtonStyle.Danger),
      ),
    );
  }

  if (selectedChannelId) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('install', 'confirm', selectedChannelId))
          .setLabel('Confirmer l’installation')
          .setStyle(ButtonStyle.Success),
      ),
    );
  }

  container.addActionRowComponents(backButton('panel'));

  return {
    components: [container],
    files: [],
    flags: panelFlags(ephemeral),
  };
}
