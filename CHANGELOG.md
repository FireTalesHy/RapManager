# Changelog — Rap Manager

## v1.13 — Affichage PC et horizontal
- **Nouvelle mise en page pour les écrans larges** (PC, tablette, téléphone tourné) :
  - les onglets passent dans une barre latérale à gauche, avec le bouton « Semaine suivante » en bas ;
  - trésorerie, réputation et résultat de la semaine restent en haut à droite ;
  - l'accueil s'affiche sur deux colonnes ;
  - artistes, Mercato et sorties s'affichent en grille ;
  - les fenêtres s'ouvrent au centre de l'écran au lieu de monter du bas ;
  - le menu principal met la scène pixel art d'un côté et les boutons de l'autre.
- **Téléphone à l'horizontale** : version compacte adaptée aux écrans peu hauts (scènes et fenêtres redimensionnées).
- **L'APK suit la rotation du téléphone** (il était bloqué en vertical).
- **Raccourcis clavier sur PC** : Espace pour passer à la semaine suivante, Échap pour fermer une fenêtre.
- L'affichage vertical sur téléphone ne change pas.

## v1.12 — Mode normal plus accessible
Le mode normal était trop dur : il fallait des années pour sortir un artiste de l'anonymat.
- **Normal** : 250 k€ au départ (au lieu de 150 k€), revenus +20 %, dépenses −10 %.
- **Progression plus rapide en normal** : popularité gagnée après une sortie +35 %, réputation +35 %, public des concerts +12 %.
- **Indé friendly** encore plus détendu : 500 k€, revenus +40 %, dépenses −25 %, progression +60 %.
- **Hardcore et Légende de la rue** gardent leur difficulté (l'ancien équilibrage pour Hardcore, un peu plus dur pour Légende).
- Testé sur des parties simulées : en normal, top 10 vers la 3ᵉ année et N°1 vers la 4ᵉ (contre 5 à 6 ans avant). Les parties en cours profitent du nouvel équilibrage.

## v1.11 — Organisateur de concerts
- **Organisateur** (nouvelle amélioration dans « Empire du label », 120 k€ + 4 k€/sem, réputation 15) : il réserve les concerts de tes artistes automatiquement.
  - Tu choisis **pour quels artistes** il travaille (interrupteur par artiste).
  - Tu choisis **le rythme** : un concert toutes les 8 semaines, 3 mois, 4 mois ou 6 mois.
  - Tu fixes **la salle maximum** : de la petite salle au Stade de France.
  - Il prend la salle la plus rentable qu'il peut remplir à au moins 80 %, et s'adapte si le public se lasse.
  - Il ne programme pas un artiste épuisé ou en fin de contrat. Pour chaque artiste, il indique ce qu'il compte faire.
  - Les concerts sans surprise sont résumés dans une notification et dans l'actu. Les salles complètes en grande salle et les salles à moitié vides gardent leur écran.
  - Réglages aussi accessibles depuis l'onglet « Live & biz » de chaque artiste.
- **Le studio débloque plus d'améliorations** : Home studio, 1 amélioration par semaine et par artiste ; Studio Pro, 2 ; Studio Légende, 3. Un compteur montre celles qui restent cette semaine.
- Correctif : une salle ou un festival construit la toute première semaine n'était pas pris en compte.

## v1.10 — Scènes des grands moments
- **11 nouvelles scènes pixel art animées** pour les moments forts :
  - disque d'or, de platine et de diamant : l'artiste brandit sa plaque sous des rayons de lumière ;
  - N°1 : sur le podium, couronne au-dessus de la tête, sous les confettis ;
  - Victoires du rap : trophée levé devant le rideau rouge ;
  - festival : grande scène au coucher du soleil, feux d'artifice et foule ;
  - salle complète : tribunes remplies d'écrans de téléphones et flammes pyrotechniques ;
  - salle à moitié vide : rangées de sièges vides, un seul spectateur… et un grillon ;
  - soir de sortie : l'affiche géante du projet, l'horloge à 00:00 et les notifications qui tombent ;
  - bilan de fin d'année : feux d'artifice sur la ville.
- **Nouvelle mise en scène** des grands moments (certifications, N°1, Victoires, festival, concerts, bilan de sortie, bilan annuel, score d'héritage, signature, fin de contrat, crise) : grande scène avec halo de couleur, reflet animé, badge et titre en dégradé.
- **Écran de signature** quand un artiste rejoint ton label.
- **Médailles** brillantes pour les succès et les succès rêves.
- **Accueil** : nouvelle bande « En ce moment » avec la scène animée de chaque artiste.

## v1.9 — Interface plus claire
- **Accueil repensé** : une liste « À faire cette semaine » qui montre ce qui demande ton attention (artiste épuisé ou démoralisé, sons prêts pour un EP ou un album, single à sortir pour relancer la hype, demandes d'artistes, contrats qui se terminent, sortie programmée, studio à améliorer). Touche une ligne pour y aller directement.
- **Trésorerie en un coup d'œil** : le résultat de la semaine est affiché à côté du solde, et les indicateurs tiennent sur une grille compacte (rang, sorties en charts, certifs, sons en stock, Victoires, héritage).
- **Cartes artistes** : raccourcis Fiche, Single et Projet directement sur la carte. L'activité choisie est bien mise en évidence.
- **Lisibilité** : textes secondaires plus contrastés, titres de sections plus visibles, onglet actif mieux marqué, artistes verrouillés du Mercato plus lisibles avec un badge de réputation.
- Le bouton « Semaine suivante » ne masque plus le contenu derrière lui.

## v1.8 — Empire, Victoires et calendrier
- **Fiche artiste en onglets** : Profil, Carrière (contrat, limites, discographie), Live & biz (concerts, merch, médias) et Relation (fidélité, cadeaux, demandes).
- **Calendrier de sorties** : les labels rivaux annoncent leurs gros albums quelques semaines à l'avance. Sortir la même semaine qu'une grosse sortie, c'est le **face-à-face** (−20 % pour toi, −15 % pour eux).
- **Sorties programmées** : annonce ton EP ou ton album jusqu'à 8 semaines à l'avance. La hype monte chaque semaine d'ici la sortie.
- **Empire du label** : ta propre salle de concert (3 000 places, sans location), ton festival chaque été, et des beatmakers maison qui améliorent tous les sons.
- **Merch** : commande du stock pour chaque artiste, vendu chaque semaine selon sa popularité et sa hype. Attention au stock invendu.
- **Victoires du rap** : cérémonie chaque fin d'année (artiste, album, single, révélation), avec nominations, trophées et prestige.
- **Score d'héritage** : bilan noté au bout de 10 ans, avec record personnel. La partie continue ensuite en mode libre.
- **Scouting** : le potentiel et les stats des jeunes talents sont cachés tant que tu ne paies pas un recruteur ou une observation complète.
- **Contrats plus riches** : albums dus (le contrat se prolonge s'ils ne sont pas livrés), contrat 360 (le label touche aussi sur les concerts et le merch), clause de départ qui protège face aux labels rivaux.
- **Tutoriel mis à jour** avec les nouvelles mécaniques.
- Nouveaux succès : Première Victoire, Collectionneur.

## v1.7.1 — Grand rééquilibrage
Testé sur des parties simulées de 8 ans dans chaque difficulté. Avant, on était N°1 avec 45 M€ dès la 2ᵉ année ; maintenant, il faut 5 à 8 ans selon la difficulté.
- **Popularité** : le gain après une sortie compare les ventes à ce qui était attendu (hype, promo, clip compris). Fini les +10 de popularité par single. Rester au sommet est plus dur.
- **Réputation** : monte plus lentement (signatures, certifications, concerts). Les stars ne se débloquent plus dès la première année.
- **Concerts** : demande plus réaliste, lassitude du public si l'artiste joue trop souvent, 4 semaines de repos entre deux concerts, recette du label réduite.
- **Médias** : effets réduits, et le même média n'est réutilisable que toutes les 8 semaines.
- **Économie** : ventes de base plus réalistes, bonus moins cumulables, promo dont le coût dépend de la popularité de l'artiste, nouvelle dépense « Équipe & management » qui grossit avec tes stars.
- **Direction artistique** : le thème et l'intro ne sont plus choisis d'office ; la cohérence et la note de la presse sont plus exigeantes.
- **Renouvellement sans avance** : prolonge un contrat contre +8 % de royalties, accepté selon la fidélité et le moral.
- **Début de partie** plus viable (frais fixes réduits, petits concerts un peu plus rentables) ; modes Hardcore et Légende de la rue ajustés.

## v1.7 — Labels rivaux, direction artistique et tournées
- **Nouveau menu principal** : continuer, nouvelle partie, charger, importer, nouveautés, avec une scène animée en fond.
- **3 emplacements de sauvegarde**, **export** (fichier + code à copier) et **import** de partie.
- **Difficulté qui joue sur l'économie** (revenus et dépenses), avec un nouveau mode « Légende de la rue ».
- **5 labels rivaux** : ils signent des artistes, surenchérissent au Mercato, rachètent tes artistes en fin de contrat et tentent de les débaucher. Les artistes sous contrat chez eux se rachètent plus cher. Nouvel onglet « Labels » dans le classement.
- **Tracklist et direction artistique** : choisis tes sons, le single phare, l'intro et le thème. Un score de cohérence influence les ventes et la presse.
- **Bilan de sortie** après la 1ʳᵉ semaine : ventes vs prévision, note de la presse sur 10, réaction du public, titre qui tourne le plus, et ce qui a marché ou non.
- **Tournées par paliers** : petite salle, La Cigale, L'Olympia, Zénith, Accor Arena, Stade de France. Remplissage selon la popularité et la hype, salles complètes ou à moitié vides.
- **Médias** : live Twitch, freestyle Booska-P, interview longue, Planète Rap, session live filmée, plateau télé. Chacun avec son coût, son public et son risque.
- **Cadeaux** pour tes artistes et nouvelle stat de **fidélité** (qui compte aux renouvellements et face aux rivaux).
- **Demandes des artistes** : clip spécial sur un son qu'ils adorent, cadeau, vacances, média, featuring rêvé. Accepte ou refuse avant qu'elles expirent.
- Nouveaux succès de tournée : Premier Zénith, Bercy complet, Stade de France complet.

## v1.6.2 — Mises à jour fiables
- Les fichiers du jeu sont versionnés : une mise à jour n'est plus masquée par une ancienne version gardée en cache.
- Le numéro de version est affiché dans les Réglages.

## v1.6.1 — Correctifs
- **Créer un EP / album** ouvrait une fenêtre vide (« missing content ») : corrigé.
- **« Petit bug d'affichage… (reading 'name') »** sur les anciennes sauvegardes : les artistes retirés du jeu sont nettoyés au chargement et ne font plus planter l'affichage.

## v1.6 — Vraies stats, dilemmes et classement vivant
- **Popularité réelle** : la popularité de départ de ~130 artistes est calculée à partir de leurs streams Spotify quotidiens (en tant qu'artiste principal).
- **18 événements à dilemme** qui mettent tes artistes en situation, chacun avec une scène pixel art et un écran de dénouement : clash, plateau télé polémique, soirée la veille du studio, pub pour des paris en ligne, garde à vue filmée, coup de mou, embrouille entre deux artistes du label, ghostwriter, instru de beatmaker star, fan en malaise…
- **6 nouvelles scènes** : clash (deux rappeurs face à face), club, plateau télé, rendez-vous d'affaires, police, pluie.
- **Classement plus vivant** : buzz soudains pour les petits, pertes de terrain pour les gros, et de rares bad buzz énormes.
- **Bilan annuel** : révélation et chute de l'année.
- **Artistes prometteurs 🌟** : tag, potentiel +6 et filtre au Mercato (Luther, 55asky, Gemroz, A6el, Yvnnis, BloodySanji, D4lynn, TKKF, Ptite Soeur, Rounhaa, Ziak, Laylow).
- **Nouveaux pixel arts** d'après photos : D4lynn, TKKF, Ptite Soeur, Rounhaa, Ziak, Laylow, 55asky, Gemroz, A6el, Yvnnis, BloodySanji, Luther.

## v1.5 — Rêves, noms et ergonomie
- **Succès rêves** : featurings improbables (Luther × Laylow, Ziak × Laylow, Jul × Freeze Corleone, Kekra × Lomepal), révélés après un premier disque d'or.
- **Succès de la nouvelle vague** : TKKF, Gu1th4r, D4lynn, et « La nouvelle vague » quand les trois sont signés en même temps.
- **Titres plus réalistes** pour les albums, EP et singles, et noms de talents fictifs plus variés.
- **Nouveaux rappeurs** : 55asky, Sim01, Lekchan, Gemroz, Jeune Lion, A6el, Aupinard, BloodySanji.
- **Sections dépliantes** partout, cartes d'artistes repliables, **swipe** gauche/droite pour changer d'onglet.

## v1.4 — Sorties et succès
- **Singles** : type de sortie à part, avec choix du son, clip, push TikTok (chance de buzz viral) ou playlists. Ils ne comptent pas dans le rythme de projets et boostent l'album qui les inclut.
- **Empty the bin** : vider plein de sons d'un coup, gratuitement, pour faire monter la hype et servir de promo au prochain EP ou album.
- **Succès** avec primes, popup de déblocage et barres de progression.
- **Correctif** : les boutons Artistes, Sorties et Semaine suivante semblaient inactifs à cause du tutoriel.
- Notifications déplacées en bas de l'écran.

## v1.3 — Développement des artistes
- **Améliorations** : atelier d'écriture, coach vocal, beatmakers attitrés, préparateur physique, image & stylisme, mentor (5 niveaux chacune).
- **Note globale** des artistes.
- **Pixel art** : looks ressemblants pour plus de 160 rappeurs (teint, coupe, barbe, lunettes, cagoule, tenue…).

## v1.2 — Mercato et nouvelle vague
- **Menu de filtres dépliant** au Mercato : génération, style, tri, signables, budget.
- **Hyperpop, Rage, Plugg** : nouveaux styles et nouveaux artistes (TKKF, D4lynn, Gu1th4r, La Fève, 8ruki…).
- **Rythme de sortie réaliste** : nombre de projets ÷ années de carrière.
- Le jeu est jouable sur **GitHub Pages**.

## v1.0 — Lancement
- Gestion d'un label de rap FR : signatures, contrats, studio, repos, scène, promo.
- Sorties EP et album, certifications Or, Platine et Diamant.
- Classement live, tops de la semaine, palmarès annuel.
- Tutoriel, objectifs, sons d'interface, sauvegarde automatique.
- Version web et APK Android au format vertical.
