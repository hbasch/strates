import L from 'leaflet';
import monde from './monde.json';
import objets from './objets.json';
import pays from './pays.json';

export { objets };
export const MANCHES = 5;
export const COULEURS = ['#FF9A4D', '#4DB6FF', '#7BE08A', '#FF6B8A', '#C58BFF', '#FFD84D', '#4DE0D0', '#FF8A4D'];

export const fmt = n => Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ');
export const annee = y => (y < 0 ? `${-y} av. J.-C.` : `${y}`);
export const plage = o => (o.annee_debut === o.annee_fin ? annee(o.annee_debut) : `${annee(o.annee_debut)} à ${annee(o.annee_fin)}`);
/* tire n objets pas encore vus (mémoire dans le navigateur), repart de zéro quand il n'en reste plus assez */
export function tirerNouveaux(tab, n) {
  let vus = [];
  try { vus = JSON.parse(localStorage.getItem('vus') || '[]'); } catch {}
  let dispo = tab.filter(o => !vus.includes(o.id));
  if (dispo.length < n) { vus = []; dispo = tab; }
  const choix = tirer(dispo, n);
  try { localStorage.setItem('vus', JSON.stringify([...vus, ...choix.map(o => o.id)])); } catch {}
  return choix;
}
export const tirer = (tab, n) => [...tab].sort(() => Math.random() - 0.5).slice(0, n);

export function distanceKm(a, b) {
  const R = 6371, r = x => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function ecartAnnees(y, o) {
  if (y < o.annee_debut) return o.annee_debut - y;
  if (y > o.annee_fin) return y - o.annee_fin;
  return 0;
}
export const pointsLieu = km => Math.max(0, 5000 - km / 2);
export const pointsEpoque = ec => Math.max(0, 5000 - ec * 5);

/* Calcule le résultat d'une réponse g = { lat, lng, annee } (lat null = pas d'épingle) */
export function calcul(o, g) {
  if (!g || g.lat == null) return { epingle: null, annee: g?.annee ?? null, km: null, ecart: null, ptsLieu: 0, ptsEpoque: 0, pts: 0 };
  const km = distanceKm(g, o), ecart = ecartAnnees(g.annee, o);
  const ptsLieu = pointsLieu(km), ptsEpoque = pointsEpoque(ecart);
  return { epingle: L.latLng(g.lat, g.lng), annee: g.annee, km, ecart, ptsLieu, ptsEpoque, pts: ptsLieu + ptsEpoque };
}

export function entete({ manche, total, fait, gauche = '', droite = '' }) {
  const barres = Array.from({ length: MANCHES }, (_, i) => `<i class="${i < fait ? 'fait' : ''}"></i>`).join('');
  return `<div class="entete"><span class="logo">STRATES</span>${gauche}<span class="manche">Manche ${Math.min(manche + 1, MANCHES)} / ${MANCHES}</span><div class="barres">${barres}</div>${droite}<div class="score">${fmt(total)}<small>pts</small></div></div>`;
}

/* ---------- carte ---------- */
let carteActive = null;
export function nettoyerCarte() { if (carteActive) { carteActive.remove(); carteActive = null; } }
export function creerCarte(el) {
  nettoyerCarte();
  const c = L.map(el, { minZoom: 2, maxZoom: 8, zoomSnap: 0.25, attributionControl: false, maxBounds: [[-85, -180], [85, 180]], maxBoundsViscosity: 1 }).setView([25, 10], 2);
  L.geoJSON(monde, { interactive: false, style: { color: '#3A3F47', weight: 0.8, fillColor: '#1F2329', fillOpacity: 1 } }).addTo(c);
  const noms = pays.map(p => ({ r: p.r, m: L.marker([p.y, p.x], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'nom-pays', html: `<span>${p.n}</span>`, iconSize: [0, 0] }) }) }));
  const maj = () => { const z = c.getZoom(), max = z < 3 ? 2 : z < 4 ? 4 : z < 5 ? 6 : 99; noms.forEach(n => (n.r <= max ? n.m.addTo(c) : n.m.remove())); };
  c.on('zoomend', maj); maj();
  carteActive = c;
  return c;
}
export const pin = (cls, couleur) => L.divIcon({ className: '', html: `<div class="pin ${cls}" ${couleur ? `style="background:${couleur}"` : ''}></div>`, iconSize: [20, 20], iconAnchor: [10, 10] });
export { L };
