import { getClient } from './supa.js';
import { fmt, nettoyerCarte, barre, fenetre, echapper } from './outils.js';
import { t } from './i18n.js';

const aujourdhui = () => new Date().toISOString().slice(0, 10); // jour UTC, comme la base

/* Publie un score, renvoie l'id de la ligne (ou null si échec) */
export async function publierScore(pseudo, score) {
  try {
    const { data, error } = await getClient().from('scores').insert({ pseudo, score: Math.round(score) }).select('id').single();
    return error || !data ? null : data.id;
  } catch { return null; }
}

/* Écran classement : onglets « Aujourd'hui » / « Tous les temps », top 50.
   opts : { surligner: id, bouton: libellé, retour: fonction } */
export function ecranClassement(app, opts) {
  nettoyerCarte();
  let onglet = 'jour';
  const dessiner = async () => {
    app.innerHTML = `${barre({ droite: `<span>${t(onglet === 'jour' ? 'aujourdhui' : 'tous_temps')}</span>` })}
    <main class="scene classement">
      ${fenetre('TON_RANG.TXT', `
        <span class="gris">${t('ton_rang')}</span>
        <div class="rang-geant" id="mon-rang">&ndash;</div>
        <div class="espace"></div>
        <p class="gris petit">${t('classement_note')}</p>
        <button class="btn second" id="retour">${opts.bouton || t('retour')}</button>`, { cls: 'f-rang' })}
      ${fenetre(t('classement_titre'), `
        <div class="segment onglets"><button class="${onglet === 'jour' ? 'actif' : ''}" data-o="jour">${t('aujourdhui')}</button><button class="${onglet === 'tout' ? 'actif' : ''}" data-o="tout">${t('tous_temps')}</button></div>
        <div class="liste" id="liste"><p>${t('chargement')}</p></div>`, { cls: 'f-liste' })}
    </main>`;
    app.querySelectorAll('.onglets button').forEach(b => (b.onclick = () => { onglet = b.dataset.o; dessiner(); }));
    document.getElementById('retour').onclick = opts.retour;
    let q = getClient().from('scores').select('id,pseudo,score').order('score', { ascending: false }).limit(50);
    if (onglet === 'jour') q = q.eq('jour', aujourdhui());
    let data, error;
    try { ({ data, error } = await q); } catch { error = true; }
    const liste = document.getElementById('liste');
    if (!liste) return;
    if (error) { liste.innerHTML = `<p>${t('impossible_charger')}</p>`; return; }
    if (!data.length) { liste.innerHTML = `<p>${t(onglet === 'jour' ? 'aucun_score_jour' : 'aucun_score')}</p><button class="btn" data-nav="solo">${t('jouer_publier')}</button>`; return; }
    const max = Math.max(50000, data[0].score);
    liste.innerHTML = data.map((r, i) => `<div class="rang-ligne ${r.id === opts.surligner ? 'moi' : ''}"><span class="n">${i + 1}</span><span class="nom-j">${echapper(r.pseudo)}${r.id === opts.surligner ? ' (' + t('toi') + ')' : ''}</span><div class="barre-s"><i class="h" style="width:${(r.score / max) * 100}%"></i></div><b>${fmt(r.score)}</b></div>`).join('');
    const moi = data.findIndex(r => r.id === opts.surligner);
    if (moi >= 0) document.getElementById('mon-rang').innerHTML = `${moi + 1}<small> / ${data.length}</small>`;
  };
  dessiner();
}
