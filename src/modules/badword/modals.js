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

export function buildModal(kind, parts = []) {
  const modal = new ModalBuilder();

  switch (kind) {
    case 'word':
    case 'regex':
      return modal
        .setCustomId(customId('modal', kind))
        .setTitle(kind === 'word' ? 'Ajouter un mot' : 'Ajouter une regex')
        .addComponents(
          new ActionRowBuilder().addComponents(
            input('value', kind === 'word' ? 'Mot ou expression' : 'Expression régulière', {
              placeholder: kind === 'word' ? 'Ex. mot interdit' : 'Ex. \\bmot\\b',
              maxLength: kind === 'word' ? 120 : 200,
            }),
          ),
          new ActionRowBuilder().addComponents(
            input('label', 'Libellé affiché (optionnel)', { maxLength: 60, required: false }),
          ),
        );

    case 'editword':
    case 'editregex':
      return modal
        .setCustomId(customId('modal', kind, parts[0]))
        .setTitle(kind === 'editword' ? 'Modifier le mot' : 'Modifier la regex')
        .addComponents(
          new ActionRowBuilder().addComponents(
            input('value', kind === 'editword' ? 'Mot ou expression' : 'Expression régulière', {
              maxLength: kind === 'editword' ? 120 : 200,
            }),
          ),
          new ActionRowBuilder().addComponents(
            input('label', 'Libellé affiché (optionnel)', { maxLength: 60, required: false }),
          ),
        );

    case 'timeout':
      return modal
        .setCustomId(customId('modal', 'timeout'))
        .setTitle('Durée du timeout')
        .addComponents(new ActionRowBuilder().addComponents(
          input('minutes', 'Durée en minutes (1 à 1440)', { placeholder: '10', maxLength: 4 }),
        ));

    default:
      return null;
  }
}
