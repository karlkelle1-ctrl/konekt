# KoneKt

Plateforme de mise en relation entre clients et prestataires de services au Cameroun.

**Application en ligne : [karlkelle1-ctrl.github.io/konekt](https://karlkelle1-ctrl.github.io/konekt/)**

| Lien | |
|---|---|
| Application (PWA) | https://karlkelle1-ctrl.github.io/konekt/ |
| Politique de confidentialité | https://karlkelle1-ctrl.github.io/konekt/privacy.html |
| Conditions d'utilisation | https://karlkelle1-ctrl.github.io/konekt/terms.html |
| Suppression de compte | https://karlkelle1-ctrl.github.io/konekt/delete-account.html |
| Page de présentation | https://karlkelle1-ctrl.github.io/konekt/landing.html |
| Application Android | en cours de publication sur le Google Play Store |

## Fonctionnalités

Comptes client et prestataire (Firebase Auth), profils professionnels avec vérification
d'identité, recherche de prestataires par proximité géographique, messagerie, commandes
et devis, avis et notes, signalement de prestataires, tableau de bord d'administration.
Interface bilingue français / anglais.

## Stack

- **Front** : application web statique — HTML, CSS et JavaScript sans framework ni étape de build
- **Backend** : Firebase (Authentication, Firestore) via le SDK web `compat` 10.12
- **PWA** : `manifest.json` + service worker (cache applicatif, installation sur l'écran d'accueil)
- **Mobile** : [Capacitor 8](https://capacitorjs.com/) empaquette `www/` dans une application Android et iOS
- **Hébergement web** : GitHub Pages, déployé automatiquement à chaque push sur `main`

## Structure

| Chemin | Contenu |
|---|---|
| `www/` | Source de l'application — **également la racine du site GitHub Pages** |
| `www/index.html` | Coque HTML et styles |
| `www/app.js` | Toute la logique applicative |
| `www/privacy.html`, `www/terms.html` | Documents légaux, requis par le Play Store |
| `www/delete-account.html` | Page publique de suppression de compte — son URL doit être déclarée dans la Play Console |
| `www/firebase-messaging-sw.js` | Service worker des notifications push (FCM) |
| `www/landing.html` | Page de présentation publique, hors application |
| `android/` | Projet Android généré par Capacitor |
| `ios/` | Projet iOS généré par Capacitor |
| `www/firestore.rules` | Règles de sécurité Firestore |
| `functions/` | Cloud Functions Firebase (envoi des notifications push) |
| `.github/workflows/deploy-pages.yml` | Déploiement de `www/` sur GitHub Pages |

`android/app/src/main/assets/public/` est une **copie générée** de `www/` : ne jamais l'éditer,
elle est écrasée à chaque `npx cap sync`.

## Développement web

Aucune compilation : il suffit de servir `www/` par HTTP (l'ouverture directe des fichiers en
`file://` casse le service worker et Firebase Auth).

```bash
npx serve www
```

`localhost` est autorisé par défaut dans les domaines Firebase Auth.

## Application Android

### Prérequis

JDK 17 ou supérieur (testé avec 21), SDK Android (plateforme 36 et build-tools 36),
et les dépendances npm (`npm install`).

### Signature

La configuration de signature est lue dans `android/keystore.properties`, **non versionné**.
Voir `android/keystore.properties.example` pour le modèle et la commande de génération de la clé.
En intégration continue, les variables d'environnement `KONEKT_STORE_FILE`,
`KONEKT_STORE_PASSWORD`, `KONEKT_KEY_ALIAS` et `KONEKT_KEY_PASSWORD` prennent le relais.

Sans clé configurée, le build réussit mais produit un artefact **non signé**, que le Play Store
refuse. Un avertissement explicite est alors affiché.

> La clé d'upload (`android/konekt-upload.jks`) et son mot de passe ne sont dans aucun dépôt.
> Les perdre empêche définitivement de publier une mise à jour : conserver une sauvegarde
> chiffrée hors du poste de développement.

### Compilation

```bash
npx cap sync android
```

```bash
cd android && ./gradlew bundleRelease
```

Sous PowerShell, la commande Gradle s'écrit `.\gradlew.bat bundleRelease`.

Le bundle signé est produit dans `android/app/build/outputs/bundle/release/app-release.aab`.
Pour un APK installable directement sur un appareil, utiliser `./gradlew assembleRelease`.

**`npx cap sync android` avant chaque build** : sans lui, le paquet embarque la copie précédente
de `www/` et livre une version périmée de l'application.

### Publication

Le numéro de version vit dans `android/app/build.gradle` (`versionCode` et `versionName`).
Le Play Store exige un `versionCode` strictement croissant : l'incrémenter à chaque envoi,
même pour un simple correctif.

## Firebase

Les règles Firestore se déploient depuis `www/`, où se trouve le `firebase.json` qui les
déclare ; les Cloud Functions depuis la racine, où vit le `firebase.json` qui pointe sur
`functions/`.

```bash
cd www && firebase deploy --only firestore:rules
```

```bash
firebase deploy --only functions
```

## Contact

konekt.cm@gmail.com
