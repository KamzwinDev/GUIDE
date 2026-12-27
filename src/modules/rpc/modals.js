import { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } from 'discord.js';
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

export function buildModal(kind) {
  const modal = new ModalBuilder();

  switch (kind) {
    case 'activitymain':
      return modal
        .setCustomId(customId('modal', 'activitymain'))
        .setTitle('Activité — texte')
        .addComponents(
          new ActionRowBuilder().addComponents(
            input('name', 'Nom de l’activité', { placeholder: 'GUIDE', maxLength: 128 }),
          ),
          new ActionRowBuilder().addComponents(
            input('details', 'Détails (ligne 1)', { placeholder: 'Gestion du serveur', maxLength: 128, required: false }),
          ),
          new ActionRowBuilder().addComponents(
            input('state', 'État (ligne 2)', { placeholder: '…', maxLength: 128, required: false }),
          ),
          new ActionRowBuilder().addComponents(
            input('emoji', 'Emoji (Unicode ou du serveur)', { placeholder: '<:nom:id> ou 🎮', maxLength: 60, required: false }),
          ),
        );

    case 'activityextra':
      return modal
        .setCustomId(customId('modal', 'activityextra'))
        .setTitle('Activité — options')
        .addComponents(
          new ActionRowBuilder().addComponents(
            input('url', 'URL de stream (type Diffuser)', { placeholder: 'https://twitch.tv/…', maxLength: 200, required: false }),
          ),
          new ActionRowBuilder().addComponents(
            input('button1label', 'Bouton 1 — libellé', { maxLength: 31, required: false }),
          ),
          new ActionRowBuilder().addComponents(
            input('button1url', 'Bouton 1 — URL', { placeholder: 'https://…', maxLength: 200, required: false }),
          ),
          new ActionRowBuilder().addComponents(
            input('button2label', 'Bouton 2 — libellé', { maxLength: 31, required: false }),
          ),
          new ActionRowBuilder().addComponents(
            input('button2url', 'Bouton 2 — URL', { placeholder: 'https://…', maxLength: 200, required: false }),
          ),
        );

    case 'avatar':
      return modal
        .setCustomId(customId('modal', 'avatar'))
        .setTitle('Avatar de GUIDE')
        .addComponents(new ActionRowBuilder().addComponents(
          input('url', 'URL de l’image', { placeholder: 'https://…', maxLength: 400 }),
        ));

    case 'banner':
      return modal
        .setCustomId(customId('modal', 'banner'))
        .setTitle('Bannière de GUIDE')
        .addComponents(new ActionRowBuilder().addComponents(
          input('url', 'URL de l’image', { placeholder: 'https://…', maxLength: 400 }),
        ));

    case 'username':
      return modal
        .setCustomId(customId('modal', 'username'))
        .setTitle('Pseudo de GUIDE')
        .addComponents(new ActionRowBuilder().addComponents(
          input('username', 'Nouveau pseudo', { maxLength: 32 }),
        ));

    case 'nickname':
      return modal
        .setCustomId(customId('modal', 'nickname'))
        .setTitle('Surnom sur ce serveur')
        .addComponents(new ActionRowBuilder().addComponents(
          input('nickname', 'Surnom (vide pour retirer)', { maxLength: 32, required: false }),
        ));

    case 'description':
      return modal
        .setCustomId(customId('modal', 'description'))
        .setTitle('Bio de GUIDE')
        .addComponents(new ActionRowBuilder().addComponents(
          input('description', 'Bio (vide pour retirer)', { maxLength: 190, required: false, style: TextInputStyle.Paragraph }),
        ));

    case 'accentColor':
      return modal
        .setCustomId(customId('modal', 'accentColor'))
        .setTitle('Couleur d’accent')
        .addComponents(new ActionRowBuilder().addComponents(
          input('accentColor', 'Couleur hex (vide pour retirer)', { placeholder: '#60A5FA', maxLength: 7, required: false }),
        ));

    default:
      return null;
  }
}
