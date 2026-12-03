# Projet : Strates, jeu "où et quand" sur des objets de musée (prototype rapide, navigateur)

## Règles de travail
- L'utilisateur est sur PC Windows et ne code pas : donne chaque commande à lancer, explique les termes techniques, teste toi-même avant de dire que c'est fini.
- Réponds en français, tutoiement, ton direct, sans tiret long.
- Prototype : toujours la solution la plus simple. Pas d'anti-triche, pas d'indices, pas de séries de jours.
- Une étape à la fois. Montre-moi l'étape jouable (lien localhost) avant de passer à la suivante.
- Commits git réguliers dans ce dossier. GitHub Pages à la fin (étape 4).

## Concept
Jeu façon GeoGuessr avec des objets de musée : on voit un objet, on devine où et quand il a été fabriqué.
Inspiré d'anthropeum.com, pas une copie : nom, textes, look et données sont à nous. On ne récupère rien sur leur site.

## Une manche
1. Photo de l'objet en grand + matériau.
2. Où : carte du monde plein écran, on pose une épingle.
3. Quand : curseur de -3000 à 2000, année affichée ("1350", "800 av. J.-C.").
4. Valider : vrai lieu, écart en km et en années, points, puis titre, culture, lien vers le musée.
Une partie = 5 manches. Un seul bouton visible à la fois.

## Score
- Lieu : 5000 x exp(-distance km / 1500) (dégressif, comme GeoGuessr ; changé à la demande des joueurs : l'ancien linéaire donnait ~7 000 points même très loin).
- Époque : 5000 si l'année est dans la fourchette de l'objet, sinon 5000 x exp(-écart en années / 150).
- Maximum 50 000 par partie.

## Modes
1. Défi du jour : mêmes 5 objets pour tous, tirés à partir de la date. Une partie par jour. Partage façon Wordle (emojis).
2. Salon entre amis : code de 5 lettres, 2 à 8 joueurs, l'hôte lance, chrono 60 s par manche, révélation de toutes les épingles, classement final.
3. Classement du jour : pseudo + score, top 50.
Pas de compte : un pseudo gardé dans le navigateur.

## Données
- 60 objets saisis dans objets.json. Uniquement collections CC0 : Met, Art Institute of Chicago, Cleveland Museum of Art, Smithsonian. Mélanger continents et époques.
- Champs : id, image (lien direct musée), lat, lng, annee_debut, annee_fin, titre, culture, materiau, musee, lien.
- Lieu de FABRICATION, pas de découverte. Pas de restes humains.

## Technique
- Site statique : Vite + JavaScript, Leaflet pour la carte, hébergé sur GitHub Pages.
- Supabase (offre gratuite) : une table pour le classement, Realtime pour les salons. Pas de serveur à coder.
- Les clés Supabase "anon" vont dans un fichier .env, jamais dans git.

## Interface (maquettes dans /maquettes/v5)
DESIGN ACTUEL (demande de l'utilisateur, remplace le bureau rétro v5 ; doit rester différent du site d'inspiration) : "salle d'archives". Fond sombre vert-noir #1B2422 et menu #121917 avec une bande de 7 strates colorées dessous, fiches crème #F6F1E6 à filet fin et coins 6 px, un seul accent vert-de-gris (bronze patiné) #2B7A68, titres et gros chiffres en Instrument Serif (un seul poids, 400), texte en Inter, étiquettes en Space Mono, noms de lieux de la carte en italique serif, coupe de terrain en couches de sédiments sable/brun avec hachures fines, cachets d'inventaire en cercle double. Variables CSS dans src/style.css. Les maquettes v5 ne servent plus que pour la disposition des écrans.
ANCIEN DESIGN (abandonné) : "Strates v5, bureau rétro".
Fichiers de référence : maquettes/v5/ecrans/*.html (un HTML statique par écran, avec la carte carte.svg) et les captures .png du même dossier. Vue d'ensemble : maquettes/strates-v5-pc.png et maquettes/strates-v5-mobile.png. Ouvre les .html dans le navigateur et reprends leur HTML/CSS comme point de départ, ne réinvente pas le style.

Écrans : accueil, manche, révélation, fin (score, détail, grille de partage), salon, manche-multi, classement (PC 1280x800) ; mobile-accueil, mobile-manche, mobile-revelation (390x844). PC d'abord, mobile après.

### Principes (à respecter, c'est ce qui évite le look "généré par IA")
- Métaphore : un bureau d'ordinateur rétro. Chaque bloc est une fenêtre : bordure 2 px noire, ombre dure décalée de 5 px (pas de flou), barre de titre avec rayures horizontales, case carrée à gauche, nom de fichier en majuscules au milieu (OBJET.PIC, CARTE.MAP, COUPE.DIG, FICHE_0417.TXT, SALON.EXE, CLASSEMENT.LST...).
- Barre de menu en haut : STRATES, Défi, Salon, Classement, Règles, puis à droite la date, le score, la manche.
- Fond vert d'eau #BEE3C8 avec petits points (radial-gradient). Fenêtres #FFFDF5. Encre #15130F. Texte secondaire #5B574C. Une seule couleur vive : orange #FF5A1F (boutons principaux, pions, sélection, tampons). Pas d'autre accent.
- Police : Space Mono 400/700 partout (titres, boutons, chiffres, noms de fenêtres en majuscules). Silkscreen a été abandonnée à la demande de l'utilisateur : chiffres illisibles (code du salon, scores).
- Pas de dégradés, pas de flou, pas de coins très arrondis (boutons 10 px, le reste carré), pas d'icônes décoratives sauf les 3 icônes de bureau de l'accueil (Salon, Entraîner, Classement).
- Photos : couleur d'origine, SANS trame ni points par-dessus (aucun filtre, miniatures comprises).
- Carte du monde : SVG fixe (carte.svg, Mercator, terres en trame noire/blanche). Les pions sont placés en pourcentage de la carte. Quadrillage pointillé 12 colonnes (A à L) x 8 lignes (1 à 8), affiché en carré ("piquet en carré E4"). Pion du joueur : disque orange numéroté sur un piquet. Vrai lieu : cercle noir avec point orange et tampon "ICI" orange légèrement penché. Distance : ligne en pointillés et étiquette noire "6 545 km".
- Frise d'époque = coupe de terrain : 7 couches, la plus ancienne en bas (Âge du bronze -3000/-1200, Âge du fer -1200/-500, Antiquité -500/500, Haut Moyen Âge 500/1000, Moyen Âge 1000/1500, Moderne 1500/1800, Contemporain 1800/2000). Chaque couche a sa hachure noire (points, diagonales, quadrillage, croisillons, gros points, lignes, diagonales serrées). Le joueur déplace un cadre orange avec étiquette de plage ("1250–1500"). Sur mobile la coupe est horizontale (ancien à gauche).
- Décor : vignettes d'objets légèrement penchées (rotation -4 à +4 deg), tampons ronds orange ("DÉFI #336", "+8110") qui chevauchent les bords des fenêtres.
- Révélation : fenêtre carte + fenêtre FICHE avec lignes de score à points de conduite (Lieu ... 4 610, Époque ... 3 500), règle graduée -3000 à 2000 avec la plage jouée et l'année vraie en orange, texte, bouton "Manche suivante".
- Fin de partie : score en très gros (Silkscreen 72 px), rang, une ligne par manche avec deux barres (orange = lieu, hachurée = époque). Grille de partage : un carré par lieu et un par époque, par manche ; orange si au moins 4000 pts, hachuré si au moins 2500, blanc sinon. Aucun nom d'objet dans le texte partagé.
- Salon : code de 5 lettres en cases, bouton Copier le lien, liste des joueurs (pastille de couleur, HÔTE, statut), réglages en boutons segmentés (manches 3/5/10, chrono 30/60/90 s), gros bouton Lancer. Manche multi : même écran que la manche, avec dans la barre de menu les pastilles des joueurs (✓ = a validé) et un chrono orange.

## Étapes
0. Appliquer le design v5 au code existant (le projet Vite et src/ existent déjà, ne repars pas de zéro) : lis d'abord src/ et maquettes/v5/ecrans/*.html. Installe les polices (@fontsource/silkscreen, @fontsource/space-mono), réécris src/style.css avec les variables de couleur et les composants (fenêtre, bouton, barre de menu, pion, coupe de terrain, carte avec quadrillage), remplace la carte actuelle par maquettes/v5/ecrans/carte.svg (copie-la dans src/ ou public/), puis adapte accueil, manche, révélation et fin de partie. Ne touche pas à la logique de jeu ni au score. Compare chaque écran avec la capture correspondante (même dossier), corrige les écarts, puis lance les tests et fais un commit. Salon, manche multi et classement : même traitement quand leur code existe.
1. Solo en local avec les 60 objets (en réutilisant les composants de l'étape 0).
2. Défi du jour, classement, partage.
3. Salons multijoueur.
4. Mise en ligne sur GitHub Pages, puis ajout au portfolio : cloner le dépôt hbasch/hbasch.github.io, ajouter une entrée dans la liste "Tous les projets" (miniature = capture du jeu, titre, une ligne de description en français, lien vers le jeu), en copiant le format des entrées existantes (ex. Rangement Express). Montrer le résultat en local avant de pousser.
5. Modes "indices partagés" dans les salons (après l'étape 3, seulement si le jeu de base est validé) :
   - Le second avis : chacun pose son épingle seul, puis tout le monde voit les épingles des autres (sans la réponse) et a 30 s pour modifier la sienne ; l'équipe marque ensemble.
   - Le décrivain : un seul joueur voit la photo et la décrit avec ses mots, sans nommer le pays ni la date ; les autres posent épingle et date d'après sa description. Le rôle tourne à chaque manche.
