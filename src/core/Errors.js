export class BotError extends Error {
  constructor(userMessage, cause) {
    super(userMessage, { cause });
    this.name = 'BotError';
    this.userMessage = userMessage;
  }
}

export const API_MESSAGES = {
  50013: "GUIDE n'a pas les permissions nécessaires dans ce salon.",
  50001: "GUIDE n'a pas accès à cette ressource.",
  10003: 'Le salon introuvable a été supprimé ou est inaccessible.',
  10008: 'Le message de hiérarchie est introuvable.',
  10011: "Le rôle ou l'emoji sélectionné n'existe plus.",
  50035: 'La demande dépasse les limites Discord (texte, taille ou format).',
  40001: 'Ce champ doit contenir un emoji personnalisé valide du serveur.',
};
