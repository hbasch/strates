import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './style.css';
import objets from './objets.json';
import monde from './monde.json';

const MANCHES = 5;
const app = document.getElementById('app');
let partie; // { objets, manche, total, resultats }

/* ---------- utilitaires ---------- */
const fmt = n => Math.round(n).toLocaleString('fr-FR').replace(/ /g, ' ');
const annee = y => (y < 0 ? `${-y} av. J.-C.` : `${y}`);
const plage = o => (o.annee_debut === o.annee_fin ? annee(o.annee_debut) : `${annee(o.annee_debut)} à ${annee(o.annee_fin)}`);
const tirer = (tab, n) => [...tab].sort(() => Math.random() - 0.5).slice(0, n);

function distanceKm(a, b) {
  const R = 6371, r = x => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function ecartAnnees(y, o) {
  if (y < o.annee_debut) return o.annee_debut - y;
  if (y > o.annee_fin) return y - o.annee_fin;
  return 0;
}
const pointsLieu = km => Math.max(0, 5000 - km / 2);
const pointsEpoque = ec => Math.max(0, 5000 - ec * 5);

/* ---------- structure commune ---------- */
function entete() {
  const m = Math.min(partie.manche + 1, MANCHES);
  const barres = Array.from({ length: MANCHES }, (_, i) => `<i class="${i < partie.resultats.length ? 'fait' : ''}"></i>`).join('');
  return `<div class="entete"><span class="logo">VITRINE</span><span class="manche">Manche ${m} / ${MANCHES}</span><div class="barres">${barres}</div><div class="score">${fmt(partie.total)}<small>pts</small></div></div>`;
}
let carteActive = null;
function nettoyerCarte() { if (carteActive) { carteActive.remove(); carteActive = null; } }
function creerCarte(el) {
  const c = L.map(el, { minZoom: 2, maxZoom: 8, worldCopyJump: false, zoomSnap: 0.25, attributionControl: false, maxBounds: [[-85, -180], [85, 180]], maxBoundsViscosity: 1 }).setView([25, 10], 2);
  L.geoJSON(monde, { interactive: false, style: { color: '#3A3F47', weight: 0.8, fillColor: '#1F2329', fillOpacity: 1 } }).addTo(c);
  carteActive = c;
  return c;
}
const pin = cls => L.divIcon({ className: '', html: `<div class="pin ${cls}"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] });

/* ---------- démarrage ---------- */
function nouvellePartie() {
  partie = { objets: tirer(objets, MANCHES), manche: 0, total: 0, resultats: [] };
  ecranManche();
}

/* ---------- écran : deviner ---------- */
function ecranManche() {
  nettoyerCarte();
  const o = partie.objets[partie.manche];
  let epingle = null, marqueur = null;
  app.innerHTML = `${entete()}
  <div class="corps jeu">
    <div class="panneau">
      <div class="cadre"><span class="chargement">Chargement de la photo…</span><img src="${o.image}" alt="Objet à deviner" /></div>
      <div class="matiere"><small>Matériau</small><b>${o.materiau}</b></div>
    </div>
    <div class="colonne-carte">
      <div class="carte" id="carte"><div class="conseil">Clique sur la carte pour poser ton épingle</div></div>
      <div class="bandeau">
        <div class="frise">
          <div class="haut"><span>Quand ?</span><span class="annee" id="annee">0</span></div>
          <input type="range" id="curseur" min="-3000" max="2000" step="1" value="0" />
          <div class="graduations"><span>-3000</span><span>-2000</span><span>-1000</span><span>0</span><span>1000</span><span>2000</span></div>
        </div>
        <button class="btn" id="valider" disabled>Valider →</button>
      </div>
    </div>
  </div>`;
  const img = app.querySelector('.cadre img');
  img.onload = () => app.querySelector('.chargement')?.remove();
  const curseur = document.getElementById('curseur'), lbl = document.getElementById('annee'), bouton = document.getElementById('valider');
  const maj = () => (lbl.textContent = annee(+curseur.value));
  curseur.oninput = maj; maj();

  const carte = creerCarte(document.getElementById('carte'));
  carte.on('click', e => {
    epingle = e.latlng;
    if (marqueur) marqueur.setLatLng(epingle); else marqueur = L.marker(epingle, { icon: pin('toi') }).addTo(carte);
    bouton.disabled = false;
  });
  bouton.onclick = () => {
    if (!epingle) return;
    const km = distanceKm(epingle, o);
    const an = +curseur.value, ec = ecartAnnees(an, o);
    const r = { epingle, annee: an, km, ecart: ec, ptsLieu: pointsLieu(km), ptsEpoque: pointsEpoque(ec) };
    r.pts = r.ptsLieu + r.ptsEpoque;
    partie.resultats.push(r); partie.total += r.pts;
    ecranRevelation(o, r);
  };
}

/* ---------- écran : révélation ---------- */
function ecranRevelation(o, r) {
  nettoyerCarte();
  const derniere = partie.manche === MANCHES - 1;
  app.innerHTML = `${entete()}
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
        <div><h2>${o.titre}</h2><p>${o.culture}<br>${plage(o)}<br>Ta réponse : ${annee(r.annee)}<br>${o.musee}</p><a href="${o.lien}" target="_blank" rel="noopener">Voir au musée ↗</a></div>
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
  carte.fitBounds(L.latLngBounds([r.epingle, vrai]), { padding: [90, 90], maxZoom: 5 });
  document.getElementById('suite').onclick = () => {
    partie.manche++;
    derniere ? ecranFin() : ecranManche();
  };
}

/* ---------- écran : fin de partie ---------- */
function ecranFin() {
  nettoyerCarte();
  const lignes = partie.objets.map((o, i) => `<div><span>${i + 1}. ${o.titre}</span><b>${fmt(partie.resultats[i].pts)}</b></div>`).join('');
  app.innerHTML = `${entete()}
  <div class="corps"><div class="fin">
    <div class="manche">Partie terminée</div>
    <div class="gros">${fmt(partie.total)}</div>
    <div class="manche">sur 50 000</div>
    <div class="recap">${lignes}</div>
    <button class="btn" id="rejouer">Rejouer →</button>
  </div></div>`;
  document.getElementById('rejouer').onclick = nouvellePartie;
}

nouvellePartie();
