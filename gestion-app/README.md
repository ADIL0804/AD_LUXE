# AD_LUXE Gestion

Application web pour suivre les commandes, le stock (tailles et couleurs), les ventes, les achats, les dépenses, les clients et la caisse de la boutique. Catégories prévues uniquement pour les vêtements femme (ensembles, robes, jupes, jeans, joggings, tenues de sport, vestes…).

Adresse : https://ad-luxe.ma/gestion-app/ (non indexée par Google : `noindex` + `robots.txt`).

## Fichiers

- `index.html` : toute l'application (interface, style et logique).
- `manifest.webmanifest`, icônes PNG/SVG, `logo.svg` : installation sur l'écran d'accueil du téléphone.
- `sw.js` : fonctionne hors connexion. Change la valeur `CACHE` à chaque mise à jour pour que les appareils prennent la nouvelle version.
- Le catalogue des articles est lu depuis `/assets/products/nouvelle-collection/catalog.json` (le même que le site).

## Données

Hébergée sur le site (hors de Claude), l'app enregistre les données **dans le navigateur de l'appareil** (stockage local, même clé `adluxe-gestion-v1` que l'ancienne version : les données déjà saisies sur un appareil sont reprises).

- Rien n'est envoyé à GitHub ni à un serveur.
- Pas de synchronisation automatique entre téléphone et PC dans cette version hébergée : utilise **Réglages & sauvegarde** pour télécharger une sauvegarde JSON et la restaurer sur l'autre appareil.
- La connexion par code personnel, l'équipe (rôles admin / gérant / vendeur) et la synchronisation en direct ne fonctionnent que lorsque l'app est ouverte dans Claude, car elles utilisent la base de données et les comptes de Claude.

Pour avoir la connexion par utilisateur et la synchronisation sur tous les appareils en dehors de Claude, il faut brancher l'app sur un service de base de données avec comptes (par exemple Firebase ou Supabase, à ton nom) : c'est une étape à part.

## Installer l'app

- **iPhone / iPad** : ouvrir https://ad-luxe.ma/gestion-app/ dans **Safari** → **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
- **PC (Chrome ou Edge)** : icône **Installer** à droite de la barre d'adresse (ou bouton Installer dans Réglages).
- **Android (Chrome)** : menu ⋮ → **Installer l'application**.

L'app s'ouvre alors en plein écran avec le nom et le logo AD LUXE. Les étapes sont aussi dans **Réglages & sauvegarde → Installer l'application**, et un rappel s'affiche sur l'accueil tant que l'app n'est pas installée.

## Version

Le numéro de version (`APP_VERSION` dans `index.html`) s'affiche en bas des Réglages. À chaque mise à jour : changer `APP_VERSION` et `CACHE` dans `sw.js`.
