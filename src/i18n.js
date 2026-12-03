import objetsEn from './objets.en.json';

/* Textes de l'interface en français (par défaut) et en anglais. Choix gardé dans le navigateur. */
const DICT = {
  fr: {
    'menu.jouer': 'Jouer', 'menu.salon': 'Multijoueur', 'menu.classement': 'Classement', 'menu.regles': 'Règles', 'menu.selection': 'Ma sélection',
    cote_non: 'Mettre de côté', cote_oui: 'Mis de côté (retirer)', retirer: 'Retirer', selection_titre: 'SELECTION.LST',
    selection_note: 'Les images mises de côté sont gardées dans ce navigateur seulement : elles disparaissent si tu vides les données du site.',
    selection_vide: 'Aucune image mise de côté. Pendant une partie, clique sur « Mettre de côté » sous la photo.',
    pts: 'PTS', manche_n: 'manche {n}/{nb}', av_jc: '{n} av. J.-C.', a: 'à',
    'couche.contemp': 'Contemp.', 'couche.moderne': 'Moderne', 'couche.moyen': 'Moyen Âge', 'couche.haut': 'Haut Moy. Âge',
    'couche.antique': 'Antiquité', 'couche.fer': 'Âge du fer', 'couche.bronze': 'Âge du bronze',
    /* manche */
    planche: 'PLANCHE', chargement_photo: 'chargement de la photo…', photo_erreur: 'photo introuvable', materiau: 'matériau',
    aide_photo: 'Clique sur la photo pour l\'agrandir.',
    noms_en: 'Noms de l\'époque : {n}',
    ou: 'OÙ ?', quand: 'QUAND ?', piquet_carre: 'piquet en carré', aide_carte: 'Clique sur la carte pour planter ton piquet. Molette ou boutons pour zoomer.',
    valider: 'Valider', ici: 'ICI', ton_piquet: 'TON PIQUET',
    /* révélation */
    resultat: 'résultat', lieu: 'Lieu', epoque: 'Époque', ta_reponse: 'ta réponse', voir_musee: 'Voir au musée', sur_10000: 'SUR 10000',
    manche_suivante: 'Manche suivante', voir_score: 'Voir mon score', dans_fourchette: 'dans la fourchette', ans_ecart: '{n} ans d\'écart',
    pas_de_reponse: 'pas de réponse', ta_manche: 'ta manche', voir_classement_final: 'Voir le classement',
    /* accueil */
    accueil_titre: 'OÙ ?<br>QUAND ?', accueil_txt: 'Cinq objets de musée sortent de terre. Dis où et à quelle époque ils ont été faits.',
    ouvrir_partie: 'Partie solo', accueil_info: '5 manches · 60 objets', coupe_accueil: 'COUPE_DU_JOUR.DIG', icone_salon: 'Multijoueur', ouvrir_salon: 'Multijoueur (salon entre amis)', icone_solo: 'Solo',
    icone_classement: 'Classement', tampon_objets: 'OBJETS',
    /* fin */
    partie_terminee: 'partie terminée', sur_50000: 'sur 50 000', legende_lieu: 'lieu', legende_epoque: 'époque',
    partager_sous: 'ton résultat, sans rien dévoiler', copier_resultat: 'Copier mon résultat', copie: 'Copié !',
    publier: 'Publier mon score', envoi: 'Envoi…', pseudo: 'Ton pseudo', choisis_pseudo: 'Choisis un pseudo.', envoi_impossible: 'Envoi impossible, réessaie.',
    rejouer: 'Rejouer', rejouer_sans: 'Rejouer sans publier', voir_classement: 'Voir le classement',
    /* classement */
    classement_titre: 'CLASSEMENT.LST', aujourdhui: 'Aujourd\'hui', tous_temps: 'Tous les temps', chargement: 'Chargement…',
    impossible_charger: 'Impossible de charger le classement.', aucun_score: 'Aucun score pour l\'instant. Sois le premier !',
    aucun_score_jour: "Personne n'a encore publié de score aujourd'hui. Joue une partie, puis publie ton score à la fin.", jouer_publier: 'Jouer une partie',
    publier_invite: 'Pour apparaître au classement, choisis un pseudo et publie ton score :',
    ton_rang: 'ton rang', classement_note: 'Les scores du jour repartent à zéro à minuit (UTC). Top 50.', retour: 'Retour', toi: 'toi',
    /* salon */
    salon_titre: 'SALON.EXE', salon_besoin: 'Le salon a besoin de Supabase. Il manque les clés dans le fichier .env (voir .env.example).',
    salon_accueil_txt: '2 à 8 joueurs, mêmes objets pour tous, chrono par manche.', creer_salon: 'Créer un salon', ou_mot: 'ou', code: 'CODE', rejoindre: 'Rejoindre',
    code_5: 'Le code a 5 lettres.', connexion: 'Connexion…', conn_impossible: 'Connexion impossible. Vérifie ta connexion et les clés Supabase.',
    salon_introuvable: 'Salon introuvable.', deja_commence: 'La partie a déjà commencé.', salon_plein: 'Le salon est plein (8 joueurs).',
    copier_lien: 'Copier le lien', lien_sous: 'partage le code ou le lien', joueurs: 'joueurs', hote: 'hôte', pret: 'prêt',
    attente_joueurs: 'en attente de joueurs', manches: 'manches', chrono_manche: 'chrono par manche', lancer: 'Lancer la partie',
    il_faut_2: 'Il faut au moins 2 joueurs', attente_hote: 'En attente de l\'hôte…', quitter_salon: 'Quitter le salon', salon_n: 'salon {code}',
    reponse_envoyee: 'Réponse envoyée, on attend les autres…', classement_final: 'CLASSEMENT_FINAL.LST', retour_accueil: 'Retour à l\'accueil',
    /* règles */
    regles_titre: 'REGLES.TXT', fermer: 'Fermer',
    regles_txt: `<p><b>But.</b> Un objet de musée, une photo : devine où et quand il a été fabriqué.</p>
      <p><b>Où ?</b> Clique sur la carte pour planter ton piquet (molette pour zoomer, glisser pour déplacer).</p>
      <p><b>Quand ?</b> Clique ou glisse dans la coupe de terrain pour choisir l'année. Flèches du clavier : ±10 ans (Maj : ±100).</p>
      <p><b>Score.</b> Lieu et époque valent chacun 5000 points maximum, et les points chutent vite quand tu t'éloignes : à 500 km tu gardes environ 3 600 points, à 1 500 km environ 1 800, à 5 000 km presque rien. Même principe pour l'époque : environ 2 600 points à 100 ans d'écart, 180 à 500 ans. L'époque est parfaite (5000) si l'année est dans la fourchette de l'objet. Maximum 10 000 par manche, 50 000 par partie.</p>`
  },
  en: {
    'menu.jouer': 'Play', 'menu.salon': 'Multiplayer', 'menu.classement': 'Ranking', 'menu.regles': 'Rules', 'menu.selection': 'My picks',
    cote_non: 'Save for later', cote_oui: 'Saved (remove)', retirer: 'Remove', selection_titre: 'PICKS.LST',
    selection_note: 'Saved images are kept in this browser only: they disappear if you clear the site data.',
    selection_vide: 'No saved image yet. During a game, click “Save for later” under the photo.',
    pts: 'PTS', manche_n: 'round {n}/{nb}', av_jc: '{n} BC', a: 'to',
    'couche.contemp': 'Contemp.', 'couche.moderne': 'Modern', 'couche.moyen': 'Middle Ages', 'couche.haut': 'Early Mid. Ages',
    'couche.antique': 'Antiquity', 'couche.fer': 'Iron Age', 'couche.bronze': 'Bronze Age',
    planche: 'PLATE', chargement_photo: 'loading photo…', photo_erreur: 'photo not found', materiau: 'material',
    aide_photo: 'Click the photo to enlarge it.',
    noms_en: 'Place names in: {n}',
    ou: 'WHERE?', quand: 'WHEN?', piquet_carre: 'stake in square', aide_carte: 'Click the map to plant your stake. Mouse wheel or buttons to zoom.',
    valider: 'Confirm', ici: 'HERE', ton_piquet: 'YOUR STAKE',
    resultat: 'result', lieu: 'Place', epoque: 'Period', ta_reponse: 'your answer', voir_musee: 'View at the museum', sur_10000: 'OUT OF 10000',
    manche_suivante: 'Next round', voir_score: 'See my score', dans_fourchette: 'within the range', ans_ecart: '{n} years off',
    pas_de_reponse: 'no answer', ta_manche: 'your round', voir_classement_final: 'See the ranking',
    accueil_titre: 'WHERE?<br>WHEN?', accueil_txt: 'Five museum objects have come out of the ground. Tell where and when they were made.',
    ouvrir_partie: 'Solo game', accueil_info: '5 rounds · 60 objects', coupe_accueil: 'TODAYS_CUT.DIG', icone_salon: 'Multiplayer', ouvrir_salon: 'Multiplayer (lobby with friends)', icone_solo: 'Solo',
    icone_classement: 'Ranking', tampon_objets: 'OBJECTS',
    partie_terminee: 'game over', sur_50000: 'out of 50,000', legende_lieu: 'place', legende_epoque: 'period',
    partager_sous: 'your result, no spoilers', copier_resultat: 'Copy my result', copie: 'Copied!',
    publier: 'Post my score', envoi: 'Sending…', pseudo: 'Your nickname', choisis_pseudo: 'Pick a nickname.', envoi_impossible: 'Could not send, try again.',
    rejouer: 'Play again', rejouer_sans: 'Play again without posting', voir_classement: 'See the ranking',
    classement_titre: 'RANKING.LST', aujourdhui: 'Today', tous_temps: 'All time', chargement: 'Loading…',
    impossible_charger: 'Could not load the ranking.', aucun_score: 'No score yet. Be the first!',
    aucun_score_jour: 'Nobody has posted a score today yet. Play a game, then post your score at the end.', jouer_publier: 'Play a game',
    publier_invite: 'To appear on the leaderboard, pick a nickname and post your score:',
    ton_rang: 'your rank', classement_note: 'Daily scores reset at midnight (UTC). Top 50.', retour: 'Back', toi: 'you',
    salon_titre: 'LOBBY.EXE', salon_besoin: 'The lobby needs Supabase. The keys are missing from the .env file (see .env.example).',
    salon_accueil_txt: '2 to 8 players, same objects for everyone, timer per round.', creer_salon: 'Create a lobby', ou_mot: 'or', code: 'CODE', rejoindre: 'Join',
    code_5: 'The code has 5 letters.', connexion: 'Connecting…', conn_impossible: 'Cannot connect. Check your connection and the Supabase keys.',
    salon_introuvable: 'Lobby not found.', deja_commence: 'The game has already started.', salon_plein: 'The lobby is full (8 players).',
    copier_lien: 'Copy link', lien_sous: 'share the code or the link', joueurs: 'players', hote: 'host', pret: 'ready',
    attente_joueurs: 'waiting for players', manches: 'rounds', chrono_manche: 'timer per round', lancer: 'Start the game',
    il_faut_2: 'At least 2 players needed', attente_hote: 'Waiting for the host…', quitter_salon: 'Leave lobby', salon_n: 'lobby {code}',
    reponse_envoyee: 'Answer sent, waiting for the others…', classement_final: 'FINAL_RANKING.LST', retour_accueil: 'Back to home',
    regles_titre: 'RULES.TXT', fermer: 'Close',
    regles_txt: `<p><b>Goal.</b> A museum object, a photo: guess where and when it was made.</p>
      <p><b>Where?</b> Click the map to plant your stake (mouse wheel to zoom, drag to move).</p>
      <p><b>When?</b> Click or drag in the cross-section to pick the year. Keyboard arrows: ±10 years (Shift: ±100).</p>
      <p><b>Score.</b> Place and period are worth up to 5000 points each, and points drop fast the further you are: about 3,600 left at 500 km, about 1,800 at 1,500 km, almost nothing at 5,000 km. Same for the period: about 2,600 points at 100 years off, 180 at 500 years. The period is perfect (5000) if the year falls within the object's range. Maximum 10,000 per round, 50,000 per game.</p>`
  }
};

let lang = 'fr';
try { lang = localStorage.getItem('lang') || 'fr'; } catch {}
if (!DICT[lang]) lang = 'fr';
document.documentElement.lang = lang;

export const getLang = () => lang;
export function setLang(l) {
  lang = DICT[l] ? l : 'fr';
  try { localStorage.setItem('lang', lang); } catch {}
  document.documentElement.lang = lang;
}
export const t = (k, v = {}) => (DICT[lang][k] ?? DICT.fr[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');

/* textes d'un objet dans la langue courante */
export const tr = o => {
  const e = lang === 'en' ? objetsEn[o.id] : null;
  return { titre: e?.titre ?? o.titre, culture: e?.culture ?? o.culture, materiau: e?.materiau ?? o.materiau, pays: e?.pays ?? o.pays };
};
export const nomPays = p => (lang === 'en' ? p.e ?? p.n : p.n);
