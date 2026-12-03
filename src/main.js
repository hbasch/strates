import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import './style.css';
import { boutonCote, basculerCote, lireCotes, objets, MANCHES, COULEURS, fmt, annee, plage, tirerNouveaux, barre, statut, fenetre, photo, calcul, creerCarte, nettoyerCarte, echapper, COUCHES, regle } from './outils.js';
import { ecranDeviner } from './jeu.js';
import { ecranSalonAccueil, quitterSalon } from './multi.js';
import { supabaseDispo } from './supa.js';
import { publierScore, ecranClassement } from './classement.js';
import { t, tr, getLang, setLang } from './i18n.js';

const app = document.getElementById('app');
let partie; // { objets, manche, total, resultats }
let rafraichir = null; // redessine l'écran courant (changement de langue)
const ecran = f => { rafraichir = f; f(); };

const BOL = `<svg role="img" aria-label="" width="46" height="40" viewBox="0 0 230 200" fill="#F6F1E6" stroke="#232019" stroke-width="4" stroke-linejoin="round"><path d="M20 70 Q115 40 210 70 Q200 160 115 175 Q30 160 20 70Z"/><path d="M20 70 Q115 100 210 70" fill="none"/><path d="M70 120 q15 -12 30 0 q-15 12 -30 0z M130 128 q15 -12 30 0 q-15 12 -30 0z" fill="#232019"/><path d="M85 175 h60 v12 h-60z"/></svg>`;
const ICONES = {
  salon: '<svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="#232019" stroke-width="3" stroke-linejoin="round"><path d="M4 10h10l3 4h15v16H4z" fill="#2B7A68"/></svg>',
  solo: '<svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="#232019" stroke-width="3" stroke-linejoin="round"><rect x="6" y="6" width="24" height="24" fill="#2B7A68"/><circle cx="13" cy="13" r="2" fill="#232019"/><circle cx="23" cy="23" r="2" fill="#232019"/><circle cx="18" cy="18" r="2" fill="#232019"/></svg>',
  classement: '<svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="#232019" stroke-width="3" stroke-linejoin="round"><path d="M10 5h16v10a8 8 0 0 1-16 0z" fill="#2B7A68"/><path d="M18 23v6M11 31h14"/></svg>'
};
const icone = (nav, svg, nom) => `<div class="icone" data-nav="${nav}"><div class="icone-carre">${svg}</div><span>${nom}</span></div>`;

/* ---------- accueil ---------- */
function accueil() {
  nettoyerCarte(); quitterSalon();
  const miniatures = [[18, 10, 3, 88, 28], [230, 80, 1, 300, 98], [40, 200, -1, 110, 218], [240, 320, -3, 310, 338], [60, 420, 4, 130, 438]]
    .map(([x, y, r, lx, ly], i) => `<div class="vignette" style="left:${x}px;top:${y}px;transform:rotate(${r}deg)">${BOL}</div><span class="num" style="left:${lx}px;top:${ly}px">#${i + 1}</span>`).join('');
  app.innerHTML = `${barre({ droite: `<span class="date">${new Date().toLocaleDateString(getLang() === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>` })}
  <main class="bureau">
    <div class="icones">${icone('salon', ICONES.salon, t('icone_salon'))}${icone('solo', ICONES.solo, t('icone_solo'))}${supabaseDispo() ? icone('classement', ICONES.classement, t('icone_classement')) : ''}</div>
    ${fenetre('BIENVENUE.TXT', `<h1>${t('accueil_titre')}</h1><p class="intro">${t('accueil_txt')}</p>
      <div class="rang-btn"><button class="btn" id="solo">${t('ouvrir_partie')}</button><span class="gris">${t('accueil_info')}</span></div>
      <div class="rang-btn"><button class="btn second" data-nav="salon">${t('ouvrir_salon')}</button></div>`, { cls: 'f-bienvenue' })}
    ${fenetre(t('coupe_accueil'), `<div class="coupe-deco">${COUCHES.map(c => `<div class="h-${c.id}"></div>`).join('')}${miniatures}</div>`, { cls: 'f-deco' })}
    <div class="tampon grand" style="left:590px;bottom:60px;transform:rotate(-12deg)"><span>${MANCHES}</span><b>${t('tampon_objets')}</b></div>
  </main>`;
  document.getElementById('solo').onclick = nouvellePartie;
}

/* ---------- ma sélection : images mises de côté ---------- */
function ecranSelection() {
  nettoyerCarte();
  const ids = lireCotes(), liste = objets.filter(o => ids.includes(o.id));
  const lignes = liste.map(o => {
    const x = tr(o);
    return `<div class="sel-ligne">${photo(o.image, 'mini')}<div class="mt"><b>${x.titre}</b><small class="gris">${x.culture} · ${x.pays}, ${plage(o)}</small><small>${echapper(o.musee)} · <a href="${o.lien}" target="_blank" rel="noopener">${t('voir_musee')}</a></small></div><button type="button" class="cote oui" data-cote="${echapper(o.id)}">${t('retirer')}</button></div>`;
  }).join('');
  app.innerHTML = `${barre({})}
  <main class="scene centre-scene selection">
    ${fenetre(t('selection_titre'), `<p class="gris petit">${t('selection_note')}</p>${liste.length ? `<div class="sel-liste">${lignes}</div>` : `<p class="gris">${t('selection_vide')}</p><button class="btn" data-nav="solo">${t('jouer_publier')}</button>`}`, { cls: 'f-selection' })}
  </main>`;
}

/* ---------- règles ---------- */
function regles() {
  const m = document.createElement('div');
  m.className = 'modale';
  m.innerHTML = fenetre(t('regles_titre'), `<div class="texte-regles">${t('regles_txt')}</div><button class="btn" id="fermer-regles">${t('fermer')}</button>`, { cls: 'f-regles' });
  m.onclick = e => { if (e.target === m) m.remove(); };
  document.body.appendChild(m);
  document.getElementById('fermer-regles').onclick = () => m.remove();
}

/* bouton « mettre de côté » (images gardées dans le navigateur) */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cote]');
  if (!b) return;
  const on = basculerCote(b.dataset.cote);
  if (b.closest('.selection')) { (rafraichir ?? accueil)(); return; } // dans la liste : on retire, donc on redessine
  b.classList.toggle('oui', on); b.textContent = t(on ? 'cote_oui' : 'cote_non');
});

/* navigation de la barre de menu */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-nav]');
  if (!a) return;
  const n = a.dataset.nav;
  if (n === 'langue') { setLang(getLang() === 'fr' ? 'en' : 'fr'); (rafraichir ?? accueil)(); return; }
  if (n === 'regles') return regles();
  quitterSalon();
  if (n === 'accueil') ecran(accueil);
  else if (n === 'solo') nouvellePartie();
  else if (n === 'selection') ecran(ecranSelection);
  else if (n === 'salon') ecran(() => ecranSalonAccueil(app, () => ecran(accueil)));
  else if (n === 'classement') ecran(() => ecranClassement(app, { retour: () => ecran(accueil) }));
});

/* ---------- solo ---------- */
const enteteSolo = () => barre({ droite: statut({ manche: partie.manche, total: partie.total }) });

function nouvellePartie() {
  partie = { objets: tirerNouveaux(objets, MANCHES), manche: 0, total: 0, resultats: [] };
  ecranManche();
}
function ecranManche() {
  rafraichir = null;
  const o = partie.objets[partie.manche];
  ecranDeviner(app, o, {
    entete: enteteSolo(), numero: partie.manche,
    onValider: g => {
      const r = calcul(o, g);
      partie.resultats.push(r); partie.total += r.pts;
      ecran(() => ecranRevelation(o, r));
    }
  });
}

function ecranRevelation(o, r) {
  nettoyerCarte();
  const x = tr(o), derniere = partie.manche === MANCHES - 1;
  const num = String(partie.manche + 1).padStart(2, '0');
  app.innerHTML = `${enteteSolo()}
  <main class="scene revele">
    ${fenetre('CARTE.MAP - ' + t('resultat').toUpperCase(), '<div class="carte" id="carte"></div>', { cls: 'f-carte' })}
    ${fenetre('FICHE_' + num + '.TXT', `
      <div class="fiche-tete">${photo(o.image, 'mini')}<div><h2>${x.titre}</h2><p class="gris">${x.culture} · ${x.pays}</p></div></div>
      <div class="ligne-pts"><span>${t('lieu')} · ${fmt(r.km)} km</span><i></i><b>${fmt(r.ptsLieu)}</b></div>
      <div class="ligne-pts"><span>${t('epoque')} · ${r.ecart === 0 ? t('dans_fourchette') : t('ans_ecart', { n: fmt(r.ecart) })}</span><i></i><b>${fmt(r.ptsEpoque)}</b></div>
      ${regle(o, r.annee)}
      <p class="texte">${plage(o)}<br>${echapper(o.musee)} · <a href="${o.lien}" target="_blank" rel="noopener">${t('voir_musee')}</a></p>
      ${boutonCote(o)}
      <div class="espace"></div>
      <div class="tampon" style="right:26px;bottom:92px;transform:rotate(-8deg)"><b>+${fmt(r.pts)}</b><small>${t('sur_10000')}</small></div>
      <button class="btn" id="suite">${derniere ? t('voir_score') : t('manche_suivante')}</button>`, { cls: 'f-fiche' })}
  </main>`;
  const carte = creerCarte(document.getElementById('carte'));
  const vrai = { lat: o.lat, lng: o.lng };
  carte.definirAnnee(Math.round((o.annee_debut + o.annee_fin) / 2)); // noms de lieux de l'époque de l'objet
  carte.ligne(r.epingle, vrai);
  carte.distance(r.epingle, vrai, r.km);
  carte.piquet(r.epingle.lat, r.epingle.lng, partie.manche + 1, { etiquette: t('ton_piquet') });
  carte.vrai(vrai.lat, vrai.lng);
  carte.cadrer([r.epingle, vrai]);
  document.getElementById('suite').onclick = () => {
    partie.manche++;
    derniere ? ecran(ecranFin) : ecranManche();
  };
}

/* ---------- fin de partie ---------- */
const casePts = p => (p >= 4000 ? 'o' : p >= 2500 ? 'h' : 'b');
const EMOJI = { o: '🟧', h: '🟨', b: '⬜' };

function ecranFin() {
  nettoyerCarte();
  const peutPublier = supabaseDispo();
  const lignes = partie.objets.map((o, i) => {
    const r = partie.resultats[i], x = tr(o);
    return `<div class="manche-ligne">${photo(o.image, 'mini')}
      <div class="mt"><b>${x.titre}</b><small class="gris">${x.pays}, ${plage(o)}</small></div>
      <div class="barres"><div class="barre-s"><i class="o" style="width:${(r.ptsLieu / 5000) * 100}%"></i></div><div class="barre-s"><i class="h" style="width:${(r.ptsEpoque / 5000) * 100}%"></i></div></div>
      <b class="total">${fmt(r.pts)}</b></div>`;
  }).join('');
  const grille = partie.resultats.map(r => `<span class="cr ${casePts(r.ptsLieu)}"></span><span class="cr ${casePts(r.ptsEpoque)}"></span>`).join('');
  app.innerHTML = `${enteteSolo()}
  <main class="scene fin">
    ${fenetre('RESULTAT.TXT', `
      <div class="score-geant">${fmt(partie.total)}<small>${t('sur_50000')}</small></div>
      <div class="legende"><span><i class="o"></i>${t('legende_lieu')}</span><span><i class="h"></i>${t('legende_epoque')}</span></div>
      <div class="manches-liste">${lignes}</div>`, { cls: 'f-resultat' })}
    ${fenetre('PARTAGER.TXT', `
      <b class="petit-titre centre">STRATES</b>
      <div class="grille-partage">${grille}</div>
      <p class="gris centre petit">${t('partager_sous')}</p>
      ${peutPublier ? `<p class="invite-publier">${t('publier_invite')}</p><input id="pseudo" class="champ" maxlength="14" placeholder="${t('pseudo')}" /><button class="btn" id="publier">${t('publier')}</button><div class="erreur" id="erreur"></div>` : ''}
      <button class="btn ${peutPublier ? 'second' : ''}" id="copier">${t('copier_resultat')}</button>
      <button class="btn second" id="rejouer">${t('rejouer')}</button>`, { cls: 'f-partage' })}
  </main>`;
  document.getElementById('rejouer').onclick = nouvellePartie;
  document.getElementById('copier').onclick = async e => {
    const texte = `STRATES ${fmt(partie.total)} / 50 000\n${partie.resultats.map(r => EMOJI[casePts(r.ptsLieu)] + EMOJI[casePts(r.ptsEpoque)]).join('\n')}\n${location.origin}${location.pathname}`;
    try { await navigator.clipboard.writeText(texte); e.target.textContent = t('copie'); } catch { window.prompt('', texte); }
  };
  if (!peutPublier) return;
  const champ = document.getElementById('pseudo');
  champ.value = localStorage.getItem('pseudo') || '';
  const bouton = document.getElementById('publier');
  bouton.onclick = async () => {
    const pseudo = champ.value.trim();
    if (!pseudo) { document.getElementById('erreur').textContent = t('choisis_pseudo'); return; }
    localStorage.setItem('pseudo', pseudo);
    bouton.disabled = true; bouton.textContent = t('envoi');
    const id = await publierScore(pseudo, partie.total);
    if (id === null) { bouton.disabled = false; bouton.textContent = t('publier'); document.getElementById('erreur').textContent = t('envoi_impossible'); return; }
    ecran(() => ecranClassement(app, { surligner: id, bouton: t('rejouer'), retour: nouvellePartie }));
  };
}

/* lien d'invitation : ?salon=CODE ouvre directement l'écran du salon */
const codeUrl = new URLSearchParams(location.search).get('salon');
if (codeUrl && supabaseDispo()) ecran(() => ecranSalonAccueil(app, () => ecran(accueil), codeUrl.toUpperCase().slice(0, 5)));
else ecran(accueil);
