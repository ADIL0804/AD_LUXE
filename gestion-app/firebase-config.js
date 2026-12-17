/*
  Connexion Firebase de l'app AD LUXE Gestion.

  Tant que cette valeur est null, l'app garde les données dans le navigateur de chaque appareil.

  Pour activer la connexion par compte et la synchronisation téléphone / PC :
  1. Firebase → Paramètres du projet → Vos applications → AD LUXE Gestion → « Configuration ».
  2. Copier le bloc qui commence par  const firebaseConfig = {  …  };
  3. Remplacer « null » ci-dessous par l'objet entre accolades { … }  (sans « const firebaseConfig = »).

  Exemple de forme (valeurs à remplacer par celles de ton projet) :
  window.ADLUXE_FIREBASE = {
    apiKey: "…",
    authDomain: "…",
    projectId: "…",
    storageBucket: "…",
    messagingSenderId: "…",
    appId: "…"
  };
*/
window.ADLUXE_FIREBASE = null;
