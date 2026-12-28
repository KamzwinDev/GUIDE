import { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } from 'discord.js';
import { customId } from './panel.js';

function input(id, label, { placeholder = '', maxLength = 100, required = true } = {}) {
  return new TextInputBuilder()
    .setCustomId(id)
    .setLabel(label)
    .setStyle(TextInputStyle.Short)
    .setPlaceholder(placeholder)
    .setMaxLength(maxLength)
    .setRequired(required);
}

export function buildModal(kind) {
  const modal = new ModalBuilder();

  switch (kind) {
    case 'create':
      return modal
        .setCustomId(customId('modal', 'create'))
        .setTitle('Nouveau giveaway')
        .addComponents(
          new ActionRowBuilder().addComponents(
            input('prize', 'Récompense', { placeholder: 'Ex. 1 mois de Nitro', maxLength: 100 }),
          ),
          new ActionRowBuilder().addComponents(
            input('duration', 'Durée en minutes (1 à 10080)', { placeholder: '60', maxLength: 5 }),
          ),
          new ActionRowBuilder().addComponents(
            input('minMessages', 'Messages minimum dans le chat (0 = aucune)', {
              placeholder: '0',
              maxLength: 3,
              required: false,
            }),
          ),
        );

    case 'days':
      return modal
        .setCustomId(customId('modal', 'days'))
        .setTitle('Ancienneté / âge du compte')
        .addComponents(
          new ActionRowBuilder().addComponents(
            input('minServerDays', 'Sur le serveur depuis (jours, 0 = aucune)', {
              placeholder: '0',
              maxLength: 4,
              required: false,
            }),
          ),
          new ActionRowBuilder().addComponents(
            input('minAccountDays', 'Compte Discord âgé de (jours, 0 = aucune)', {
              placeholder: '0',
              maxLength: 4,
              required: false,
            }),
          ),
        );

    default:
      return null;
  }
}
