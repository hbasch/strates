import { boutonCote, annee, creerCarte, fenetre, photo, coupeHtml, anneeVersPos, posVersAnnee, carre } from './outils.js';
import { t, tr } from './i18n.js';

/*
 Écran « deviner » commun au solo et au salon.
 opts : { entete: html, numero, deadline?: timestamp ms, onValider(g) } avec g = { lat, lng, annee } (lat null si pas d'épingle)
 Renvoie { forcer(), attente(msg), stop() }
*/
export function ecranDeviner(app, o, opts) {
  const x = tr(o);
  let epingle = null, fini = false, minuteur = null, pion = null;
  const n = (opts.numero ?? 0) + 1;
  app.innerHTML = `${opts.entete}
  <main class="scene jeu">
    ${fenetre('OBJET.PIC', `
      <div class="ligne-haut"><b class="petit-titre">${t('planche')} ${n}</b></div>
      <div class="photo-zone" id="photo-zone"><span class="chargement">${t('chargement_photo')}</span>${photo(o.image, 'grande')}</div>
      <div class="matiere"><span>${t('materiau')}</span><b>${x.materiau}</b></div>
      <p class="aide">${t('aide_photo')}</p>
      ${boutonCote(o)}`, { cls: 'f-objet' })}
    ${fenetre('CARTE.MAP', `
      <div class="ligne-haut"><b class="gros-titre">${t('ou')}</b><span>${t('piquet_carre')} <b id="carre">&ndash;</b></span></div>
      <div class="carte" id="carte"></div>
      <p class="aide">${t('aide_carte')}</p>`, { cls: 'f-carte' })}
    ${fenetre('COUPE.DIG', `
      <b class="gros-titre">${t('quand')}</b>
      ${coupeHtml(true)}
      <button class="btn" id="valider" disabled>${t('valider')}</button>`, { cls: 'f-coupe' })}
  </main>`;

  /* photo : chargement + agrandissement au clic */
  const zone = document.getElementById('photo-zone'), img = zone.querySelector('img');
  img.onload = () => zone.querySelector('.chargement')?.remove();
  img.onerror = () => { const c = zone.querySelector('.chargement'); if (c) c.textContent = t('photo_erreur'); };
  zone.onclick = () => {
    const fond = document.createElement('div');
    fond.className = 'agrandi';
    fond.innerHTML = photo(o.image, 'immense');
    fond.onclick = () => fond.remove();
    document.body.appendChild(fond);
  };

  /* coupe : année choisie en cliquant / glissant / avec le clavier */
  const coupe = document.getElementById('coupe'), cadre = document.getElementById('cadre'), lbl = document.getElementById('annee');
  const bouton = document.getElementById('valider');
  let an = 0, carte = null;
  const maj = () => {
    carte?.definirAnnee(an); // les noms de lieux de la carte suivent l'année choisie
    lbl.textContent = annee(an);
    cadre.style.setProperty('--p', anneeVersPos(an));
    coupe.setAttribute('aria-valuenow', an);
  };
  const horizontale = () => getComputedStyle(coupe).flexDirection === 'row-reverse';
  const depuisPointeur = e => {
    if (fini) return;
    const r = coupe.getBoundingClientRect();
    const p = horizontale() ? 1 - (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    an = posVersAnnee(p); maj();
  };
  let tire = false;
  coupe.onpointerdown = e => { tire = true; coupe.setPointerCapture(e.pointerId); coupe.focus(); depuisPointeur(e); };
  coupe.onpointermove = e => { if (tire) depuisPointeur(e); };
  coupe.onpointerup = coupe.onpointercancel = () => (tire = false);
  coupe.onkeydown = e => {
    const pas = e.shiftKey ? 100 : 10;
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (!d || fini) return;
    e.preventDefault();
    an = Math.max(-3000, Math.min(2000, an + d * pas)); maj();
  };
  maj();

  /* carte : un clic pose le piquet */
  carte = creerCarte(document.getElementById('carte'), {
    onClick: ({ lat, lng }) => {
      if (fini) return;
      epingle = { lat, lng };
      pion?.remove();
      pion = carte.piquet(lat, lng, n);
      document.getElementById('carre').textContent = carre(lat, lng);
      bouton.disabled = false;
    }
  });

  carte.definirAnnee(an);

  const envoyer = () => {
    if (fini) return;
    fini = true;
    bouton.disabled = true;
    opts.onValider({ lat: epingle?.lat ?? null, lng: epingle?.lng ?? null, annee: an });
  };
  bouton.onclick = () => { if (epingle) envoyer(); };

  if (opts.deadline) {
    const chrono = document.getElementById('chrono');
    const tic = () => {
      const reste = Math.max(0, Math.ceil((opts.deadline - Date.now()) / 1000));
      if (chrono) { chrono.textContent = reste + ' s'; chrono.classList.toggle('urgent', reste <= 10); }
      if (reste <= 0) { clearInterval(minuteur); envoyer(); }
    };
    minuteur = setInterval(tic, 250); tic();
  }
  return {
    forcer: envoyer,
    attente(msg) { bouton.textContent = msg; bouton.classList.add('attente'); },
    stop() { clearInterval(minuteur); }
  };
}
