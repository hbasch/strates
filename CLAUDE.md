# Projet : jeu "où et quand" sur des objets de musée (prototype rapide, navigateur)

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
- Lieu : 5000 - (distance km / 2), minimum 0.
- Époque : 5000 si l'année est dans la fourchette de l'objet, sinon 5000 - (écart en années x 5), minimum 0.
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

## Interface (maquettes dans /maquettes)
PC d'abord (1280 px), le mobile viendra après.
Sur PC : en-tête fin (nom, manche 2/5, barre de progression, score). Colonne gauche de 400 px : photo de l'objet, vignettes, matériau, bouton Indice. À droite : grande carte, puis un bandeau avec la frise de dates (curseur sur -3000 à 2000, plage affichée) et le bouton Valider.
Révélation sur PC : la carte à gauche avec les deux épingles reliées, à droite un panneau de 400 px (points, détail lieu et époque, fiche de l'objet, bouton Manche suivante).
Mobile : un écran par étape, l'image d'abord, gros bouton en bas.
Direction retenue : A (validée par l'utilisateur). L'habillage final sera retravaillé après le prototype, une fois les vraies photos en place.

### Direction A : vitrine de nuit
- Fond #0E1013, cartes #1A1D22, texte #F2EFEA, texte secondaire #A9A49C, accent #FF9A4D (texte sur accent : #14110D).
- Polices : Space Grotesk (titres, chiffres, boutons), Inter (texte).
- Bouton principal : hauteur 58 px, rayon 16 px. Photo de l'objet dans un cadre rayon 20 px avec halo radial sombre.

### Direction B : atlas clair
- Fond #EEF1F5, cartes blanches rayon 28 px, bandeau d'action #111827, texte #111827, accent #2A55E5.
- Polices : Bricolage Grotesque (titres, chiffres), Inter (texte).
- Bouton principal : hauteur 56 px, rayon 16 px.

Voir maquettes/maquettes-pc.png (A en haut, B en bas, manche puis révélation) et maquettes/maquettes.png (version téléphone).

## Étapes
1. Solo en local avec les 60 objets.
2. Défi du jour, classement, partage.
3. Salons multijoueur.
4. Mise en ligne sur GitHub Pages, puis ajout au portfolio : cloner le dépôt hbasch/hbasch.github.io, ajouter une entrée dans la liste "Tous les projets" (miniature = capture du jeu, titre, une ligne de description en français, lien vers le jeu), en copiant le format des entrées existantes (ex. Rangement Express). Montrer le résultat en local avant de pousser.
