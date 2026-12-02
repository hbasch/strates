import { L, annee, creerCarte, pin } from './outils.js';

/*
 Écran « deviner » commun au solo et au salon.
 opts : { entete: html, deadline?: timestamp ms, onValider(g) } avec g = { lat, lng, annee } (lat null si pas d'épingle)
 Renvoie { forcer(), attente(msg), stop() }
*/
export function ecranDeviner(app, o, opts) {
  let epingle = null, marqueur = null, fini = false, minuteur = null;
  app.innerHTML = `${opts.entete}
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
  img.style.cursor = 'zoom-in';
  img.onclick = () => {
    const fond = document.createElement('div');
    fond.className = 'agrandi';
    fond.innerHTML = `<img src="${o.image}" alt="" />`;
    fond.onclick = () => fond.remove();
    document.body.appendChild(fond);
  };
  const curseur = document.getElementById('curseur'), lbl = document.getElementById('annee'), bouton = document.getElementById('valider');
  const maj = () => (lbl.textContent = annee(+curseur.value));
  curseur.oninput = maj; maj();

  const carte = creerCarte(document.getElementById('carte'));
  carte.on('click', e => {
    if (fini) return;
    epingle = e.latlng;
    if (marqueur) marqueur.setLatLng(epingle); else marqueur = L.marker(epingle, { icon: pin('toi') }).addTo(carte);
    bouton.disabled = false;
  });

  const envoyer = () => {
    if (fini) return;
    fini = true;
    curseur.disabled = true; bouton.disabled = true;
    opts.onValider({ lat: epingle?.lat ?? null, lng: epingle?.lng ?? null, annee: +curseur.value });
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
