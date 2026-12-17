# AD_LUXE Gestion

Application web pour suivre les commandes, le stock (tailles et couleurs), les ventes, les achats, les dépenses, les clients et la caisse de la boutique. Catégories prévues uniquement pour les vêtements femme (ensembles, robes, jupes, jeans, joggings, tenues de sport, vestes…).

Adresse : https://ad-luxe.ma/gestion-app/ (non indexée par Google : `noindex` + `robots.txt`).

## Fichiers

- `index.html` : toute l'application (interface, style et logique).
- `manifest.webmanifest`, icônes PNG/SVG, `logo.svg` : installation sur l'écran d'accueil du téléphone.
- `sw.js` : fonctionne hors connexion. Change la valeur `CACHE` à chaque mise à jour pour que les appareils prennent la nouvelle version.
- Le catalogue des articles est lu depuis `/assets/products/nouvelle-collection/catalog.json` (le même que le site).
- `articles.html`, `articles.js`, `articles.css` : **Articles du site** (menu « Site internet »). Ajouter / modifier un article avec ses photos par couleur, ses tailles et son stock, puis **Publier sur le site**.

## Importer un bon fournisseur

Stock → **Importer un bon** : colle le texte (ou choisis un fichier CSV/JSON) avec une ligne par article, couleur et taille :

```
nom;categorie;couleur;taille;quantite;prix_achat;prix_vente;fournisseur;reference
Ensemble Scarf;Ensembles;Noir;M;3;120;260;Atelier Casa;
```

- L'aperçu montre les nouvelles variantes et celles qui existent déjà (même nom, couleur et taille : la quantité s'ajoute et le coût moyen est recalculé).
- Par défaut l'import est aussi enregistré comme réception fournisseur (achats, reste à payer si « Crédit fournisseur »).
- Les colonnes peuvent être séparées par `;`, `,` ou une tabulation ; sans ligne d'en-tête, l'ordre ci-dessus est utilisé. Les lignes sans nom ou sans quantité sont ignorées.
- Ensuite on modifie les noms et on ajoute les photos depuis Stock.

## Articles du site

- Chaque article : nom, prix, catégorie, description, tailles, et pour chaque couleur ses photos (la première est la photo principale) et son stock par taille.
- Stock à 0 = taille épuisée : elle s'affiche avec ❌ sur la fiche produit et ne peut pas être choisie. Toutes les tailles à 0 = couleur épuisée (❌).
- Le bouton **Stock** de la liste permet de changer les quantités rapidement.
- Tout ce qui n'est pas encore publié (articles, photos, fiche en cours) est gardé sur l'appareil : on peut quitter l'app et revenir, le brouillon revient tout seul. **Annuler les changements** l'efface et recharge le catalogue du site.
- **Publier** envoie en une fois les nouvelles photos (réduites à 1200 px) et le catalogue sur GitHub (dépôt `ADIL0804/AD_LUXE`, branche `main`). Le site se met à jour tout seul quelques minutes après.
- Pour publier, il faut une clé GitHub *fine-grained* créée sur github.com (Settings → Developer settings → Fine-grained tokens), limitée au dépôt `ADIL0804/AD_LUXE`, permission **Contents : Read and write**. Elle se colle dans ⚙︎ et reste sur l'appareil. Sans clé, la page est en lecture seule.
- Le stock de cette page (site) n'est pas relié au stock de l'app de gestion : ce sont deux listes séparées pour l'instant.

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
