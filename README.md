# GUIDE

Bot Discord modulaire en Node.js avec discord.js v14. Préfixe : `-`. `-help` (alias `-aide`, `-commandes`) affiche la liste des commandes chargées. `-nuke` (alias `-nukesalon`), réservée aux administrateurs, supprime le salon textuel actuel et le recrée à l’identique (nom, topic, permissions, catégorie, position et slowmode) ; le bot doit avoir la permission « Gérer les salons ». `-lock` / `-unlock` (alias `-verrouiller` / `-deverrouiller`) verrouillent et déverrouillent le salon actuel en retirant à @everyone l’envoi de messages et la création de fils.

## Démarrage

1. Copie `.env.example` vers `.env` et renseigne `DISCORD_TOKEN`.
2. `npm install`
3. `npm start`

Le bot charge automatiquement les modules présents dans `src/modules/`, leurs commandes, leurs événements et les composants interactifs. Pour ajouter un module, crée un dossier avec un `index.js` exportant `{ id, name, handleInteraction?, startup? }`, puis place ses commandes dans `commands/` et ses événements dans `events/`.

## Module Hiérarchie

Commande : `-hiérarchie` (ou `-hierarchie`), réservée aux administrateurs (`Gérer le serveur`, `Administrateur`, ou rôles listés dans `ADMIN_ROLE_IDS`).

Le panneau utilise quatre emojis personnalisés (`guide_crown`, `guide_book`, `guide_download`, `guide_settings`) créés sur le serveur à partir des icônes Lucide rasterisées de `assets/icons/`, affichés dans les titres et sur les boutons. Le message de hiérarchie est un container Components V2 : titres de catégories distincts, séparateurs horizontaux fins, mentions des rôles et des membres réels.

- **Aide** : explication du principe, des catégories, des priorités et des actualisations.
- **Installation** : choix du salon, publication de l'embed par défaut, enregistrement du salon et du message, activation des actualisations. Aucun doublon si le module est déjà installé.
- **Configuration** : catégories (ajout, suppression, renommage, priorité, emoji), rôles associés, emojis des rôles et apparence de l'embed.

Un membre n'apparaît qu'une seule fois, sous son rôle de priorité la plus élevée. Les actualisations (arrivées, départs, rôles, pseudo, configuration, démarrage) modifient le message existant et sont sérialisées par guilde via `UpdateQueue`.

Les données sont enregistrées dans `data/modules/hierarchie.json`.

## Module RPC

Commande : `-rpc` (alias `-presence`), réservée aux administrateurs.

Le panneau permet de modifier la présence (statut, type et texte d’activité, détails, état, emoji, URL de stream, minuteur, boutons) et le profil du bot (avatar, bannière, pseudo, surnom sur le serveur, bio, couleur d’accent). Raccourcis : `-rpc status <statut>`, `-rpc activity <texte>`, `-rpc avatar <URL ou image jointe>`, `-rpc banner <URL ou image jointe>`, `-rpc reset`.

La présence est enregistrée dans `data/modules/rpc.json` et restaurée au démarrage. Certains champs (bio, couleur, boutons d’activité) peuvent nécessiter un bot vérifié selon Discord ; le pseudo est limité à deux changements par heure.

## Module Badword

Commande : `-badword` (alias `-badwords`, `-filtre`), réservée aux administrateurs.

Le panneau gère l’activation, le salon des journaux, la liste des mots et expressions régulières (ajout, modification, suppression, activation individuelle), les exceptions (rôles, salons, membres, administrateurs), l’anti-contournement et les sanctions indépendantes (suppression, avertissement, timeout, journalisation). Les infractions sont journalisées sans le contenu complet du message ; un délai protège contre les sanctions répétées.

Les données sont enregistrées dans `data/modules/badword.json`. Désactiver le module conserve sa configuration.

## Module Logs

Commande : `-logs` (alias `-journal`, `-journaux`), réservée aux administrateurs.

Le panneau gère le salon de logs et active indépendamment quatre catégories : messages (modifications et suppressions, contenu tronqué et mentions masquées), ban/kick/timeout (avec modérateur et motif via l’historique d’audit quand il est accessible), départs de membres (date d’arrivée et rôles) et rôles (attribution ou retrait chez les membres, création, suppression et modification des rôles). Les bots, webhooks, salons ignorés et éventuellement les administrateurs peuvent être exclus.

Les données sont enregistrées dans `data/modules/logs.json`. Désactiver le module conserve sa configuration.

## Module Blacklist

Commandes : `-bl @membre raison` (raison optionnelle) ajoute la personne à la blacklist et la bannit ; `-bl` seul affiche la liste paginée ; `-bl remove @membre` retire la personne de la blacklist et la dé-bannit. Alias : `-blacklist`, réservée aux administrateurs.

Si une personne blacklistée est dé-bannie, GUIDE la re-bannit immédiatement. Le même contrôle s’applique à son arrivée sur le serveur et au démarrage du bot. Les entrées sont enregistrées dans `data/modules/blacklist.json`, avec la raison, l’auteur et la date.

## Module Giveaways

Commande : `-gw` (alias `-giveaway`, `-tirage`), réservée aux administrateurs pour la création.

Le panneau permet de lancer un giveaway (1 gagnant) publié sous forme d’embed doré dans le salon choisi, avec des conditions vérifiées au tirage pour chaque personne tirée au sort : statut de profil requis (le texte du statut affiché sur le profil, par ex. `/ete`), tag du serveur requis, condition vocale (aucune, du début à la fin, ou seulement à la fin) et nombre minimum de messages dans le chat pendant le giveaway. Si les conditions ne sont pas remplies, l’hôte peut relancer le tirage (Reroll, la personne est écartée) ou recréer le salon (Nuke, avec un message « Prochain giveaway bientôt ! »). Si elles le sont, le bot annonce « t’as gagné ! » et le gagnant est invité à contacter l’hôte en MP.

Le bouton de participation utilise un emoji personnalisé du serveur configuré dans `src/modules/gw/config.js` (`PARTICIPATE_EMOJI`).

Les giveaways sont enregistrés dans `data/modules/gw.json` et repris au démarrage. Le suivi vocal et chat est en mémoire pendant la durée du giveaway.

## Permissions du bot

Dans le salon d'installation : Voir le salon, Envoyer des messages, Intégrer des liens, Joindre des fichiers.

Pour Badword : Voir le salon, Envoyer des messages et Intégrer des liens dans le salon de logs ; Gérer les messages et Modérer les membres si les sanctions correspondantes sont activées.

Pour Logs : Voir le salon, Envoyer des messages et Intégrer des liens dans le salon de logs ; « Voir l’historique d’audit » pour identifier modérateur et motif.

Pour Blacklist : « Bannir des membres » (et « Débannir » pour retirer une entrée).

Intents activés : `Guilds`, `GuildMembers`, `GuildModeration`, `GuildMessages`, `GuildPresences`, `MessageContent`. L’intent `GuildPresences` (statuts de profil des membres, utilisé par les giveaways) doit être activé dans le Developer Portal (Bot → Presence Intent), sinon le bot ne peut pas se connecter.

## Icônes

Les PNG sont générés depuis les SVG Lucide de `assets/icons/` via `npm run icons` (dépendance de développement `@resvg/resvg-js`).
