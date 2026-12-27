import { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { customId } from './panel.js';

function input(id, label, { placeholder = '', maxLength = 100, required = true, style = TextInputStyle.Short } = {}) {
  return new TextInputBuilder()
    .setCustomId(id)
    .setLabel(label)
    .setStyle(style)
    .setPlaceholder(placeholder)
    .setMaxLength(maxLength)
    .setRequired(required);
}

export function buildModal(kind, parts) {
  const modal = new ModalBuilder();

  switch (kind) {
    case 'newcat':
      return modal
        .setCustomId(customId('modal', 'newcat'))
        .setTitle('Nouvelle catégorie')
        .addComponents(new ActionRowBuilder().addComponents(
          input('name', 'Nom de la catégorie', { placeholder: 'Ex. Direction', maxLength: 32 }),
        ));

    case 'rename':
      return modal
        .setCustomId(customId('modal', 'rename', parts[1]))
        .setTitle('Renommer la catégorie')
        .addComponents(new ActionRowBuilder().addComponents(
          input('name', 'Nouveau nom', { maxLength: 32 }),
        ));

    case 'priority':
      return modal
        .setCustomId(customId('modal', 'priority', parts[1]))
        .setTitle('Priorité de la catégorie')
        .addComponents(new ActionRowBuilder().addComponents(
          input('priority', 'Priorité (0 à 99)', { placeholder: 'Plus le nombre est haut, plus la catégorie prime', maxLength: 2 }),
        ));

    case 'catemoji':
      return modal
        .setCustomId(customId('modal', 'catemoji', parts[1]))
        .setTitle('Emoji de la catégorie')
        .addComponents(new ActionRowBuilder().addComponents(
          input('emoji', 'Emoji personnalisé du serveur', { placeholder: '<:nom:id>', maxLength: 60 }),
        ));

    case 'roleemoji':
      return modal
        .setCustomId(customId('modal', 'roleemoji', parts[1], parts[2]))
        .setTitle('Emoji du rôle')
        .addComponents(new ActionRowBuilder().addComponents(
          input('emoji', 'Emoji personnalisé du serveur', { placeholder: '<a:nom:id>', maxLength: 60 }),
        ));

    case 'title':
      return modal
        .setCustomId(customId('modal', 'title'))
        .setTitle('Titre de l’embed')
        .addComponents(new ActionRowBuilder().addComponents(
          input('title', 'Titre (vide pour retirer)', { placeholder: 'Hiérarchie', maxLength: 80, required: false }),
        ));

    case 'footer':
      return modal
        .setCustomId(customId('modal', 'footer'))
        .setTitle('Pied de page de l’embed')
        .addComponents(new ActionRowBuilder().addComponents(
          input('footer', 'Texte (vide pour retirer)', { maxLength: 120, required: false }),
        ));

    default:
      return null;
  }
}
