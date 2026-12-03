import objets from './objets.json';
import pays from './pays.json';
import { HISTORIQUES, PAYS_ACTUELS, PLAGE_DEFAUT } from './noms.js';
import { t, getLang, nomPays } from './i18n.js';
import { supabaseDispo } from './supa.js';

export { objets };
export const MANCHES = 5;
export const COULEURS = ['#2B7A68', '#C9962B', '#3F6F8C', '#B4532A', '#7A4E7E', '#5E7F4A', '#B86A8A', '#232019'];

export const echapper = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = n => Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ');
export const annee = y => (y < 0 ? t('av_jc', { n: -y }) : `${y}`);
export const plage = o => (o.annee_debut === o.annee_fin ? annee(o.annee_debut) : `${annee(o.annee_debut)} ${t('a')} ${annee(o.annee_fin)}`);
export const tirer = (tab, n) => [...tab].sort(() => Math.random() - 0.5).slice(0, n);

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
/* score dégressif (comme GeoGuessr) : 5000 si exact, et ça chute vite quand on s'éloigne */
export const ECHELLE_KM = 1500, ECHELLE_ANS = 150;
export const pointsLieu = km => Math.round(5000 * Math.exp(-km / ECHELLE_KM));
export const pointsEpoque = ec => Math.round(5000 * Math.exp(-ec / ECHELLE_ANS));

/* Calcule le résultat d'une réponse g = { lat, lng, annee } (lat null = pas d'épingle) */
export function calcul(o, g) {
  if (!g || g.lat == null) return { epingle: null, annee: g?.annee ?? null, km: null, ecart: null, ptsLieu: 0, ptsEpoque: 0, pts: 0 };
  const km = distanceKm(g, o), ecart = ecartAnnees(g.annee, o);
  const ptsLieu = pointsLieu(km), ptsEpoque = pointsEpoque(ecart);
  return { epingle: { lat: g.lat, lng: g.lng }, annee: g.annee, km, ecart, ptsLieu, ptsEpoque, pts: ptsLieu + ptsEpoque };
}

/* ---------- composants d'interface ---------- */
export function fenetre(titre, contenu, { cls = '', id = '' } = {}) {
  return `<section class="fen ${cls}" ${id ? `id="${id}"` : ''}><header class="fen-titre"><i class="case"></i><b class="raies"></b><span>${titre}</span><b class="raies"></b></header><div class="fen-corps">${contenu}</div></section>`;
}

/* images mises de côté : liste d'identifiants gardée dans le navigateur seulement (localStorage) */
export const lireCotes = () => { try { return JSON.parse(localStorage.getItem('cotes') || '[]'); } catch { return []; } };
export const estCote = id => lireCotes().includes(id);
export function basculerCote(id) {
  const l = lireCotes(), i = l.indexOf(id);
  if (i >= 0) l.splice(i, 1); else l.push(id);
  try { localStorage.setItem('cotes', JSON.stringify(l)); } catch {}
  return i < 0; // true = maintenant mis de côté
}
export const boutonCote = o => `<button type="button" class="cote ${estCote(o.id) ? 'oui' : ''}" data-cote="${echapper(o.id)}">${t(estCote(o.id) ? 'cote_oui' : 'cote_non')}</button>`;

/* photo en noir et blanc tramé */
export const photo = (src, cls = '') => `<div class="photo ${cls}"><img src="${src}" alt="" draggable="false" /></div>`;

/* barre de menu : gauche / droite = html en plus */
export function barre({ gauche = '', droite = '' } = {}) {
  return `<header class="menu"><nav class="menu-g">
    <a data-nav="accueil" class="logo">STRATES</a>
    <a data-nav="solo">${t('menu.jouer')}</a>
    <a data-nav="salon">${t('menu.salon')}</a>
    ${supabaseDispo() ? `<a data-nav="classement">${t('menu.classement')}</a>` : ''}
    <a data-nav="selection">${t('menu.selection')}</a>
    <a data-nav="regles">${t('menu.regles')}</a>${gauche}
  </nav><div class="menu-d">${droite}<button class="langue" data-nav="langue" title="Langue / Language">${getLang() === 'fr' ? 'EN' : 'FR'}</button></div></header>`;
}
export const dateCourte = () => new Date().toLocaleDateString(getLang() === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
export const statut = ({ manche, nb = MANCHES, total }) =>
  `<span class="date">${dateCourte()}</span><b class="pts">${fmt(total)} ${t('pts')}</b><span>${t('manche_n', { n: Math.min(manche + 1, nb), nb })}</span>`;

/* ---------- coupe de terrain (frise d'époque) ---------- */
export const COUCHES = [
  { id: 'contemp', debut: 1800, fin: 2000 },
  { id: 'moderne', debut: 1500, fin: 1800 },
  { id: 'moyen', debut: 1000, fin: 1500 },
  { id: 'haut', debut: 500, fin: 1000 },
  { id: 'antique', debut: -500, fin: 500 },
  { id: 'fer', debut: -1200, fin: -500 },
  { id: 'bronze', debut: -3000, fin: -1200 }
]; // de la plus récente (en haut) à la plus ancienne (en bas)
export const coupeHtml = (interactif = true) => `<div class="coupe" id="coupe" ${interactif ? 'tabindex="0" role="slider" aria-valuemin="-3000" aria-valuemax="2000" aria-valuenow="0"' : ''}>
  ${COUCHES.map(c => `<div class="couche"><div class="nom"><b>${t('couche.' + c.id)}</b><small>${c.debut} / ${c.fin}</small></div><div class="hachure h-${c.id}"></div></div>`).join('')}
  ${interactif ? '<div class="rail"><div class="cadre-annee" id="cadre"><span id="annee">0</span></div></div>' : ''}
</div>`;
/* année -> position 0..1 (0 = bord récent) et inversement */
export function anneeVersPos(y) {
  const i = Math.max(0, COUCHES.findIndex(c => y >= c.debut));
  const c = COUCHES[i];
  return (i + Math.min(1, Math.max(0, (c.fin - y) / (c.fin - c.debut)))) / COUCHES.length;
}
export function posVersAnnee(p) {
  const x = Math.min(0.99999, Math.max(0, p)) * COUCHES.length, i = Math.floor(x), c = COUCHES[i];
  return Math.round(c.fin - (x - i) * (c.fin - c.debut));
}

/* règle graduée -3000 à 2000 : plage vraie en orange, réponse du joueur en marque noire */
const posAn = y => ((Math.min(2000, Math.max(-3000, y)) + 3000) / 5000) * 100;
export function regle(o, reponse) {
  const l = posAn(o.annee_debut), w = Math.max(0.8, posAn(o.annee_fin) - l);
  return `<div class="regle"><div class="axe"></div>
    <div class="plage-vraie" style="left:${l}%;width:${w}%"></div>
    ${reponse != null ? `<div class="marque" style="left:${posAn(reponse)}%"></div><b class="lab-marque" style="left:${posAn(reponse)}%">${annee(reponse)}</b>` : ''}
    <small class="g">-3000</small><small class="d">2000</small></div>`;
}


/* ---------- carte du monde (SVG fixe, projection Mercator) ---------- */
const W = 2000, H = 1173, Y0 = 775.72, R = W / (2 * Math.PI);
const merc = l => Math.log(Math.tan(Math.PI / 4 + (l * Math.PI) / 360));
export const versPct = (lat, lng) => ({ x: ((lng + 180) / 360) * 100, y: ((Y0 - R * merc(lat)) / H) * 100 });
export const depuisPct = (x, y) => {
  const m = (Y0 - (y / 100) * H) / R;
  return { lat: ((2 * Math.atan(Math.exp(m)) - Math.PI / 2) * 180) / Math.PI, lng: (x / 100) * 360 - 180 };
};
export function carre(lat, lng) {
  const { x, y } = versPct(lat, lng);
  const c = Math.min(11, Math.max(0, Math.floor((x / 100) * 12))), l = Math.min(7, Math.max(0, Math.floor((y / 100) * 8)));
  return 'ABCDEFGHIJKL'[c] + (l + 1);
}

/* tous les noms : historiques + pays actuels, chacun avec ses plages d'années */
const ENTREES_NOMS = [
  ...HISTORIQUES.map(([n, e, y, x, d, f, r]) => ({ n, e, y, x, r, pl: Array.isArray(d) ? d : [[d, f]] })),
  ...pays.map(p => ({ ...p, pl: PAYS_ACTUELS[p.n] ?? PLAGE_DEFAUT }))
];

export class Carte {
  constructor(el, { onClick = null, zoomMax = 8 } = {}) {
    this.el = el; this.onClick = onClick; this.zoomMax = zoomMax;
    this.z = 1; this.tx = 0; this.ty = 0; this.W0 = 1; this.H0 = 1; this.vw = 1; this.vh = 1;
    el.classList.add('carte-vue');
    const traits = Array.from({ length: 11 }, (_, i) => `<i class="tv" style="left:${((i + 1) / 12) * 100}%"></i>`).join('')
      + Array.from({ length: 7 }, (_, i) => `<i class="th" style="top:${((i + 1) / 8) * 100}%"></i>`).join('');
    const cases = Array.from({ length: 12 }, (_, i) => `<u class="cl" style="left:${(i / 12) * 100}%;top:0">${'ABCDEFGHIJKL'[i]}</u>`).join('')
      + Array.from({ length: 8 }, (_, i) => `<u class="cl" style="left:0;top:${(i / 8) * 100}%;margin-top:14px">${i + 1}</u>`).join('');
    el.innerHTML = `<div class="monde"><img class="fond" src="${import.meta.env.BASE_URL}carte.svg" alt="" draggable="false" />${traits}${cases}
      <svg class="traits" viewBox="0 0 100 100" preserveAspectRatio="none"></svg><div class="noms"></div><div class="pions"></div></div>
      <div class="zoom"><button type="button" data-z="1" aria-label="+">+</button><button type="button" data-z="-1" aria-label="-">&minus;</button></div>
      <div class="an-carte" hidden></div>`;
    this.monde = el.querySelector('.monde'); this.svg = el.querySelector('.traits'); this.pions = el.querySelector('.pions');
    this.an = 2000; // année dont on affiche les noms de lieux
    this.noms = ENTREES_NOMS.map(p => {
      const { x, y } = versPct(p.y, p.x), d = document.createElement('div');
      d.className = 'nom-pays'; d.style.left = x + '%'; d.style.top = y + '%'; d.dataset.r = p.r;
      d.innerHTML = `<span>${echapper(nomPays(p))}</span>`;
      d.plages = p.pl;
      el.querySelector('.noms').appendChild(d);
      return d;
    });
    this.legendeAn = el.querySelector('.an-carte');
    el.querySelectorAll('.zoom button').forEach(b => {
      b.onpointerdown = e => e.stopPropagation();
      b.onpointerup = e => e.stopPropagation();
      b.onclick = () => this.zoomer(+b.dataset.z > 0 ? 1.6 : 1 / 1.6);
    });
    this.brancher();
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(el);
    this.layout();
    this.centrer(30, 20, 1);
  }
  layout() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    const s0 = Math.max(w / W, h / H);
    this.W0 = W * s0; this.H0 = H * s0; this.vw = w; this.vh = h;
    this.monde.style.width = this.W0 + 'px'; this.monde.style.height = this.H0 + 'px';
    this.appliquer();
  }
  appliquer() {
    const z = this.z;
    this.tx = Math.min(0, Math.max(this.vw - this.W0 * z, this.tx));
    this.ty = Math.min(0, Math.max(this.vh - this.H0 * z, this.ty));
    this.monde.style.transform = `translate(${this.tx}px,${this.ty}px) scale(${z})`;
    this.monde.style.setProperty('--inv', 1 / z);
    const zl = Math.log2((this.W0 * z) / 256), max = zl < 3 ? 2 : zl < 4 ? 4 : zl < 5 ? 6 : 99;
    const an = this.an;
    this.noms.forEach(n => (n.hidden = +n.dataset.r > max || !n.plages.some(([d, f]) => an >= d && an <= f)));
  }
  /* change l'époque des noms de lieux (année du curseur « quand ») */
  definirAnnee(an) {
    this.an = an;
    this.legendeAn.textContent = t('noms_en', { n: annee(an) });
    this.legendeAn.hidden = false;
    this.appliquer();
  }
  centrer(lat, lng, z = this.z) {
    const { x, y } = versPct(lat, lng);
    this.z = z;
    this.tx = this.vw / 2 - (x / 100) * this.W0 * z; this.ty = this.vh / 2 - (y / 100) * this.H0 * z;
    this.appliquer();
  }
  zoomer(f, px = this.vw / 2, py = this.vh / 2) {
    const z2 = Math.min(this.zoomMax, Math.max(1, this.z * f));
    this.tx = px - ((px - this.tx) * z2) / this.z; this.ty = py - ((py - this.ty) * z2) / this.z;
    this.z = z2; this.appliquer();
  }
  brancher() {
    const pts = new Map();
    let dep = null, pinch = null, aPince = false;
    const centre = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
    this.el.onpointerdown = e => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { this.el.setPointerCapture(e.pointerId); } catch {}
      if (pts.size === 1) { dep = { x: e.clientX, y: e.clientY, tx: this.tx, ty: this.ty, bouge: false }; aPince = false; }
      else if (pts.size === 2) { aPince = true; dep = null; pinch = centre(); }
    };
    this.el.onpointermove = e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size >= 2 && pinch) {
        const c = centre(), r = this.el.getBoundingClientRect();
        this.tx += c.x - pinch.x; this.ty += c.y - pinch.y;
        this.zoomer(c.d / pinch.d, c.x - r.left, c.y - r.top);
        pinch = c; return;
      }
      if (!dep) return;
      const dx = e.clientX - dep.x, dy = e.clientY - dep.y;
      if (!dep.bouge && Math.hypot(dx, dy) < 5) return;
      dep.bouge = true; this.tx = dep.tx + dx; this.ty = dep.ty + dy; this.appliquer();
    };
    this.el.onpointerup = e => {
      pts.delete(e.pointerId);
      if (pts.size === 1) { const [p] = [...pts.values()]; dep = { x: p.x, y: p.y, tx: this.tx, ty: this.ty, bouge: true }; pinch = null; return; }
      if (pts.size) return;
      const d = dep; dep = null; pinch = null;
      if (aPince) { aPince = false; return; }
      if (!d || d.bouge || !this.onClick) return;
      const r = this.el.getBoundingClientRect();
      const x = ((e.clientX - r.left - this.el.clientLeft - this.tx) / (this.W0 * this.z)) * 100;
      const y = ((e.clientY - r.top - this.el.clientTop - this.ty) / (this.H0 * this.z)) * 100;
      if (x < 0 || x > 100 || y < 0 || y > 100) return;
      this.onClick(depuisPct(x, y));
    };
    this.el.onpointercancel = e => { pts.delete(e.pointerId); if (!pts.size) { dep = null; pinch = null; } };
    this.el.onwheel = e => {
      e.preventDefault();
      const r = this.el.getBoundingClientRect();
      this.zoomer(e.deltaY < 0 ? 1.25 : 0.8, e.clientX - r.left, e.clientY - r.top);
    };
  }
  /* pose du html à une position, en gardant sa taille constante quand on zoome */
  ancrer(x, y, html, cls = '') {
    const d = document.createElement('div');
    d.className = 'ancre ' + cls; d.style.left = x + '%'; d.style.top = y + '%';
    d.innerHTML = `<div class="inv">${html}</div>`;
    this.pions.appendChild(d);
    return d;
  }
  pion(lat, lng, html, cls = '') { const { x, y } = versPct(lat, lng); return this.ancrer(x, y, html, cls); }
  /* piquet du joueur : disque numéroté sur un piquet */
  piquet(lat, lng, texte, { couleur = '', etiquette = '' } = {}) {
    return this.pion(lat, lng, `<div class="piquet"><b ${couleur ? `style="background:${couleur}"` : ''}>${texte}</b></div>${etiquette ? `<span class="etiq">${etiquette}</span>` : ''}`);
  }
  /* vrai lieu : cercle noir, point orange, tampon ICI */
  vrai(lat, lng) {
    return this.pion(lat, lng, `<div class="vrai"><i></i></div><span class="tampon-ici">${t('ici')}</span>`);
  }
  ligne(a, b, couleur = '#232019') {
    const p = versPct(a.lat, a.lng), q = versPct(b.lat, b.lng);
    this.svg.insertAdjacentHTML('beforeend', `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${couleur}" stroke-linecap="round" vector-effect="non-scaling-stroke" />`);
  }
  distance(a, b, km) {
    const p = versPct(a.lat, a.lng), q = versPct(b.lat, b.lng);
    this.ancrer((p.x + q.x) / 2, (p.y + q.y) / 2, `<span class="dist">${fmt(km)} km</span>`);
  }
  cadrer(points, marge = 80) {
    const ps = points.map(p => versPct(p.lat, p.lng));
    const x0 = Math.min(...ps.map(p => p.x)), x1 = Math.max(...ps.map(p => p.x));
    const y0 = Math.min(...ps.map(p => p.y)), y1 = Math.max(...ps.map(p => p.y));
    const bw = ((x1 - x0) / 100) * this.W0, bh = ((y1 - y0) / 100) * this.H0;
    const z = Math.min(5, Math.max(1, Math.min((this.vw - 2 * marge) / Math.max(bw, 1), (this.vh - 2 * marge) / Math.max(bh, 1))));
    const c = depuisPct((x0 + x1) / 2, (y0 + y1) / 2);
    this.centrer(c.lat, c.lng, z);
  }
  detruire() { this.ro.disconnect(); }
}

let carteActive = null;
export function nettoyerCarte() { if (carteActive) { carteActive.detruire(); carteActive = null; } }
export function creerCarte(el, opts) {
  nettoyerCarte();
  carteActive = new Carte(el, opts);
  return carteActive;
}
