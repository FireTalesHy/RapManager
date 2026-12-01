# 🎤 Rap Manager

Jeu de gestion mobile (format vertical) : tu diriges un label de rap français.
Signe des rappeurs, envoie-les au studio, fais-les se reposer, gère leur promo, sors des singles, EP et albums… et emmène ton artiste jusqu'au **N°1 du classement live**.

## Jouer
- **Web (GitHub Pages)** : Settings → Pages → *Deploy from a branch* → branche `main` (ou celle de ton choix), dossier **`/docs`**.
- **Android (APK)** : chaque push lance le workflow *Build APK Android* ; l'APK est publié dans la release **`apk-latest`** (onglet *Releases*) et en artefact du workflow.

## Contenu
- ~170 rappeurs FR / francophones (légendes, années 2000, années 2010, nouvelle école) + jeunes talents fictifs générés chaque saison.
- Stats par artiste : popularité, plume, sens du hit, **rythme moyen de projets/an**, envie de bosser, ego, potentiel.
- Activités hebdo : Studio, Repos, Scène, Promo, Libre — avec **scènes pixel art animées** (studio avec REC, lit avec ZZZ, concert, promo…).
- **Limites par artiste** : énergie minimale avant repos, projets max/an, stock de sons visé, pilote automatique.
- Contrats négociés (avance, royalties, durée), renouvellements, artistes qui veulent partir.
- Sorties Single / EP / Album avec promo, featuring, certifications (Or, Platine, Diamant).
- Classement live de tous les artistes, tops projets/singles de la semaine, palmarès annuel.
- Tutoriel guidé, objectifs avec récompenses, déblocage progressif des stars via la réputation.
- Sons d'interface (SoundWeaver, MIT), sauvegarde automatique.

## Ajouter un rappeur
Ajoute une ligne dans `docs/js/data.js` (le format est expliqué en haut du fichier).

## Dev local
```bash
npx http-server docs
```
Pour l'APK en local (Android SDK + JDK 21 requis) : `npm ci && npx cap sync android && cd android && ./gradlew assembleDebug`.

> Jeu de fan non officiel. Les stats des artistes sont des estimations de jeu.
