import { getClient, supabaseDispo } from './supa.js';
import { boutonCote, objets, COULEURS, fmt, plage, tirerNouveaux, barre, statut, fenetre, photo, calcul, creerCarte, nettoyerCarte, echapper, regle } from './outils.js';
import { ecranDeviner } from './jeu.js';
import { t, tr } from './i18n.js';

const DUREE_TEST = Number(import.meta.env.VITE_DUREE_MANCHE) || 0; // pour les tests : impose la durée d'une manche
const MAX_JOUEURS = 8;
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans I ni O (pas de confusion avec 1 et 0)

let sb = null;
let app, retourAccueil;
let s = null; // état du salon en cours
let reglages = { manches: 5, duree: 60 }; // choisis par l'hôte

const idClient = () => {
  let id = sessionStorage.getItem('cid');
  if (!id) { id = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('cid', id); }
  return id;
};
const codeAleatoire = () => Array.from({ length: 5 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join('');
const barreSalon = (extra = {}) => barre({ droite: s ? `<span>${t('salon_n', { code: s.code })}</span>` + (extra.droite || '') : '', gauche: extra.gauche || '' });

/* ---------- accueil du salon ---------- */
export function ecranSalonAccueil(appEl, retour, codeInitial = '') {
  app = appEl; retourAccueil = retour;
  quitterSalon();
  nettoyerCarte();
  if (!supabaseDispo()) {
    app.innerHTML = `${barre()}<main class="scene centre-scene">${fenetre(t('salon_titre'), `<p>${t('salon_besoin')}</p><button class="btn second" id="retour">${t('retour')}</button>`, { cls: 'f-salon' })}</main>`;
    document.getElementById('retour').onclick = retour;
    return;
  }
  sb ??= getClient();
  const pseudo = localStorage.getItem('pseudo') || '';
  app.innerHTML = `${barre()}
  <main class="scene centre-scene">${fenetre(t('salon_titre'), `
    <p class="intro">${t('salon_accueil_txt')}</p>
    <input id="pseudo" class="champ" maxlength="14" placeholder="${t('pseudo')}" value="${echapper(pseudo)}" />
    <button class="btn" id="creer">${t('creer_salon')}</button>
    <div class="ou">${t('ou_mot')}</div>
    <div class="rejoindre"><input id="code" class="champ code-champ" maxlength="5" placeholder="${t('code')}" value="${echapper(codeInitial)}" /><button class="btn second" id="rejoindre">${t('rejoindre')}</button></div>
    <div class="erreur" id="erreur"></div>
    <button class="lien" id="retour">${t('retour')}</button>`, { cls: 'f-salon' })}</main>`;
  const erreur = m => (document.getElementById('erreur').textContent = m);
  const lirePseudo = () => {
    const p = document.getElementById('pseudo').value.trim();
    if (!p) { erreur(t('choisis_pseudo')); return null; }
    localStorage.setItem('pseudo', p);
    return p;
  };
  document.getElementById('retour').onclick = retour;
  document.getElementById('creer').onclick = () => { const p = lirePseudo(); if (p) joindre(codeAleatoire(), p, true); };
  document.getElementById('rejoindre').onclick = () => {
    const p = lirePseudo(); if (!p) return;
    const c = document.getElementById('code').value.trim().toUpperCase();
    if (c.length !== 5) return erreur(t('code_5'));
    joindre(c, p, false);
  };
}

/* ---------- connexion au salon ---------- */
export function quitterSalon() {
  if (s) { s.ctrl?.stop(); sb?.removeChannel(s.ch); s = null; }
}

async function joindre(code, pseudo, hote) {
  const msg = m => { const e = document.getElementById('erreur'); if (e) e.textContent = m; };
  msg(t('connexion'));
  const cid = idClient();
  const ch = sb.channel('salon-' + code, { config: { broadcast: { self: true }, presence: { key: cid } } });
  s = { code, cid, pseudo, hote, ch, joueurs: [], partie: null, ctrl: null, phase: 'salon' };
  ch.on('presence', { event: 'sync' }, () => { s.joueurs = listerJoueurs(ch.presenceState()); surSync(); });
  ch.on('broadcast', { event: 'start' }, ({ payload }) => demarrer(payload));
  ch.on('broadcast', { event: 'guess' }, ({ payload }) => recevoirReponse(payload));
  ch.on('broadcast', { event: 'next' }, ({ payload }) => suivante(payload));

  const abandon = m => { quitterSalon(); ecranSalonAccueil(app, retourAccueil); document.getElementById('erreur').textContent = m; };
  ch.subscribe(async statutCanal => {
    if (statutCanal === 'CHANNEL_ERROR' || statutCanal === 'TIMED_OUT') return abandon(t('conn_impossible'));
    if (statutCanal !== 'SUBSCRIBED') return;
    if (!hote) {
      await new Promise(r => setTimeout(r, 1500)); // le temps de recevoir la liste des présents
      if (!s || s.ch !== ch) return;
      const presents = listerJoueurs(ch.presenceState());
      if (!presents.some(j => j.hote)) return abandon(t('salon_introuvable'));
      if (presents.some(j => j.hote && j.enCours)) return abandon(t('deja_commence'));
      if (presents.length >= MAX_JOUEURS) return abandon(t('salon_plein'));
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
  else if (s.phase === 'jeu') { majPastilles(); verifierRevelation(); }
}

/* ---------- salle d'attente ---------- */
const segment = (nom, valeurs, courante, suffixe = '') =>
  `<div class="segment" data-reglage="${nom}">${valeurs.map(v => `<button class="${v === courante ? 'actif' : ''}" data-v="${v}">${v}${suffixe}</button>`).join('')}</div>`;

function ecranAttente() {
  if (!s || s.phase !== 'salon') return;
  nettoyerCarte();
  const lignes = s.joueurs.map((j, i) => `<div class="joueur"><i style="background:${COULEURS[i % 8]}"></i><b>${echapper(j.pseudo)}${j.cid === s.cid ? ` (${t('toi')})` : ''}</b>${j.hote ? `<span class="badge">${t('hote')}</span>` : ''}<span class="gris">${t('pret')}</span></div>`).join('');
  const vide = s.joueurs.length < MAX_JOUEURS ? `<div class="joueur vide">${t('attente_joueurs')}</div>` : '';
  const cases = s.code.split('').map(c => `<span class="lettre">${c}</span>`).join('');
  app.innerHTML = `${barreSalon()}
  <main class="scene centre-scene">${fenetre(t('salon_titre'), `
    <div class="code-ligne"><div class="cases">${cases}</div>
      <div class="copier"><button class="btn second" id="copier-lien">${t('copier_lien')}</button><small class="gris">${t('lien_sous')}</small></div></div>
    <b class="petit-titre">${t('joueurs').toUpperCase()} · ${s.joueurs.length} / ${MAX_JOUEURS}</b>
    <div class="joueurs">${lignes}${vide}</div>
    ${s.hote ? `<div class="reglages"><div><small class="gris">${t('manches')}</small>${segment('manches', [3, 5, 10], reglages.manches)}</div>
      <div><small class="gris">${t('chrono_manche')}</small>${segment('duree', [30, 60, 90], reglages.duree, ' s')}</div></div>` : ''}
    <div class="espace"></div>
    ${s.hote
      ? `<button class="btn grand" id="lancer" ${s.joueurs.length < 2 ? 'disabled' : ''}>${s.joueurs.length < 2 ? t('il_faut_2') : t('lancer')}</button>`
      : `<div class="attente-hote">${t('attente_hote')}</div>`}
    <button class="lien" id="quitter">${t('quitter_salon')}</button>`, { cls: 'f-salon' })}</main>`;
  document.getElementById('quitter').onclick = () => { quitterSalon(); retourAccueil(); };
  document.getElementById('copier-lien').onclick = async e => {
    const lien = `${location.origin}${location.pathname}?salon=${s.code}`;
    try { await navigator.clipboard.writeText(lien); e.target.textContent = t('copie'); } catch { window.prompt('', lien); }
  };
  app.querySelectorAll('.segment[data-reglage] button').forEach(b => (b.onclick = () => {
    reglages[b.parentElement.dataset.reglage] = +b.dataset.v;
    ecranAttente();
  }));
  const lancer = document.getElementById('lancer');
  if (lancer) lancer.onclick = async () => {
    lancer.disabled = true;
    await s.ch.track({ pseudo: s.pseudo, hote: true, enCours: true }); // ferme le salon aux nouveaux venus
    s.ch.send({ type: 'broadcast', event: 'start', payload: {
      ids: tirerNouveaux(objets, reglages.manches).map(o => o.id), duree: reglages.duree * 1000,
      joueurs: s.joueurs.map(j => ({ cid: j.cid, pseudo: j.pseudo }))
    } });
  };
}

/* ---------- partie ---------- */
function demarrer({ ids, joueurs, duree }) {
  if (!s || s.partie) return;
  s.partie = {
    objets: ids.map(id => objets.find(o => o.id === id)),
    joueurs, manche: 0, duree: DUREE_TEST || duree || 60000,
    reponses: ids.map(() => ({})), // reponses[manche][cid]
    totaux: Object.fromEntries(joueurs.map(j => [j.cid, 0])),
    revelees: new Set()
  };
  ecranManche();
}

const nomDe = cid => s.partie.joueurs.find(j => j.cid === cid)?.pseudo ?? '?';
const couleurDe = cid => COULEURS[Math.max(0, s.partie.joueurs.findIndex(j => j.cid === cid)) % 8];
const pastilles = () => {
  const p = s.partie;
  return `<span class="pastilles" id="pastilles">${p.joueurs.map(j => `<span class="pastille" title="${echapper(j.pseudo)}"><i style="background:${couleurDe(j.cid)}"></i>${p.reponses[p.manche][j.cid] ? '✓' : ''}</span>`).join('')}</span>`;
};
const majPastilles = () => { const e = document.getElementById('pastilles'); if (e && s?.partie) e.outerHTML = pastilles(); };
const enteteMulti = (avecChrono = false) => barreSalon({
  gauche: avecChrono ? pastilles() : '',
  droite: (avecChrono ? '<span class="chrono" id="chrono"></span>' : '') + statut({ manche: s.partie.manche, nb: s.partie.objets.length, total: s.partie.totaux[s.cid] })
});

function ecranManche() {
  const p = s.partie, o = p.objets[p.manche];
  s.phase = 'jeu';
  s.ctrl?.stop();
  s.ctrl = ecranDeviner(app, o, {
    entete: enteteMulti(true), numero: p.manche,
    deadline: Date.now() + p.duree,
    onValider: g => {
      s.ch.send({ type: 'broadcast', event: 'guess', payload: { cid: s.cid, manche: p.manche, ...g } });
      s.ctrl.attente(t('reponse_envoyee'));
    }
  });
  verifierRevelation(); // au cas où des réponses sont déjà arrivées
}

function recevoirReponse(g) {
  if (!s?.partie) return;
  s.partie.reponses[g.manche][g.cid] = g;
  if (s.phase === 'jeu') { majPastilles(); verifierRevelation(); }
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
  const p = s.partie, m = p.manche, o = p.objets[m], x = tr(o);
  s.phase = 'revelation';
  s.ctrl?.stop();
  // résultats de tous les joueurs (pas de réponse = 0 point)
  const res = p.joueurs.map(j => ({ cid: j.cid, ...calcul(o, p.reponses[m][j.cid]) }));
  if (!p.revelees.has(m)) { res.forEach(r => (p.totaux[r.cid] += r.pts)); p.revelees.add(m); }
  const classement = [...res].sort((a, b) => b.pts - a.pts);
  const moi = res.find(r => r.cid === s.cid);
  const derniere = m === p.objets.length - 1;
  const lignes = classement.map((r, i) => `<div class="joueur ${r.cid === s.cid ? 'moi' : ''}"><i style="background:${couleurDe(r.cid)}"></i><b>${i + 1}. ${echapper(nomDe(r.cid))}</b><span class="gris petit">${r.km == null ? t('pas_de_reponse') : fmt(r.km) + ' km · ' + (r.ecart === 0 ? t('dans_fourchette') : t('ans_ecart', { n: fmt(r.ecart) }))}</span><b class="pts-j">+${fmt(r.pts)}</b></div>`).join('');
  nettoyerCarte();
  app.innerHTML = `${enteteMulti()}
  <main class="scene revele">
    ${fenetre('CARTE.MAP - ' + t('resultat').toUpperCase(), '<div class="carte" id="carte"></div>', { cls: 'f-carte' })}
    ${fenetre('FICHE_' + String(m + 1).padStart(2, '0') + '.TXT', `
      <div class="fiche-tete">${photo(o.image, 'mini')}<div><h2>${x.titre}</h2><p class="gris">${x.culture} · ${x.pays}</p></div></div>
      <div class="joueurs">${lignes}</div>
      ${regle(o, moi.annee)}
      <p class="texte">${plage(o)}<br>${echapper(o.musee)} · <a href="${o.lien}" target="_blank" rel="noopener">${t('voir_musee')}</a></p>
      ${boutonCote(o)}
      <div class="espace"></div>
      <div class="tampon" style="right:26px;bottom:92px;transform:rotate(-8deg)"><b>+${fmt(moi.pts)}</b><small>${t('ta_manche').toUpperCase()}</small></div>
      ${s.hote
        ? `<button class="btn" id="suite">${derniere ? t('voir_classement_final') : t('manche_suivante')}</button>`
        : `<div class="attente-hote">${t('attente_hote')}</div>`}`, { cls: 'f-fiche' })}
  </main>`;
  const carte = creerCarte(document.getElementById('carte'));
  const vrai = { lat: o.lat, lng: o.lng }, points = [vrai];
  carte.definirAnnee(Math.round((o.annee_debut + o.annee_fin) / 2)); // noms de lieux de l'époque de l'objet
  res.forEach(r => {
    if (!r.epingle) return;
    points.push(r.epingle);
    carte.ligne(r.epingle, vrai, couleurDe(r.cid));
    carte.piquet(r.epingle.lat, r.epingle.lng, echapper(nomDe(r.cid)).slice(0, 1).toUpperCase(), { couleur: couleurDe(r.cid), etiquette: echapper(nomDe(r.cid)) });
  });
  carte.vrai(vrai.lat, vrai.lng);
  carte.cadrer(points);
  const suite = document.getElementById('suite');
  if (suite) suite.onclick = () => { suite.disabled = true; s.ch.send({ type: 'broadcast', event: 'next', payload: { manche: m + 1 } }); };
}

function suivante({ manche }) {
  if (!s?.partie || manche <= s.partie.manche) return;
  s.partie.manche = manche;
  manche >= s.partie.objets.length ? ecranFin() : ecranManche();
}

function ecranFin() {
  const p = s.partie;
  s.phase = 'fin';
  nettoyerCarte();
  const classement = [...p.joueurs].sort((a, b) => p.totaux[b.cid] - p.totaux[a.cid]);
  const max = Math.max(1, ...classement.map(j => p.totaux[j.cid]));
  const lignes = classement.map((j, i) => `<div class="rang-ligne ${j.cid === s.cid ? 'moi' : ''}"><span class="n">${i + 1}</span><span class="nom-j"><i class="pt" style="background:${couleurDe(j.cid)}"></i>${echapper(j.pseudo)}${j.cid === s.cid ? ` (${t('toi')})` : ''}</span><div class="barre-s"><i class="h" style="width:${(p.totaux[j.cid] / max) * 100}%"></i></div><b>${fmt(p.totaux[j.cid])}</b></div>`).join('');
  app.innerHTML = `${enteteMulti()}
  <main class="scene centre-scene">${fenetre(t('classement_final'), `
    <div class="liste">${lignes}</div>
    <div class="espace"></div>
    <button class="btn" id="fin">${t('retour_accueil')}</button>`, { cls: 'f-salon' })}</main>`;
  document.getElementById('fin').onclick = () => { quitterSalon(); retourAccueil(); };
}
