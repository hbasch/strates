import 'leaflet/dist/leaflet.css';
import './style.css';
import { objets, MANCHES, fmt, annee, plage, tirerNouveaux, entete, calcul, creerCarte, nettoyerCarte, pin, L } from './outils.js';
import { ecranDeviner } from './jeu.js';
import { ecranSalonAccueil } from './multi.js';
import { supabaseDispo } from './supa.js';
import { publierScore, ecranClassement } from './classement.js';

const app = document.getElementById('app');
let partie; // { objets, manche, total, resultats }

/* ---------- accueil ---------- */
function accueil() {
  nettoyerCarte();
  app.innerHTML = `<div class="accueil">
    <div class="logo grand">STRATES</div>
    <p>Un objet de musée, une photo. Où et quand a-t-il été fabriqué ?</p>
    <button class="btn" id="solo">Partie solo →</button>
    <button class="btn second" id="salon">Salon entre amis →</button>
    ${supabaseDispo() ? '<button class="btn second" id="classement">Classement du jour →</button>' : ''}
  </div>`;
  document.getElementById('solo').onclick = nouvellePartie;
  document.getElementById('salon').onclick = () => ecranSalonAccueil(app, accueil);
  const bc = document.getElementById('classement');
  if (bc) bc.onclick = () => ecranClassement(app, { retour: accueil });
}

/* ---------- solo ---------- */
function enteteSolo() {
  return entete({ manche: partie.manche, total: partie.total, fait: partie.resultats.length });
}
function nouvellePartie() {
  partie = { objets: tirerNouveaux(objets, MANCHES), manche: 0, total: 0, resultats: [] };
  ecranManche();
}
function ecranManche() {
  const o = partie.objets[partie.manche];
  ecranDeviner(app, o, {
    entete: enteteSolo(),
    onValider: g => {
      const r = calcul(o, g);
      partie.resultats.push(r); partie.total += r.pts;
      ecranRevelation(o, r);
    }
  });
}
function ecranRevelation(o, r) {
  nettoyerCarte();
  const derniere = partie.manche === MANCHES - 1;
  app.innerHTML = `${enteteSolo()}
  <div class="corps revele">
    <div class="carte" id="carte"></div>
    <div class="panneau">
      <div class="gros">+${fmt(r.pts)}<small>sur 10 000</small></div>
      <div class="deux">
        <div class="stat"><small>Lieu</small><div class="chiffre">${fmt(r.ptsLieu)}</div><span>${fmt(r.km)} km d'écart</span></div>
        <div class="stat"><small>Époque</small><div class="chiffre">${fmt(r.ptsEpoque)}</div><span>${r.ecart === 0 ? 'dans la fourchette' : fmt(r.ecart) + ' ans d\'écart'}</span></div>
      </div>
      <div class="fiche">
        <img src="${o.image}" alt="" />
        <div><h2>${o.titre}</h2><p>${o.culture}<br>${o.pays}<br>${plage(o)}<br>Ta réponse : ${annee(r.annee)}<br>${o.musee}</p><a href="${o.lien}" target="_blank" rel="noopener">Voir au musée ↗</a></div>
      </div>
      <div class="espace"></div>
      <button class="btn" id="suite">${derniere ? 'Voir mon score →' : 'Manche suivante →'}</button>
    </div>
  </div>`;
  const carte = creerCarte(document.getElementById('carte'));
  const vrai = L.latLng(o.lat, o.lng);
  L.marker(r.epingle, { icon: pin('toi') }).addTo(carte).bindTooltip('Ton épingle', { permanent: true, direction: 'top', offset: [0, -10], className: 'etiquette' });
  L.marker(vrai, { icon: pin('vrai') }).addTo(carte).bindTooltip('Vrai lieu', { permanent: true, direction: 'bottom', offset: [0, 10], className: 'etiquette vrai' });
  L.polyline([r.epingle, vrai], { color: '#F2EFEA', weight: 2, dashArray: '6 6' }).addTo(carte);
  carte.fitBounds(L.latLngBounds([r.epingle, vrai]), { padding: [90, 90], maxZoom: 5, animate: false });
  document.getElementById('suite').onclick = () => {
    partie.manche++;
    derniere ? ecranFin() : ecranManche();
  };
}
function ecranFin() {
  nettoyerCarte();
  const lignes = partie.objets.map((o, i) => `<div><span>${i + 1}. ${o.titre}</span><b>${fmt(partie.resultats[i].pts)}</b></div>`).join('');
  const peutPublier = supabaseDispo();
  app.innerHTML = `${enteteSolo()}
  <div class="corps"><div class="fin">
    <div class="manche">Partie terminée</div>
    <div class="gros">${fmt(partie.total)}</div>
    <div class="manche">sur 50 000</div>
    <div class="recap">${lignes}</div>
    ${peutPublier ? '<input id="pseudo" class="champ" maxlength="14" placeholder="Ton pseudo" />' : ''}
    <button class="btn" id="principal">${peutPublier ? 'Publier mon score →' : 'Rejouer →'}</button>
    ${peutPublier ? '<button class="lien" id="rejouer">Rejouer sans publier</button><div class="erreur" id="erreur"></div>' : ''}
  </div></div>`;
  if (!peutPublier) { document.getElementById('principal').onclick = accueil; return; }
  const champ = document.getElementById('pseudo');
  champ.value = localStorage.getItem('pseudo') || '';
  document.getElementById('rejouer').onclick = accueil;
  const bouton = document.getElementById('principal');
  bouton.onclick = async () => {
    const pseudo = champ.value.trim();
    if (!pseudo) { document.getElementById('erreur').textContent = 'Choisis un pseudo.'; return; }
    localStorage.setItem('pseudo', pseudo);
    bouton.disabled = true; bouton.textContent = 'Envoi…';
    const id = await publierScore(pseudo, partie.total);
    if (id === null) { bouton.disabled = false; bouton.textContent = 'Publier mon score →'; document.getElementById('erreur').textContent = 'Envoi impossible, réessaie.'; return; }
    ecranClassement(app, { surligner: id, bouton: 'Rejouer →', retour: accueil });
  };
}

accueil();
