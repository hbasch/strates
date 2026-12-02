import { getClient } from './supa.js';
import { fmt, nettoyerCarte } from './outils.js';

const echapper = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const aujourdhui = () => new Date().toISOString().slice(0, 10); // jour UTC, comme la base

/* Publie un score, renvoie l'id de la ligne (ou null si échec) */
export async function publierScore(pseudo, score) {
  const { data, error } = await getClient().from('scores').insert({ pseudo, score: Math.round(score) }).select('id').single();
  return error ? null : data.id;
}

/* Écran classement : onglets « Aujourd'hui » / « Tous les temps », top 50.
   opts : { surligner: id, bouton: libellé, retour: fonction } */
export function ecranClassement(app, opts) {
  nettoyerCarte();
  let onglet = 'jour';
  const dessiner = async () => {
    app.innerHTML = `<div class="accueil large">
      <div class="logo grand">CLASSEMENT</div>
      <div class="onglets"><button class="${onglet === 'jour' ? 'actif' : ''}" data-o="jour">Aujourd'hui</button><button class="${onglet === 'tout' ? 'actif' : ''}" data-o="tout">Tous les temps</button></div>
      <div class="liste" id="liste"><p>Chargement…</p></div>
      <button class="btn" id="retour">${opts.bouton || '← Retour'}</button>
    </div>`;
    app.querySelectorAll('.onglets button').forEach(b => (b.onclick = () => { onglet = b.dataset.o; dessiner(); }));
    document.getElementById('retour').onclick = opts.retour;
    let q = getClient().from('scores').select('id,pseudo,score').order('score', { ascending: false }).limit(50);
    if (onglet === 'jour') q = q.eq('jour', aujourdhui());
    const { data, error } = await q;
    const liste = document.getElementById('liste');
    if (!liste) return;
    if (error) { liste.innerHTML = '<p>Impossible de charger le classement.</p>'; return; }
    if (!data.length) { liste.innerHTML = '<p>Aucun score pour l\'instant. Sois le premier !</p>'; return; }
    const med = ['🥇', '🥈', '🥉'];
    liste.innerHTML = data.map((r, i) => `<div class="rang ${r.id === opts.surligner ? 'moi' : ''}"><span>${med[i] ?? i + 1 + '.'} ${echapper(r.pseudo)}</span><b>${fmt(r.score)}</b></div>`).join('');
  };
  dessiner();
}
