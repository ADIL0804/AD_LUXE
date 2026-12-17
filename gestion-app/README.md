# AD_LUXE Gestion

Application web pour suivre les commandes, le stock (tailles et couleurs), les ventes, les achats, les dépenses, les clients et la caisse de la boutique. Catégories prévues uniquement pour les vêtements femme (ensembles, robes, jupes, jeans, joggings, tenues de sport, vestes…).

Adresse : https://ad-luxe.ma/gestion-app/ (non indexée par Google : `noindex` + `robots.txt`).

## Fichiers

- `index.html` : toute l'application (interface, style et logique).
- `manifest.webmanifest`, icônes PNG/SVG, `logo.svg` : installation sur l'écran d'accueil du téléphone.
- `sw.js` : fonctionne hors connexion. Change la valeur `CACHE` à chaque mise à jour pour que les appareils prennent la nouvelle version.
- `firebase-config.js`, `firestore.rules`, `vendor/` : connexion en ligne (voir plus bas).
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

Sans configuration Firebase, l'app hébergée enregistre les données **dans le navigateur de l'appareil** (clé `adluxe-gestion-v1`, la même que l'ancienne version).

Avec Firebase (voir plus bas), chaque personne se connecte avec **son e-mail et son mot de passe**, et les données sont **synchronisées en direct** entre téléphone et PC. Le code personnel sert ensuite à déverrouiller l'app après une pause.

Ouverte dans Claude, l'app utilise toujours la base de données et les comptes de Claude.

## Connexion et synchronisation (Firebase)

Fichiers :
- `firebase-config.js` : `window.ADLUXE_FIREBASE = null` tant que Firebase n'est pas branché. On y colle la configuration Web du projet Firebase (ce n'est pas un mot de passe : elle est faite pour être dans le site, la sécurité vient des règles).
- `firestore.rules` : règles de sécurité à copier dans Firebase → Firestore → Règles.
- `vendor/firebase-13.5.1/` : le SDK Firebase, chargé seulement quand la configuration est remplie.

Mise en route :
1. Créer le projet Firebase, activer **Authentication → E-mail/Mot de passe**, créer la base **Firestore** (mode production) et enregistrer une **application Web**.
2. Firestore → **Règles** : remplacer le texte par celui de `firestore.rules`, puis **Publier**.
3. Sur GitHub, modifier `gestion-app/firebase-config.js` : remplacer `null` par l'objet `{ apiKey: …, … }` donné par Firebase, puis valider (« Commit changes »).
4. Ouvrir https://ad-luxe.ma/gestion-app/ et **créer tout de suite le compte du propriétaire** : le premier compte devient l'administrateur, et cela ne change plus.
5. Les autres personnes créent leur compte depuis l'app, puis l'administrateur les accepte dans **Équipe & sécurité** (rôle admin, gérant ou vendeur).

Le premier appareil qui se connecte envoie ses données déjà saisies dans la base en ligne, si la base est encore vide.

Plan gratuit Spark : sans carte bancaire, 1 Gio de données Firestore, 50 000 lectures et 20 000 écritures par jour (tarifs Firebase relevés le 17 décembre 2026).

## Installer l'app

- **iPhone / iPad** : ouvrir https://ad-luxe.ma/gestion-app/ dans **Safari** → **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
- **PC (Chrome ou Edge)** : icône **Installer** à droite de la barre d'adresse (ou bouton Installer dans Réglages).
- **Android (Chrome)** : menu ⋮ → **Installer l'application**.

L'app s'ouvre alors en plein écran avec le nom et le logo AD LUXE. Les étapes sont aussi dans **Réglages & sauvegarde → Installer l'application**, et un rappel s'affiche sur l'accueil tant que l'app n'est pas installée.

## Version

Le numéro de version (`APP_VERSION` dans `index.html`) s'affiche en bas des Réglages. À chaque mise à jour : changer `APP_VERSION` et `CACHE` dans `sw.js`.
