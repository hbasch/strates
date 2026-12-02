import { createClient } from '@supabase/supabase-js';
import { objets, MANCHES, COULEURS, fmt, annee, plage, tirer, entete, calcul, creerCarte, nettoyerCarte, pin, L } from './outils.js';
import { ecranDeviner } from './jeu.js';

const URL = import.meta.env.VITE_SUPABASE_URL;
const CLE = import.meta.env.VITE_SUPABASE_ANON_KEY;
const DUREE = Number(import.meta.env.VITE_DUREE_MANCHE) || 60000; // chrono par manche
const MAX_JOUEURS = 8;
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans I ni O (pas de confusion avec 1 et 0)

let sb = null;
let app, retourAccueil;
let s = null; // état du salon en cours

const echapper = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idClient = () => {
  let id = sessionStorage.getItem('cid');
  if (!id) { id = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('cid', id); }
  return id;
};
const codeAleatoire = () => Array.from({ length: 5 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join('');

/* ---------- accueil du salon ---------- */
export function ecranSalonAccueil(appEl, retour) {
  app = appEl; retourAccueil = retour;
  quitter();
  nettoyerCarte();
  if (!URL || !CLE) {
    app.innerHTML = `<div class="accueil">
      <div class="logo grand">SALON</div>
      <p>Le salon a besoin de Supabase. Il manque les clés dans le fichier <b>.env</b> (voir <b>.env.example</b>).</p>
      <button class="btn second" id="retour">← Retour</button></div>`;
    document.getElementById('retour').onclick = retour;
    return;
  }
  sb ??= createClient(URL, CLE, { realtime: { params: { eventsPerSecond: 10 } } });
  const pseudo = localStorage.getItem('pseudo') || '';
  app.innerHTML = `<div class="accueil">
    <div class="logo grand">SALON</div>
    <p>2 à 8 joueurs, mêmes 5 objets, 60 secondes par manche.</p>
    <input id="pseudo" maxlength="14" placeholder="Ton pseudo" value="${echapper(pseudo)}" />
    <button class="btn" id="creer">Créer un salon →</button>
    <div class="ou">ou</div>
    <div class="rejoindre"><input id="code" maxlength="5" placeholder="CODE" /><button class="btn second" id="rejoindre">Rejoindre</button></div>
    <div class="erreur" id="erreur"></div>
    <button class="lien" id="retour">← Retour</button>
  </div>`;
  const erreur = m => (document.getElementById('erreur').textContent = m);
  const lirePseudo = () => {
    const p = document.getElementById('pseudo').value.trim();
    if (!p) { erreur('Choisis un pseudo.'); return null; }
    localStorage.setItem('pseudo', p);
    return p;
  };
  document.getElementById('retour').onclick = retour;
  document.getElementById('creer').onclick = () => { const p = lirePseudo(); if (p) joindre(codeAleatoire(), p, true); };
  document.getElementById('rejoindre').onclick = () => {
    const p = lirePseudo(); if (!p) return;
    const c = document.getElementById('code').value.trim().toUpperCase();
    if (c.length !== 5) return erreur('Le code a 5 lettres.');
    joindre(c, p, false);
  };
}

/* ---------- connexion au salon ---------- */
function quitter() {
  if (s) { s.ctrl?.stop(); sb?.removeChannel(s.ch); s = null; }
}

async function joindre(code, pseudo, hote) {
  const msg = t => { const e = document.getElementById('erreur'); if (e) e.textContent = t; };
  msg('Connexion…');
  const cid = idClient();
  const ch = sb.channel('salon-' + code, { config: { broadcast: { self: true }, presence: { key: cid } } });
  s = { code, cid, pseudo, hote, ch, joueurs: [], partie: null, ctrl: null, phase: 'salon' };
  ch.on('presence', { event: 'sync' }, () => { s.joueurs = listerJoueurs(ch.presenceState()); surSync(); });
  ch.on('broadcast', { event: 'start' }, ({ payload }) => demarrer(payload));
  ch.on('broadcast', { event: 'guess' }, ({ payload }) => recevoirReponse(payload));
  ch.on('broadcast', { event: 'next' }, ({ payload }) => suivante(payload));

  const abandon = t => { quitter(); ecranSalonAccueil(app, retourAccueil); document.getElementById('erreur').textContent = t; };
  ch.subscribe(async statut => {
    if (statut === 'CHANNEL_ERROR' || statut === 'TIMED_OUT') return abandon('Connexion impossible. Vérifie ta connexion et les clés Supabase.');
    if (statut !== 'SUBSCRIBED') return;
    if (!hote) {
      await new Promise(r => setTimeout(r, 1500)); // le temps de recevoir la liste des présents
      if (!s || s.ch !== ch) return;
      const presents = listerJoueurs(ch.presenceState());
      if (!presents.some(j => j.hote)) return abandon('Salon introuvable.');
      if (presents.some(j => j.hote && j.enCours)) return abandon('La partie a déjà commencé.');
      if (presents.length >= MAX_JOUEURS) return abandon('Le salon est plein (8 joueurs).');
    }
    await ch.track({ pseudo, hote, enCours: false });
    ecranAttente();
  });
}

function listerJoueurs(etat) {
  return Object.entries(etat).map(([cid, metas]) => ({ cid, ...metas[0] }))
    .sort((a, b) => (b.hote - a.hote) || a.pseudo.localeCompare(b.pseudo));
}

function surSync() {
  if (!s) return;
  if (s.phase === 'salon') ecranAttente();
  else if (s.phase === 'jeu') verifierRevelation();
}

/* ---------- salle d'attente ---------- */
function ecranAttente() {
  if (!s || s.phase !== 'salon') return;
  nettoyerCarte();
  const lignes = s.joueurs.map((j, i) => `<div class="joueur"><i style="background:${COULEURS[i % 8]}"></i>${echapper(j.pseudo)}${j.hote ? ' <small>hôte</small>' : ''}${j.cid === s.cid ? ' <small>toi</small>' : ''}</div>`).join('');
  app.innerHTML = `<div class="accueil">
    <div class="manche">Code du salon</div>
    <div class="code">${s.code}</div>
    <p>Donne ce code à tes amis.</p>
    <div class="joueurs">${lignes}</div>
    <div class="manche">${s.joueurs.length} / ${MAX_JOUEURS} joueurs</div>
    ${s.hote
      ? `<button class="btn" id="lancer" ${s.joueurs.length < 2 ? 'disabled' : ''}>${s.joueurs.length < 2 ? 'Il faut au moins 2 joueurs' : 'Lancer la partie →'}</button>`
      : `<div class="manche">En attente de l'hôte…</div>`}
    <button class="lien" id="quitter">← Quitter le salon</button>
  </div>`;
  document.getElementById('quitter').onclick = () => { quitter(); retourAccueil(); };
  const lancer = document.getElementById('lancer');
  if (lancer) lancer.onclick = async () => {
    lancer.disabled = true;
    await s.ch.track({ pseudo: s.pseudo, hote: true, enCours: true }); // ferme le salon aux nouveaux venus
    s.ch.send({ type: 'broadcast', event: 'start', payload: { ids: tirer(objets, MANCHES).map(o => o.id), joueurs: s.joueurs.map(j => ({ cid: j.cid, pseudo: j.pseudo })) } });
  };
}

/* ---------- partie ---------- */
function demarrer({ ids, joueurs }) {
  if (!s || s.partie) return;
  s.partie = {
    objets: ids.map(id => objets.find(o => o.id === id)),
    joueurs, manche: 0,
    reponses: Array.from({ length: MANCHES }, () => ({})), // reponses[manche][cid]
    totaux: Object.fromEntries(joueurs.map(j => [j.cid, 0])),
    revelees: new Set()
  };
  ecranManche();
}

const nomDe = cid => s.partie.joueurs.find(j => j.cid === cid)?.pseudo ?? '?';
const couleurDe = cid => COULEURS[Math.max(0, s.partie.joueurs.findIndex(j => j.cid === cid)) % 8];
const enteteMulti = (extra = '') => entete({
  manche: s.partie.manche, total: s.partie.totaux[s.cid], fait: s.partie.revelees.size,
  gauche: `<span class="manche">Salon ${s.code}</span>`, droite: extra
});

function ecranManche() {
  const p = s.partie, o = p.objets[p.manche];
  s.phase = 'jeu';
  s.ctrl?.stop();
  s.ctrl = ecranDeviner(app, o, {
    entete: enteteMulti('<span class="chrono" id="chrono">60 s</span>'),
    deadline: Date.now() + DUREE,
    onValider: g => {
      s.ch.send({ type: 'broadcast', event: 'guess', payload: { cid: s.cid, manche: p.manche, ...g } });
      s.ctrl.attente('Réponse envoyée, on attend les autres…');
    }
  });
  verifierRevelation(); // au cas où des réponses sont déjà arrivées
}

function recevoirReponse(g) {
  if (!s?.partie) return;
  s.partie.reponses[g.manche][g.cid] = g;
  if (s.phase === 'jeu') verifierRevelation();
}

/* Révélation quand tous les joueurs encore présents ont répondu */
function verifierRevelation() {
  const p = s?.partie;
  if (!p || s.phase !== 'jeu') return;
  const presents = new Set(s.joueurs.map(j => j.cid));
  const attendus = p.joueurs.filter(j => presents.has(j.cid));
  if (attendus.every(j => p.reponses[p.manche][j.cid])) ecranRevelation();
}

function ecranRevelation() {
  const p = s.partie, m = p.manche, o = p.objets[m];
  s.phase = 'revelation';
  s.ctrl?.stop();
  // résultats de tous les joueurs (pas de réponse = 0 point)
  const res = p.joueurs.map(j => ({ cid: j.cid, ...calcul(o, p.reponses[m][j.cid]) }));
  if (!p.revelees.has(m)) { res.forEach(r => (p.totaux[r.cid] += r.pts)); p.revelees.add(m); }
  const classement = [...res].sort((a, b) => b.pts - a.pts);
  const moi = res.find(r => r.cid === s.cid);
  const derniere = m === MANCHES - 1;
  const lignes = classement.map((r, i) => `<div class="rang ${r.cid === s.cid ? 'moi' : ''}"><i style="background:${couleurDe(r.cid)}"></i><span>${i + 1}. ${echapper(nomDe(r.cid))}</span><em>${r.km == null ? 'pas de réponse' : fmt(r.km) + ' km · ' + (r.ecart === 0 ? 'dans la fourchette' : fmt(r.ecart) + ' ans')}</em><b>+${fmt(r.pts)}</b></div>`).join('');
  nettoyerCarte();
  app.innerHTML = `${enteteMulti()}
  <div class="corps revele">
    <div class="carte" id="carte"></div>
    <div class="panneau">
      <div class="gros">+${fmt(moi.pts)}<small>ta manche</small></div>
      <div class="classement">${lignes}</div>
      <div class="fiche">
        <img src="${o.image}" alt="" />
        <div><h2>${o.titre}</h2><p>${o.culture}<br>${plage(o)}<br>${o.musee}</p><a href="${o.lien}" target="_blank" rel="noopener">Voir au musée ↗</a></div>
      </div>
      <div class="espace"></div>
      ${s.hote
        ? `<button class="btn" id="suite">${derniere ? 'Voir le classement →' : 'Manche suivante →'}</button>`
        : `<div class="attente-hote">En attente de l'hôte…</div>`}
    </div>
  </div>`;
  const carte = creerCarte(document.getElementById('carte'));
  const vrai = L.latLng(o.lat, o.lng);
  const points = [vrai];
  L.marker(vrai, { icon: pin('vrai') }).addTo(carte).bindTooltip('Vrai lieu', { permanent: true, direction: 'bottom', offset: [0, 10], className: 'etiquette vrai' });
  res.forEach(r => {
    if (!r.epingle) return;
    points.push(r.epingle);
    L.polyline([r.epingle, vrai], { color: couleurDe(r.cid), weight: 2, dashArray: '6 6', opacity: 0.8 }).addTo(carte);
    L.marker(r.epingle, { icon: pin('', couleurDe(r.cid)) }).addTo(carte)
      .bindTooltip(echapper(nomDe(r.cid)), { permanent: true, direction: 'top', offset: [0, -10], className: 'etiquette' });
  });
  carte.fitBounds(L.latLngBounds(points), { padding: [90, 90], maxZoom: 5, animate: false });
  const suite = document.getElementById('suite');
  if (suite) suite.onclick = () => { suite.disabled = true; s.ch.send({ type: 'broadcast', event: 'next', payload: { manche: m + 1 } }); };
}

function suivante({ manche }) {
  if (!s?.partie || manche <= s.partie.manche) return;
  s.partie.manche = manche;
  manche >= MANCHES ? ecranFin() : ecranManche();
}

function ecranFin() {
  const p = s.partie;
  s.phase = 'fin';
  nettoyerCarte();
  const classement = [...p.joueurs].sort((a, b) => p.totaux[b.cid] - p.totaux[a.cid]);
  const medailles = ['🥇', '🥈', '🥉'];
  const lignes = classement.map((j, i) => `<div class="rang ${j.cid === s.cid ? 'moi' : ''}"><i style="background:${couleurDe(j.cid)}"></i><span>${medailles[i] ?? i + 1 + '.'} ${echapper(j.pseudo)}</span><b>${fmt(p.totaux[j.cid])}</b></div>`).join('');
  app.innerHTML = `${entete({ manche: MANCHES - 1, total: p.totaux[s.cid], fait: MANCHES, gauche: `<span class="manche">Salon ${s.code}</span>` })}
  <div class="corps"><div class="fin">
    <div class="manche">Classement final</div>
    <div class="classement large">${lignes}</div>
    <button class="btn" id="fin">Retour à l'accueil →</button>
  </div></div>`;
  document.getElementById('fin').onclick = () => { quitter(); retourAccueil(); };
}
