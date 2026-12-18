/* =========================================================
   « Où qu'on va ? » — MOTEUR DU JEU
   Aucune donnée ne quitte le navigateur : tout tient dans le lien.
   ========================================================= */

const AXES = ["de","ac","na","vi","ga","cu","in"];
const AXE_NOM = {de:"Peignoir", ac:"Mollets", na:"Écorce", vi:"Terrasse", ga:"Fourchette", cu:"Panneau explicatif", in:"Bizarrerie"};
const AXE_ENVIE = {
  de:"une baignoire", ac:"en baver dans une côte", na:"faire un câlin à un arbre",
  vi:"une terrasse bruyante", ga:"manger jusqu'à 15 h", cu:"lire tous les panneaux du musée",
  in:"dormir dans un endroit louche"
};
// « Qu'est-ce qui pourrait le convaincre ? » : l'argument principal, puis l'argument de secours
const ARGUMENT = {
  de:"lui promettre une baignoire et zéro réveil",
  ac:"lui montrer une côte sur une carte, sans préciser le pourcentage",
  na:"lui jurer que le réseau ne passe pas là-bas",
  vi:"lui parler d'une terrasse où il se passe toujours quelque chose",
  ga:"lui décrire le fromage local, lentement, avec les mains",
  cu:"lui glisser qu'il y a un panneau explicatif de trois pages",
  in:"lui dire que la chambre était une prison au XIXe siècle"
};
const SECOURS = {
  de:"un plaid", ac:"un sommet", na:"un arbre centenaire", vi:"un marché bondé",
  ga:"une boulangerie", cu:"une cathédrale", in:"un musée improbable"
};
function convaincre(p){
  const top = AXES.map(a => [a, p[a]]).sort((x,y) => y[1]-x[1]);
  const arg = ARGUMENT[top[0][0]];
  return `${arg.charAt(0).toUpperCase() + arg.slice(1)}. Si ça ne suffit pas, sortir l'argument ultime : ${SECOURS[top[1][0]]}.`;
}
const CALCULS = ["Consultation des vaches","Pesée des fromages","Interrogatoire du contrôleur","Comparaison des peignoirs","Mesure du dénivelé","Impression des billets"];

const KM  = [80, 150, 250, 999];
const HEURES = [60, 90, 120, 150, 180, 210, 240, 270, 300];   // temps de train max, choisi au sélecteur
const fmtH = m => `${Math.floor(m/60)} h${m%60 ? " " + (m%60) : ""}`;
const BUD = [300, 600, 1000, 999999];
const MODES  = ["À vélo depuis Paris","Train + vélo","Sans vélo"];
const BUDGETS = ["Moins de 300 €","300 à 600 €","600 à 1 000 €","On ne compte pas"];
const RAYONS = { velo: ["80 km","150 km","250 km","Sans limite"] };
const JOURS_TXT = ["", "Aller-retour dans la journée", "Un week-end", "Un long week-end", "Un très long week-end", "Presque des vacances"];

/* ---------------- État ---------------- */
function nouveauJoueur(nom = ""){ return {nom, rep: [], bonus: []}; }
const MAX_JOUEURS = 4;
const S = {
  ecran: "accueil",
  solo: false,          // false = même téléphone (parcours principal) ; true = chacun son lien
  invite: false,
  cadre: [null, null, 2, null, 0],   // [mode, rayon (km ou heures), jours (1-5), budget, couchette 0/1]
  // 2 à 4 joueurs sur le même téléphone ; le mode lien reste à 2
  joueurs: [nouveauJoueur(), nouveauJoueur()],
  joueur: 0, scene: 0,
  deja: [], garde: null, arbitre: null,
  verdict: null, med: null, final: null, relances: 0,
  depuisLien: false,               // verdict ouvert depuis un lien complet
  duels: null, bonusFait: false,
  variantes: SCENES.map(() => 0),  // 0, 1 ou 2 : quelle série de scènes pour chaque moment du séjour
  vues: SCENES.map(() => [])       // séries déjà jouées, pour varier quand on recommence
};

const $app = () => document.getElementById("app");
// Typographie française : espace fine insécable avant : ; ! ? » et après «
const typo = s => String(s).replace(/ ([:;!?»])/g, "\u202F$1").replace(/« /g, "«\u202F");
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sansVelo = () => S.cadre[0] === 2;
const couchette = () => S.cadre[0] !== 0 && S.cadre[4] === 1;
const nomDe = i => S.joueurs[i] ? S.joueurs[i].nom : "";
const nb = () => S.joueurs.length;
const tous = () => S.joueurs.map((_, i) => i);
// « Florent », « Florent et Camille », « Florent, Camille et Hugo »
function listeNoms(noms = S.joueurs.map(p => p.nom)){
  const e = noms.map(esc);
  return e.length < 2 ? e.join("") : e.slice(0, -1).join(", ") + " et " + e[e.length - 1];
}
const pourQui = () => nb() === 2 ? "pour deux" : `pour ${nb()}`;

/* ---------------- Scènes (séries et variantes sans vélo) ---------------- */
const SERIES = [SCENES, SCENES_B, SCENES_C];
// Tire une série pour chaque moment, en évitant celles déjà jouées tant qu'il en reste
function tirerVariantes(){
  S.variantes = SCENES.map((_, i) => {
    let libres = SERIES.map((_, k) => k).filter(k => !S.vues[i].includes(k));
    if (!libres.length){ S.vues[i] = []; libres = SERIES.map((_, k) => k); }
    const k = libres[Math.floor(Math.random() * libres.length)];
    S.vues[i].push(k);
    return k;
  });
}
function scene(i){
  const serie = SERIES[S.variantes[i]] || SCENES, unJour = S.cadre[2] === 1;
  const base = serie !== SCENES && serie[i] ? {quand: SCENES[i].quand, quand1: SCENES[i].quand1, ...serie[i]} : SCENES[i];
  const sc = S.cadre[0] === 0 && base.v0 ? {...base, ...base.v0} : base;
  if (S.cadre[0] === 1) return varier({...sc, r: sc.r.map(x => x.tv ? {...x, t: x.tv} : x)}, unJour);
  return varier(sc, unJour);
}
function varier(sc, unJour){
  let q = sc.q, r = sc.r;
  if (sansVelo()){
    if (sc.alt){ q = sc.alt.q; r = sc.alt.r; if (unJour && sc.alt.q1) return {quand: sc.quand1, q: sc.alt.q1, r}; }
    else r = r.map(x => x.tsv ? {...x, t: x.tsv} : x);
  }
  if (unJour) return {quand: sc.quand1 || sc.quand, q: sc.q1 && !(sansVelo() && sc.alt) ? sc.q1 : q, r};
  return {quand: sc.quand, q, r};
}

/* ---------------- Lien (encodage) ---------------- */
function lien(complet){
  const p = new URLSearchParams();
  p.set("c", S.cadre.join(""));
  p.set("a", nomDe(0)); p.set("ra", S.joueurs[0].rep.join("")); p.set("v", S.variantes.join(""));
  if (complet){ p.set("b", nomDe(1)); p.set("rb", S.joueurs[1].rep.join("")); }
  return location.origin + location.pathname + "#" + p.toString();
}
function lireLien(){
  if (!location.hash || location.hash.length < 3) return;
  const p = new URLSearchParams(location.hash.slice(1));
  const c = p.get("c"), ra = p.get("ra");
  if (!c || !ra || c.length < 4) return;
  S.cadre = c.padEnd(5, "0").split("").map(Number);
  if (!(S.cadre[2] >= 1 && S.cadre[2] <= 5)) S.cadre[2] = 2;
  S.joueurs = [nouveauJoueur(p.get("a") || "Joueur 1"), nouveauJoueur()];
  S.joueurs[0].rep = ra.split("").map(Number);
  const v = p.get("v"); if (v) S.variantes = v.split("").map(Number);
  if (p.get("rb")){
    S.joueurs[1].nom = p.get("b") || "Joueur 2";
    S.joueurs[1].rep = p.get("rb").split("").map(Number);
    S.depuisLien = true;
    S.ecran = "calcul";
  } else { S.invite = true; S.solo = true; S.ecran = "invite"; }
}

/* ---------------- Profils ---------------- */
function profil(rep){
  const v = {}; AXES.forEach(a => v[a] = 0.5);
  rep.forEach((ri, si) => {
    const r = SCENES[si] && scene(si).r[ri];
    if (r) for (const a in r.p) v[a] += r.p[a];
  });
  AXES.forEach(a => v[a] = Math.max(0, v[a]));
  return v;
}
// Profil d'un joueur : ses 12 réponses + la manche bonus
function profilDe(i){
  const p = S.joueurs[i], v = profil(p.rep);
  p.bonus.forEach(ax => v[ax] += 3);
  return v;
}
// Les deux joueurs les plus éloignés l'un de l'autre (pour les désaccords et le duel du fromage)
function pairePlusOpposee(){
  let best = [0, 1], min = Infinity;
  for (let i = 0; i < nb(); i++) for (let k = i + 1; k < nb(); k++){
    const c = dot(norm(profilDe(i)), norm(profilDe(k)));
    if (c < min){ min = c; best = [i, k]; }
  }
  return best;
}
function norm(v){
  const s = Math.sqrt(AXES.reduce((t,a) => t + (v[a]||0)**2, 0)) || 1;
  const o = {}; AXES.forEach(a => o[a] = (v[a]||0)/s); return o;
}
function parts(v){ const s = AXES.reduce((t,a) => t + v[a], 0) || 1; const o = {}; AXES.forEach(a => o[a] = v[a]/s); return o; }
function dot(u, w){ return AXES.reduce((t,a) => t + u[a]*w[a], 0); }
function hasard(txt){ let h = 2166136261; for (const c of txt){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }

function indicesLogement(){
  const n = {};
  S.joueurs.forEach(p => p.rep.forEach((ri,si) => {
    const r = SCENES[si] && scene(si).r[ri];
    if (r && r.lg) n[r.lg] = (n[r.lg]||0) + 1;
  }));
  return Object.keys(n).sort((x,y) => n[y]-n[x]);
}
const MOTS_LG = {bain:/bain/i, cheminee:/chemin|poêle/i, roulotte:/roulotte/i, cabane:/cabane/i, refuge:/refuge|alpage|chalet|yourte/i};
function choisirLogement(d, indices){
  for (const k of indices){ const hit = d.l.find(l => MOTS_LG[k].test(l)); if (hit) return hit; }
  return d.l[0];
}

/* ---------------- Cadre, jours & budget ---------------- */
function budgetDe(d){
  const jours = S.cadre[2], nuits = Math.max(jours - 1, 0);
  const train = S.cadre[0] === 0 ? 0 : 0.4;
  // train de nuit : la première nuit se passe en couchette (≈ 15 % du budget de base au lieu d'une nuit sur place)
  const f = d.tr === "NUIT" ? train + 0.15 + 0.6 * Math.max(nuits - 1, 0) : train + (nuits ? 0.6 * nuits : 0.2);
  const groupe = nb() / 2;   // les budgets des fiches sont calculés pour deux
  return [d.b[0]*f*groupe, d.b[1]*f*groupe];
}
// Les fourchettes de budget suivent la taille du groupe
const plafond = k => BUD[k] * nb() / 2;
const eur = n => Math.round(n).toLocaleString("fr-FR") + " €";
function budgets(){
  return [`Moins de ${eur(plafond(0))}`, `${eur(plafond(0)).replace(" €","")} à ${eur(plafond(1))}`, `${eur(plafond(1)).replace(" €","")} à ${eur(plafond(2))}`, "On ne compte pas"];
}
function dansBudget(d, marge = 1){ return budgetDe(d)[0] <= plafond(S.cadre[3]) * marge; }
function dansCadre(d){
  const jours = S.cadre[2];
  if (d.tr === "NUIT") return couchette() && jours >= 2;
  if (d.d && d.d.includes("long") && jours < 3) return false;
  if (S.cadre[0] === 0){
    const cap = jours === 1 ? Math.min(KM[S.cadre[1]], 60) : KM[S.cadre[1]];
    return d.km != null && d.km <= cap;
  }
  return d.t <= HEURES[S.cadre[1]];
}
function dansCadreLarge(d){
  if (d.tr === "NUIT") return couchette();
  if (S.cadre[0] === 0) return true;
  return d.t <= HEURES[S.cadre[1]] + 180;
}

/* Une fiche adaptée au mode choisi (textes sans vélo) */
function fiche(d){ return d && sansVelo() && SANS_VELO[d.id] ? {...d, ...SANS_VELO[d.id]} : d; }

/* ---------------- Croisement ---------------- */
function calculerVerdict(){
  const accent = v => { const o = {}; AXES.forEach(a => o[a] = v[a]*v[a]); return norm(o); };
  let ps = tous().map(i => accent(profilDe(i)));
  if (S.garde){
    const g = norm(S.garde.p);
    const mix = p => { const o = {}; AXES.forEach(a => o[a] = p[a] + 0.35*g[a]); return norm(o); };
    ps = ps.map(mix);
  }
  const graine = S.joueurs.map(p => p.rep.join("")).join("") + S.cadre.join("") + (S.arbitre ?? "");
  const deja = new Set(S.deja);
  const notes = DESTINATIONS.filter(d => !deja.has(d.id)).map(d => {
    // Personne ne doit s'ennuyer : le joueur le moins comblé pèse lourd (min), le groupe compte aussi (moyenne)
    const sc = ps.map(p => dot(p, norm(d.p)));
    const min = Math.min(...sc), moy = sc.reduce((t,x) => t + x, 0) / sc.length;
    let s;
    if (S.arbitre != null){
      const autres = sc.filter((_, i) => i !== S.arbitre), moyAutres = autres.reduce((t,x) => t + x, 0) / autres.length;
      s = 0.45*min + 0.55*(0.75*sc[S.arbitre] + 0.25*moyAutres);
    }
    else s = 0.6*min + 0.4*moy;
    if (!sansVelo() && d.vv) s += S.cadre[0] === 0 ? 0.05 : 0.03;
    if (d.pr) s -= 0.1;
    if (couchette() && d.tr === "NUIT") s += 0.08;   // couchette cochée exprès : les trains de nuit remontent
    s += hasard(d.id + graine) * 0.05;
    return {d, s};
  }).sort((x,y) => y.s - x.s);

  const pris = new Set();
  const prendre = f => { const r = notes.find(n => !pris.has(n.d.id) && f(n.d)); if (r) pris.add(r.d.id); return r ? r.d : null; };
  const match  = prendre(d => dansCadre(d) && dansBudget(d)) || prendre(d => dansCadre(d)) || prendre(() => true);
  const pepite = prendre(d => d.c && dansCadre(d) && dansBudget(d, 1.25)) || prendre(d => d.c && dansCadreLarge(d)) || prendre(d => dansCadre(d));
  // Le gros coup : on privilégie ce qui est nettement plus loin ou plus cher que le cadre
  const capT = S.cadre[0] === 0 ? 120 : HEURES[S.cadre[1]], capB = BUD[S.cadre[3]] > 99999 ? 600 * nb() : plafond(S.cadre[3]);
  const ampleur = d => (d.tr === "NUIT" ? 0.6 : Math.min(Math.max((d.t - capT)/150, 0), 1)) + Math.min(Math.max((budgetDe(d)[0] - capB)/capB, 0), 1) + (d.tr === "INTL" || d.tr === "NUIT" ? 0.3 : 0);
  const grosNotes = notes.filter(n => !pris.has(n.d.id) && dansCadreLarge(n.d) && (!dansCadre(n.d) || !dansBudget(n.d)))
    .map(n => ({d:n.d, s:n.s + 0.18*ampleur(n.d)})).sort((x,y) => y.s - x.s);
  const gros = (grosNotes[0] && grosNotes[0].d) || prendre(() => true);
  return {match: fiche(match), pepite: fiche(pepite), gros: fiche(gros)};
}

function desaccords(){
  const [i, k] = pairePlusOpposee();
  const a = parts(profilDe(i)), b = parts(profilDe(k));
  const diff = AXES.map(x => ({x, v: a[x]-b[x]}));
  const plusA = [...diff].sort((p,q) => q.v-p.v), plusB = [...diff].sort((p,q) => p.v-q.v);
  const lignes = [];
  for (let n = 0; n < 2; n++)
    if (plusA[n].v > 0.06 && -plusB[n].v > 0.06)
      lignes.push(`<b>${esc(nomDe(i))}</b> veut ${AXE_ENVIE[plusA[n].x]}, <b>${esc(nomDe(k))}</b> veut ${AXE_ENVIE[plusB[n].x]}.`);
  // Compatibilité : moyenne de toutes les paires ; à 3 ou 4, on désigne aussi le meilleur et le pire duo
  const paires = [];
  for (let x = 0; x < nb(); x++) for (let y = x + 1; y < nb(); y++)
    paires.push({x, y, c: Math.round(100 * dot(norm(profilDe(x)), norm(profilDe(y))))});
  const compat = Math.round(paires.reduce((t,p) => t + p.c, 0) / paires.length);
  paires.sort((p,q) => q.c - p.c);
  const meilleur = paires[0], pire = paires[paires.length - 1];
  return {lignes, compat, meilleur, pire, paire: [i, k]};
}

/* ---------------- Carnet (localStorage) ---------------- */
const CLE = "ouonpart.carnet.v1";
function lireCarnet(){ try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch(e){ return []; } }
function ecrireCarnet(c){ try { localStorage.setItem(CLE, JSON.stringify(c)); } catch(e){} }
const duo = () => S.joueurs.map(p => p.nom).join(" & ");
function noterCarnet(v){
  const c = lireCarnet(), date = new Date().toLocaleDateString("fr-FR");
  [["match","Le match"],["pepite","La pépite"],["gros","Le gros coup"]].forEach(([k,role]) => {
    const d = v[k]; if (d && !c.some(e => e.id === d.id && e.duo === duo())) c.unshift({id:d.id, role, duo:duo(), date, garde:false});
  });
  ecrireCarnet(c.slice(0, 200));
}
function marquerGarde(id){ const c = lireCarnet(), e = c.find(x => x.id === id && x.duo === duo()); if (e) e.garde = true; ecrireCarnet(c); }

/* ---------------- Formatage ---------------- */
function fmtTemps(d){
  const h = Math.floor(d.t/60), m = d.t % 60;
  return (d.ap ? "≈ " : "") + (h === 0 ? `${m} min` : `${h} h${m ? " " + String(m).padStart(2,"0") : ""}`);
}
const r50 = n => Math.max(50, Math.round(n/50)*50);
function fmtBudget(d){ const [a,b] = budgetDe(d); return `≈ ${r50(a)} à ${r50(b)} €`; }
function regleVelo(d){ return REGLES_VELO[["TGV","INTL","NUIT","IDF"].includes(d.tr) ? d.tr : d.r] || REGLES_VELO._; }
const OT_PROPRE = n => n.split(/ & |, | \(/)[0];
function lienOT(d){ return "https://duckduckgo.com/?q=" + encodeURIComponent("office de tourisme " + (d.ot || OT_PROPRE(d.n))); }
function fiab(d){
  if (VERIFIES.includes(d.id)) return `<span class="fiab ok">Trajet vérifié en déc. 2026</span>`;
  if (d.ap) return `<span class="fiab">Trajet approximatif</span>`;
  return "";
}

/* ---------------- Rendu ---------------- */
function rendre(){
  document.body.dataset.ecran = S.ecran;
  $app().innerHTML = ECRANS[S.ecran]();
  window.scrollTo(0,0);
  const foc = $app().querySelector("[data-focus]"); if (foc) foc.focus({preventScroll:true});
  const apres = APRES[S.ecran]; if (apres) apres();
}
function aller(e){ S.ecran = e; rendre(); }
const tampon = (txt) => `<span class="tampon">${txt}</span>`;

const ECRANS = {
  accueil(){
    const n = lireCarnet().length;
    return `
    <section class="accueil">
      <div class="affiche">
        <div class="ticket-hero">
          <span class="trou t1"></span><span class="trou t2"></span>
          <p class="hero-mini">Guichet des départs improbables</p>
          <h1>Où qu'on va&#8239;?</h1>
          <p class="hero-trajet"><span>Paris</span><svg viewBox="0 0 60 12" aria-hidden="true"><path d="M0 6h52m-6-5 6 5-6 5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>On verra bien</span></p>
          ${tampon("Valable de 2 à 4")}
        </div>
      </div>
      <p class="chapo">Un billet à remplir, douze questions absurdes chacun, et un tableau des départs qui tranche pour vous. De deux à quatre voyageurs.</p>
      <div class="actions">
        <button class="btn btn-go" onclick="demarrer(false)">On joue ensemble sur ce téléphone</button>
        <button class="btn btn-ligne" onclick="demarrer(true)">À deux, chacun son téléphone, par lien</button>
        ${n ? `<button class="btn btn-nu" onclick="aller('carnet')">Ouvrir le carnet (${n} idée${n>1?"s":""})</button>` : ""}
      </div>
    </section>`;
  },

  billet(){
    const c = S.cadre, mode = c[0];
    const chips = (idx, opts) => opts.map((o,k) => `<button type="button" class="puce ${c[idx]===k?"on":""}" onclick="regler(${idx},${k})" aria-pressed="${c[idx]===k}">${o}</button>`).join("");
    const alerte = alerteDistance();
    return `
    <p class="etape">Manche 1 sur 3 : le cadre du séjour</p>
    <form class="billet" onsubmit="event.preventDefault(); composter()">
      <div class="billet-tete">
        <span class="trou t1"></span><span class="trou t2"></span>
        <h2>Billet de week&#8209;end</h2>
        <p>Départ : Paris, toutes gares</p>
      </div>
      <fieldset class="zone">
        <legend>Voyageurs</legend>
        <div class="noms">
          ${(S.solo ? [0] : tous()).map(i => `<div class="nom">
            <input id="n${i}" maxlength="20" placeholder="${S.solo ? "Ton prénom" : "Voyageur " + (i + 1)}" value="${esc(nomDe(i))}" oninput="S.joueurs[${i}].nom=this.value; majBouton()" autocomplete="off" ${i === 0 ? "data-focus" : ""}>
            ${i >= 2 ? `<button type="button" class="retirer" onclick="retirerJoueur(${i})" aria-label="Retirer ${esc(nomDe(i)) || "ce voyageur"}">×</button>` : ""}
          </div>`).join("")}
        </div>
        ${!S.solo && nb() < MAX_JOUEURS ? `<button type="button" class="ajouter" onclick="ajouterJoueur()">+ Ajouter un voyageur</button>` : ""}
      </fieldset>
      <fieldset class="zone"><legend>Le vélo</legend><div class="puces">${chips(0, MODES)}</div></fieldset>
      <fieldset class="zone"><legend>Nombre de jours</legend>
        ${pas("jours", c[2], c[2] > 1 ? "jours" : "jour", c[2] <= 1, c[2] >= 5, "Un jour de moins", "Un jour de plus")}
        <p class="aide">${JOURS_TXT[c[2]]}</p></fieldset>
      <fieldset class="zone"><legend>${mode === 0 ? "Distance maximum, à vélo" : "Temps de train maximum"}</legend>
        ${mode == null ? `<p class="aide">Dis-nous d'abord si le vélo vient.</p>`
          : mode === 0 ? `<div class="puces">${chips(1, RAYONS.velo)}</div>`
          : `${pas("heures", fmtH(HEURES[c[1]]).replace(/ h.*/, ""), HEURES[c[1]] % 60 ? "h 30" : "h", c[1] <= 0, c[1] >= HEURES.length - 1, "Une demi-heure de moins", "Une demi-heure de plus")}
             <button type="button" class="interrupteur ${c[4] ? "on" : ""}" role="switch" aria-checked="${!!c[4]}" onclick="regler(4, ${c[4] ? 0 : 1})">
               <span class="bascule" aria-hidden="true"></span>
               <span><b>Train couchette</b><br>On dort dans le train la première nuit. Ça ouvre les trains de nuit${c[2] < 2 ? ", à partir de 2 jours" : ""}.</span>
             </button>`}
        ${alerte ? `<p class="alerte">${alerte}</p>` : ""}
      </fieldset>
      <fieldset class="zone"><legend>Budget ${pourQui()}, tout compris</legend><div class="puces">${chips(3, budgets())}</div></fieldset>
      <div class="billet-pied">
        <button class="btn btn-go" id="compo" type="submit" ${manque() ? "disabled" : ""}>Composter le billet</button>
        <p class="aide" id="manque">${manque() || "Billet complet. Le composteur trépigne."}</p>
      </div>
    </form>
    <button class="retour" onclick="aller('accueil')">Retour à l'accueil</button>`;
  },

  scene(){
    const si = S.scene, sc = scene(si);
    const ordre = [0,1,2,3].map(k => (k + si) % 4);
    return `
    <p class="etape">Manche 2 sur 3 : l'interrogatoire</p>
    <div class="interro-tete">
      <span class="suspect">${esc(nomDe(S.joueur))}</span>
      <span class="compteur">Question ${si+1} sur ${SCENES.length}</span>
    </div>
    <div class="fil"><i style="width:${(si/SCENES.length)*100}%"></i></div>
    ${sc.quand ? `<p class="quand"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 5v5l3.5 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>${sc.quand}</p>` : ""}
    <h2 class="question">${typo(sc.q)}</h2>
    <div class="reponses">
      ${ordre.map((k,i) => `<button class="sticker s${i}" onclick="repondre(${k}, this)">${typo(sc.r[k].t)}</button>`).join("")}
    </div>
    ${si>0 ? `<button class="retour" onclick="S.scene--; S.joueurs[S.joueur].rep.pop(); rendre()">Revenir à la question précédente</button>` : ""}`;
  },

  passe(){
    const suivant = S.joueur + 1, avant = listeNoms(S.joueurs.slice(0, suivant).map(p => p.nom));
    return `
    <section class="plein">
      <p class="etape">Changement de suspect ${nb() > 2 ? `(${suivant + 1} sur ${nb()})` : ""}</p>
      <h1 class="geant">Passe le téléphone à ${esc(nomDe(suivant))}.</h1>
      <p class="chapo">${avant}, ${suivant === 1 ? "regarde" : "regardez"} ailleurs. Un pigeon, peut-être.</p>
      <button class="btn btn-go" onclick="S.joueur=${suivant}; S.scene=0; aller('scene')">Je suis ${esc(nomDe(suivant))}, je commence</button>
    </section>`;
  },

  envoi(){
    return `
    <section class="plein">
      <p class="etape">Profil scellé</p>
      <h1 class="geant">Ton profil est dans l'enveloppe.</h1>
      <p class="chapo">Envoie le lien. Le verdict s'affichera quand l'autre aura répondu.</p>
      <div class="actions">
        <button class="btn btn-go" onclick="partagerLien(false)">Envoyer le lien</button>
        <input class="lien" readonly value="${esc(lien(false))}" onclick="this.select()" aria-label="Lien à envoyer">
      </div>
      <button class="retour" onclick="location.hash=''; location.reload()">Retour à l'accueil</button>
    </section>`;
  },

  invite(){
    const r = RAYONS.velo;
    return `
    <section class="accueil">
      <div class="affiche"><div class="ticket-hero petit">
        <span class="trou t1"></span><span class="trou t2"></span>
        <p class="hero-mini">Invitation de ${esc(nomDe(0))}</p>
        <h1>On y va&#8239;?</h1>
        <ul class="recap">
          <li>${MODES[S.cadre[0]]}</li>
          <li>${S.cadre[0] === 0 ? r[S.cadre[1]] + " à vélo" : fmtH(HEURES[S.cadre[1]]) + " de train"} maximum${couchette() ? ", train couchette accepté" : ""}</li>
          <li>${S.cadre[2]} jour${S.cadre[2]>1?"s":""}</li>
          <li>${budgets()[S.cadre[3]]}</li>
        </ul>
      </div></div>
      <form class="actions" onsubmit="event.preventDefault(); validerInvite()">
        <input id="nB" class="champ" maxlength="20" required placeholder="Ton prénom" data-focus>
        <button class="btn btn-go" type="submit">Répondre aux douze questions</button>
      </form>
    </section>`;
  },

  calcul(){
    return `<section class="plein calcul">
      <p class="etape">Manche 3 sur 3 : le verdict</p>
      <p id="calc" class="geant">${CALCULS[0]}</p>
      <div class="fil"><i id="calcb" style="width:4%"></i></div>
    </section>`;
  },

  verdict(){
    const v = S.verdict, dz = desaccords();
    const pp = tous().map(i => parts(profilDe(i)));
    const ind = indicesLogement();
    const detente = pp.reduce((t,p) => t + p.de, 0) / pp.length >= 0.24;
    const lignes = [["match","Le match"],["pepite","La pépite"],["gros","Le gros coup"]].filter(([k]) => v[k]);
    const heure = (i) => { const h = 7 + Math.floor(hasard(v[lignes[i][0]].id + S.cadre.join(""))*12); return `${String(h).padStart(2,"0")}:${["04","17","26","42","58"][i+1]}`; };
    const tableau = `
      <div class="tableau" role="table" aria-label="Tableau des départs">
        <div class="tab-tete" role="row"><span>Heure</span><span>Destination</span><span>Voie</span></div>
        ${lignes.map(([k,role],i) => `<div class="tab-ligne" role="row">
          <span class="flap">${heure(i)}</span>
          <span class="flap dest" data-txt="${esc(v[k].n.toUpperCase())}">${esc(v[k].n.toUpperCase())}</span>
          <span class="flap voie">${role}</span></div>`).join("")}
      </div>`;
    const carte = ([k, role]) => {
      const d = v[k], lg = choisirLogement(d, ind), e = ENVIE[d.id] || {f:[]};
      const titre = detente ? lg.charAt(0).toUpperCase() + lg.slice(1) : d.n;
      return `
      <article class="carte carte-${k}" id="carte-${d.id}">
        <div class="carte-tourne">
          <div class="cote recto">
            <div class="carte-tete"><span class="role">${role}</span>${fiab(d)}</div>
            <h3>${esc(titre)}</h3>${detente ? `<p class="sous">${esc(d.n)}</p>` : ""}
            <p class="accroche">${esc(d.x)}</p>
            <dl>
              <div><dt>Train</dt><dd>${esc(d.g)}, arrivée ${esc(d.a)}, ${fmtTemps(d)}</dd></div>
              ${sansVelo() ? "" : `<div><dt>Vélo</dt><dd>${d.km ? `≈ ${d.km} km depuis Paris. ` : ""}${regleVelo(d)}.${d.vv ? " Terrain vélo agréable." : ""}</dd></div>`}
              <div><dt>Budget</dt><dd>${fmtBudget(d)} ${pourQui()}, ${S.cadre[2]} jour${S.cadre[2]>1?"s":""}</dd></div>
              ${detente ? "" : `<div><dt>Dormir</dt><dd>${esc(lg)}</dd></div>`}
            </dl>
            <div class="carte-actions">
              <button class="btn btn-go btn-petit" onclick="retourner('${d.id}')">Retourner la carte</button>
              <button class="btn btn-ligne btn-petit" onclick="garder('${d.id}')">Plutôt dans cet esprit, relancer</button>
            </div>
          </div>
          <div class="cote verso" aria-hidden="true">
            <figure class="photo" id="photo-${d.id}">
              <div class="postale"><span>Bons baisers de</span><b>${esc(OT_PROPRE(d.n))}</b></div>
            </figure>
            <h4>À ne pas manquer</h4>
            <ul class="incontournables">${e.f.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
            <div class="carte-actions">
              <button class="btn btn-go" onclick="choisir('${k}')">On part là !</button>
              <a class="btn btn-ligne btn-petit" href="${lienOT(d)}" target="_blank" rel="noopener">Voir l'office de tourisme</a>
              <button class="btn btn-nu btn-petit" onclick="retourner('${d.id}')">Retourner la carte</button>
            </div>
          </div>
        </div>
      </article>`;
    };
    const barres = (p, nom) => {
      const top = AXES.map(a => [a, p[a]]).sort((x,y) => y[1]-x[1]).slice(0,3);
      return `<div class="profil"><p class="profil-nom">${esc(nom)}</p>${top.map(([a,x]) =>
        `<div class="pbar"><span>${AXE_NOM[a]}</span><em>${Math.round(x*100)} %</em><i style="--w:${Math.round(x*100)}%"></i></div>`).join("")}</div>`;
    };
    return `
    <p class="etape">Manche 3 sur 3 : le verdict</p>
    <h2 class="titre-verdict">${listeNoms()}, voici vos départs</h2>
    ${tableau}
    ${S.bonusFait ? `<p class="note">Verdict affiné par la manche bonus.</p>` : ""}
    ${S.arbitre != null ? `<p class="note">Verdict revu en faveur de ${esc(nomDe(S.arbitre))}, vainqueur de la médiation.</p>` : ""}
    ${S.garde ? `<p class="note">Relance dans l'esprit de « ${esc(S.garde.n)} ».</p>` : ""}
    <section class="duo">
      <p class="compat">Compatibilité ${nb() > 2 ? "du groupe" : "week-end"} <b>${dz.compat} %</b></p>
      ${nb() > 2 ? `<div class="duos">
        <p><b>Duo de rêve :</b> ${esc(nomDe(dz.meilleur.x))} et ${esc(nomDe(dz.meilleur.y))} (${dz.meilleur.c} %). Ils pourraient partir sans vous.</p>
        <p><b>Duo à surveiller :</b> ${esc(nomDe(dz.pire.x))} et ${esc(nomDe(dz.pire.y))} (${dz.pire.c} %). Ne les mettez pas dans la même chambre.</p>
      </div>` : ""}
      <div class="profils">${pp.map((p, i) => barres(p, nomDe(i))).join("")}</div>
      <div class="convaincre">
        ${pp.map((p, i) => `<p><b>${nb() > 2 ? `Pour convaincre ${esc(nomDe(i))}&#8239;:` : `Qu'est-ce qui pourrait convaincre ${esc(nomDe(i))}&#8239;?`}</b> ${typo(convaincre(p))}</p>`).join("")}
      </div>
      ${dz.lignes.length ? `<div class="desaccords">${dz.lignes.map(l => `<p>${l}</p>`).join("")}
        <button class="btn btn-go btn-petit" onclick="ouvrirMediation()">Régler ça par une médiation</button>
        ${bonusPossible() ? `<button class="btn btn-ligne btn-petit" onclick="lancerBonus()">Départagez-nous en 4 questions</button>` : ""}</div>`
        : `<div class="desaccords"><p>Aucun désaccord détecté. C'est suspect.</p></div>`}
    </section>
    ${lignes.map(carte).join("")}
    <div class="actions fin">
      <button class="btn btn-ligne" onclick="relancer()">Aucun ne nous tente, on relance</button>
      ${nb() === 2 ? `<button class="btn btn-ligne" onclick="partagerLien(true)">${S.invite ? `Renvoyer le verdict à ${esc(nomDe(0))}` : "Partager ce verdict"}</button>` : ""}
      <button class="btn btn-nu" onclick="aller('carnet')">Ouvrir le carnet</button>
      <button class="btn btn-nu" onclick="location.hash=''; location.reload()">Nouvelle partie</button>
    </div>
    <p class="mini">Temps de trajet${sansVelo() ? "" : ", règles vélo"} et budgets indicatifs : vérifie sur SNCF Connect avant de réserver.</p>`;
  },

  final(){
    const d = S.final, lg = choisirLogement(d, indicesLogement());
    const confettis = Array.from({length:36}, (_,i) => `<i style="--x:${(i*37)%100}%;--d:${(i%7)*0.12}s;--r:${(i*53)%360}deg;--c:${["var(--orange)","var(--jaune)","var(--rose)","var(--blanc)","var(--prune)"][i%5]}"></i>`).join("");
    return `
    <div class="confettis" aria-hidden="true">${confettis}</div>
    <section class="final">
      <p class="etape">C'est décidé</p>
      <h1 class="geant">${listeNoms()}, cap sur ${esc(OT_PROPRE(d.n))}&#8239;!</h1>
      <div class="billet billet-final">
        <div class="billet-tete">
          <span class="trou t1"></span><span class="trou t2"></span>
          <h2>Billet définitif</h2>
          <p>${S.joueurs.map(p => esc(p.nom)).join(" & ")}</p>
        </div>
        <dl class="zone">
          <div><dt>Destination</dt><dd>${esc(d.n)}</dd></div>
          <div><dt>Départ</dt><dd>${esc(d.g)}</dd></div>
          <div><dt>Arrivée</dt><dd>${esc(d.a)}, ${fmtTemps(d)}</dd></div>
          <div><dt>Séjour</dt><dd>${S.cadre[2]} jour${S.cadre[2]>1?"s":""}, ${fmtBudget(d)} ${pourQui()}</dd></div>
          <div><dt>Dormir</dt><dd>${esc(lg)}</dd></div>
        </dl>
        <span class="tampon tampon-final">Bon pour départ</span>
      </div>
      <div class="actions">
        <a class="btn btn-go" href="https://www.sncf-connect.com/" target="_blank" rel="noopener">Chercher les trains sur SNCF Connect</a>
        <a class="btn btn-ligne" href="${lienOT(d)}" target="_blank" rel="noopener">Voir l'office de tourisme</a>
        <button class="btn btn-ligne" onclick="annoncer()">Annoncer la nouvelle</button>
        <button class="btn btn-nu" onclick="aller('verdict')">Revenir au verdict</button>
        <button class="btn btn-nu" onclick="location.hash=''; location.reload()">Nouvelle partie</button>
      </div>
    </section>`;
  },

  doute(){
    const n = S.relances;
    const titre = n === 3 ? "Euh, OK, on relance. Mais vous êtes sûrs que vous allez finir d'accord ?"
                : `${n} relances. Le guichetier a commencé à tricoter.`;
    const sous = n === 3 ? `Neuf destinations écartées. Le pigeon voyageur commence à douter de vous.`
               : `Plus de ${n * 3} destinations écartées. Il reste des trains, mais la patience du guichet a ses limites.`;
    return `
    <section class="plein doute">
      <p class="etape">Message du guichet</p>
      <h1 class="geant">${typo(titre)}</h1>
      <p class="chapo">${sous}</p>
      <div class="actions">
        <button class="btn btn-go" onclick="relancerQuandMeme()">Relance quand même, on t'a pas demandé ton avis</button>
        ${bonusPossible() ? `<button class="btn btn-plein" onclick="lancerBonus()">Départagez-nous en 4 questions</button>` : ""}
        <button class="btn btn-ligne" onclick="recommencerTest()">Ouais, OK, bon, on recommence le test</button>
      </div>
    </section>`;
  },

  bonus(){
    const d = S.duels[S.scene], ordre = (S.scene + S.joueur) % 2 ? [1,0] : [0,1];
    return `
    <p class="etape">Manche bonus : le départage</p>
    <div class="interro-tete">
      <span class="suspect">${esc(nomDe(S.joueur))}</span>
      <span class="compteur">Duel ${S.scene+1} sur ${S.duels.length}</span>
    </div>
    <div class="fil"><i style="width:${(S.scene/S.duels.length)*100}%"></i></div>
    <h2 class="question">${typo(d.q)}</h2>
    <div class="reponses duel-choix">
      ${ordre.map((k,i) => `<button class="sticker s${i}" onclick="repondreBonus('${d.o[k].ax}', this)">${typo(d.o[k].t)}</button>${i === 0 ? `<span class="ou">ou</span>` : ""}`).join("")}
    </div>`;
  },

  passeBonus(){
    return `
    <section class="plein">
      <p class="etape">Manche bonus : changement de suspect</p>
      <h1 class="geant">Passe le téléphone à ${esc(nomDe(S.joueur))}.</h1>
      <p class="chapo">Les autres : pas de signes, pas de toussotements codés.</p>
      <button class="btn btn-go" onclick="aller('bonus')">Je suis ${esc(nomDe(S.joueur))}, au duel</button>
    </section>`;
  },

  impasse(){
    return `
    <section class="plein impasse">
      <div class="panneau" aria-hidden="true"><span>Guichet fermé</span></div>
      <h1 class="geant">${typo("Six relances. Le guichetier a rangé son tricot, éteint la lumière et emporté le pigeon.")}</h1>
      <p class="chapo">${typo("On ne peut plus rien pour vous. Aucun train ne part d'ici, aucun bouton non plus.")}</p>
      <p class="mini-gauche">${typo("Seule issue connue : recharger la page et tout reprendre depuis le début. Le carnet, lui, garde vos idées.")}</p>
    </section>`;
  },

  mediation(){
    return `
    <p class="etape">Médiation officielle</p>
    <h2 class="titre-verdict">Le désaccord se règle en vrai.</h2>
    <p class="chapo">Le gagnant fait pencher le verdict de son côté. Le perdant porte le pique-nique.</p>
    <div class="jeux">
      <button class="jeu" onclick="duelPrep()">
        <b>Le duel du fromage</b>
        <span>${nb() > 2 ? `Pour ${esc(nomDe(pairePlusOpposee()[0]))} et ${esc(nomDe(pairePlusOpposee()[1]))}, les plus opposés du groupe. ` : ""}Téléphone posé entre vous deux. Le premier qui tape quand il lit FROMAGE gagne. Attention aux faux fromages.</span>
      </button>
      <button class="jeu" onclick="chifoumiDebut()">
        <b>Peignoir, Mollet, Fourchette</b>
        <span>Le chifoumi des vacances${nb() > 2 ? `, à ${nb()}` : ""}, en secret puis en face à face. Le peignoir endort le mollet, le mollet brûle la fourchette, la fourchette sort le peignoir du bain.</span>
      </button>
    </div>
    <button class="retour" onclick="aller('verdict')">Revenir au verdict</button>`;
  },

  duel(){
    const m = S.med, [a, b] = m.paire;
    const moitie = (j, haut) => `<button class="moitie ${haut?"haut":""} ${m.gagnant===j?"gagne":""} ${m.perdant===j?"perd":""}" onpointerdown="duelTape(${j})">
      <span class="moitie-nom">${esc(nomDe(j))}</span><span class="moitie-txt">${m.messages[j] || "Pouce prêt"}</span></button>`;
    return `<section class="duel">
      ${moitie(b, true)}
      <div class="arbitre"><span id="mot">${m.mot}</span></div>
      ${moitie(a, false)}
    </section>
    ${m.fini ? `<div class="duel-fin"><button class="btn btn-go" onclick="appliquerMediation()">Appliquer : ${esc(nomDe(m.gagnant))} l'emporte</button>
      <button class="btn btn-nu" onclick="duelPrep()">Revanche</button></div>` : ""}`;
  },

  chifoumi(){
    const m = S.med;
    if (m.etape === "choix"){
      const qui = m.participants[m.tour];
      return `<section class="plein">
        <p class="etape">Chifoumi des vacances${m.manche > 1 ? `, manche ${m.manche}` : ""}</p>
        <h1 class="geant">${esc(nomDe(qui))}, choisis en secret.</h1>
        <div class="armes">${CHIFOUMI.map((c,k) => `<button class="arme" onclick="chifoumiChoix(${k})"><b>${c.n}</b><span>${c.d}</span></button>`).join("")}</div>
      </section>`;
    }
    if (m.etape === "passe"){
      const qui = m.participants[m.tour];
      return `<section class="plein">
        <p class="etape">Chifoumi des vacances</p>
        <h1 class="geant">Passe le téléphone à ${esc(nomDe(qui))}.</h1>
        <button class="btn btn-go" onclick="S.med.etape='choix'; rendre()">Je suis ${esc(nomDe(qui))}</button></section>`;
    }
    // Résolution : une seule arme jouée, ou les trois → égalité ; sinon l'arme gagnante l'emporte
    const r = m.resultat;
    const faceAFace = m.participants.map(i => `<div><span>${esc(nomDe(i))}</span><b>${CHIFOUMI[m.choix[i]].n}</b></div>`).join("");
    let phrase, actions;
    if (r.egalite){
      phrase = m.participants.length > 2 && new Set(m.participants.map(i => m.choix[i])).size === 3
        ? "Peignoir, mollet et fourchette : tout le monde se neutralise. On recommence."
        : "Égalité. Le destin exige une revanche.";
      actions = `<button class="btn btn-go" onclick="chifoumiManche(S.med.participants)">Revanche</button>`;
    } else if (r.gagnants.length > 1){
      phrase = `${listeNoms(r.gagnants.map(nomDe))} gagnent avec ${CHIFOUMI[r.arme].n.toLowerCase()}. Finale entre eux.`;
      actions = `<button class="btn btn-go" onclick="chifoumiManche(S.med.resultat.gagnants)">Jouer la finale</button>`;
    } else {
      m.gagnant = r.gagnants[0];
      phrase = `${esc(nomDe(m.gagnant))} gagne : ${CHIFOUMI[r.arme].v}.`;
      actions = `<button class="btn btn-go" onclick="appliquerMediation()">Appliquer : ${esc(nomDe(m.gagnant))} l'emporte</button>
        <button class="btn btn-nu" onclick="chifoumiDebut()">Revanche</button>`;
    }
    return `<section class="plein">
      <p class="etape">Chifoumi des vacances</p>
      <div class="face face-${m.participants.length}">${faceAFace}</div>
      <h1 class="geant">${phrase}</h1>
      <div class="actions">${actions}</div></section>`;
  },

  carnet(){
    const c = lireCarnet(), parId = Object.fromEntries(DESTINATIONS.map(d => [d.id, d]));
    return `
    <p class="etape">Le carnet</p>
    <h2 class="titre-verdict">Toutes les idées déjà sorties</h2>
    ${c.length ? `<ul class="carnet">${c.map(e => { const d = fiche(parId[e.id]); if (!d) return "";
      return `<li class="${e.garde?"garde":""}"><b>${esc(d.n)}${e.choisie ? " ✓ choisie" : e.garde ? " ★" : ""}</b><span>${esc(e.role)}, ${esc(e.duo)}, le ${esc(e.date)}</span><p>${esc(d.x)}</p>
        <a href="${lienOT(d)}" target="_blank" rel="noopener">Voir l'office de tourisme</a></li>`; }).join("")}</ul>
      <button class="btn btn-nu" onclick="viderCarnet(this)">Vider le carnet</button>`
      : `<p class="chapo">Le carnet se remplit tout seul à chaque verdict. Lance une partie.</p>`}
    <button class="retour" onclick="S.verdict ? aller('verdict') : aller('accueil')">Retour</button>`;
  }
};

const CHIFOUMI = [
  {n:"Peignoir",  d:"endort le mollet",            bat:1, v:"le peignoir endort le mollet"},
  {n:"Mollet",    d:"brûle la fourchette",          bat:2, v:"le mollet brûle la fourchette"},
  {n:"Fourchette",d:"sort le peignoir du bain",     bat:0, v:"la fourchette sort le peignoir du bain"}
];

/* ---------------- Après rendu ---------------- */
const APRES = {
  calcul(){
    let i = 0;
    const t = setInterval(() => {
      i++;
      const el = document.getElementById("calc"), b = document.getElementById("calcb");
      if (!el){ clearInterval(t); return; }
      if (i < CALCULS.length){ el.textContent = CALCULS[i]; b.style.width = (i/(CALCULS.length-1))*100 + "%"; }
      else { clearInterval(t); S.verdict = calculerVerdict(); noterCarnet(S.verdict); aller("verdict"); }
    }, 420);
  },
  verdict(){ // le tableau à palettes : le seul moment animé
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ-'&";
    document.querySelectorAll(".flap.dest").forEach((el, n) => {
      const fin = el.dataset.txt; let tour = 0; const tours = 14 + n*6;
      const t = setInterval(() => {
        tour++;
        el.textContent = [...fin].map((ch, i) => (ch === " " || tour > tours - (fin.length - i)*0.3) ? ch : L[Math.floor(Math.random()*L.length)]).join("");
        if (tour >= tours){ el.textContent = fin; clearInterval(t); }
      }, 55);
    });
  }
};

/* ---------------- Manche bonus : le départage ---------------- */
const bonusPossible = () => !S.solo && !S.invite && !S.depuisLien && !S.bonusFait;
function construireDuels(){
  const [ia, ib] = pairePlusOpposee();
  const a = parts(profilDe(ia)), b = parts(profilDe(ib));
  const diff = AXES.map(x => ({x, v: a[x] - b[x]}));
  const plusA = [...diff].sort((p,q) => q.v - p.v), plusB = [...diff].sort((p,q) => p.v - q.v);
  const paires = [], cle = (x,y) => [x,y].sort().join("-"), vues = new Set();
  const ajouter = (x, y) => { if (x !== y && !vues.has(cle(x,y)) && paires.length < 4){ vues.add(cle(x,y)); paires.push([x,y]); } };
  for (let i = 0; i < 3; i++) ajouter(plusA[i].x, plusB[i].x);                 // les désaccords
  const top = (p) => AXES.map(x => [x, p[x]]).sort((u,v) => v[1]-u[1]).map(z => z[0]);
  // les profils hésitants (chaque joueur), puis les envies du groupe
  tous().forEach(i => { const t = top(parts(profilDe(i))); ajouter(t[0], t[1]); });
  const couple = top(AXES.reduce((o,x) => (o[x] = tous().reduce((t,i) => t + parts(profilDe(i))[x], 0), o), {}));
  ajouter(couple[0], couple[1]); ajouter(couple[0], couple[2]); ajouter(couple[1], couple[2]);
  return paires.map(([x,y], i) => ({q: DUEL_QUESTIONS[i], o: [x, y].map((ax, k) => ({ax, t: DUEL_OPTIONS[ax][(i + k*2) % 4]}))}));
}
function lancerBonus(){
  S.duels = construireDuels(); S.joueurs.forEach(p => p.bonus = []); S.joueur = 0; S.scene = 0;
  aller("bonus");
}
function repondreBonus(ax, btn){
  btn.classList.add("choisi");
  setTimeout(() => {
    S.joueurs[S.joueur].bonus[S.scene] = ax;
    if (S.scene < S.duels.length - 1){ S.scene++; rendre(); return; }
    if (S.joueur < nb() - 1){ S.joueur++; S.scene = 0; aller("passeBonus"); return; }
    S.bonusFait = true; S.relances = 0; memoriserAffichees(); aller("calcul");
  }, 180);
}

/* ---------------- Billet : aides ---------------- */
function pas(nom, valeur, unite, minOk, maxOk, moins, plus){
  return `<div class="jours">
    <button type="button" class="pas" onclick="${nom}(-1)" aria-label="${moins}" ${minOk?"disabled":""}>−</button>
    <output><b>${valeur}</b><span>${unite}</span></output>
    <button type="button" class="pas" onclick="${nom}(1)" aria-label="${plus}" ${maxOk?"disabled":""}>+</button>
  </div>`;
}
// Le premier élément manquant, dit avec le ton du jeu
function manque(){
  const c = S.cadre;
  const presents = S.solo ? [0] : tous();
  if (presents.some(i => !nomDe(i).trim())) return S.solo ? "Le contrôleur demande ton prénom. Il insiste."
    : nb() === 2 ? "Le contrôleur demande vos deux prénoms. Il insiste." : `Le contrôleur compte ${nb()} voyageurs et pas autant de prénoms. Il recompte.`;
  if (c[0] == null) return "Et le vélo ? Il attend dans l'entrée, il veut savoir s'il vient.";
  if (c[1] == null) return "Combien de kilomètres avant que les mollets déposent un préavis de grève ?";
  if (c[3] == null) return "Le budget, même au doigt mouillé. Personne ne juge, à part le pigeon.";
  return "";
}
// « Ah ouais ? » : beaucoup de train pour peu de jours, sans couchette
function alerteDistance(){
  const c = S.cadre;
  if (c[0] == null || c[0] === 0 || c[1] == null || c[4]) return "";
  const h = HEURES[c[1]] / 60, j = c[2];
  if (h <= j * 2) return "";
  return j === 1
    ? `Ah ouais ? ${fmtH(HEURES[c[1]])} de train pour une seule journée ? Vous allez surtout visiter le wagon-bar.`
    : `Ah ouais ? ${fmtH(HEURES[c[1]])} de train pour ${j} jours ? Ça fait loin pour pas longtemps, quand même. Le train couchette peut vous faire gagner une nuit.`;
}

/* ---------------- Actions ---------------- */
function demarrer(solo){
  S.solo = solo; S.invite = false;
  if (solo && nb() > 2) S.joueurs = S.joueurs.slice(0, 2);   // le mode lien reste à deux
  aller("billet");
}
function ajouterJoueur(){ if (nb() < MAX_JOUEURS){ S.joueurs.push(nouveauJoueur()); rendre(); const el = document.getElementById("n" + (nb() - 1)); if (el) el.focus(); } }
function retirerJoueur(i){ if (i >= 2){ S.joueurs.splice(i, 1); rendre(); } }
function regler(i, k){
  const avant = S.cadre[0];
  S.cadre[i] = k;
  if (i === 0 && (k === 0) !== (avant === 0)) { S.cadre[1] = k === 0 ? null : 2; }   // km à vélo, ou heures de train (2 h par défaut)
  if (i === 0 && avant == null && k !== 0) S.cadre[1] = 2;
  if (i === 0 && k === 0) S.cadre[4] = 0;
  rendre();
}
function jours(n){ S.cadre[2] = Math.min(5, Math.max(1, S.cadre[2] + n)); rendre(); }
function heures(n){ S.cadre[1] = Math.min(HEURES.length - 1, Math.max(0, S.cadre[1] + n)); rendre(); }
function majBouton(){
  const m = manque();
  document.getElementById("compo").disabled = !!m;
  document.getElementById("manque").textContent = m || "Billet complet. Le composteur trépigne.";
}
function composter(){
  S.joueurs.forEach(p => p.nom = p.nom.trim());
  const f = document.querySelector(".billet"); f.classList.add("composte");
  tirerVariantes();   // un tirage par partie
  setTimeout(() => { S.joueur = 0; S.scene = 0; S.joueurs.forEach(p => { p.rep = []; p.bonus = []; }); aller("scene"); }, 750);
}
function repondre(k, btn){
  btn.classList.add("choisi");
  setTimeout(() => {
    const rep = S.joueurs[S.joueur].rep;
    rep[S.scene] = k; rep.length = S.scene + 1;
    if (S.scene < SCENES.length - 1){ S.scene++; rendre(); return; }
    if (S.invite) aller("calcul");
    else if (S.solo) aller("envoi");
    else if (S.joueur < nb() - 1) aller("passe");
    else aller("calcul");
  }, 180);
}
function validerInvite(){ S.joueurs[1].nom = document.getElementById("nB").value.trim() || "Joueur 2"; S.joueur = 1; S.scene = 0; S.joueurs[1].rep = []; aller("scene"); }
function memoriserAffichees(){ const v = S.verdict; [v.match, v.pepite, v.gros].forEach(d => d && S.deja.push(d.id)); }
function garder(id){ S.garde = DESTINATIONS.find(d => d.id === id); marquerGarde(id); memoriserAffichees(); aller("calcul"); }
function relancer(){
  S.relances++;
  if (S.relances >= 6){
    // Impasse volontaire : plus aucun bouton. On efface le lien pour qu'un rechargement reparte de l'accueil.
    try { history.replaceState(null, "", location.pathname); } catch(e){}
    aller("impasse"); return;
  }
  if (S.relances % 3 === 0){ aller("doute"); return; }
  relancerQuandMeme();
}
function relancerQuandMeme(){ memoriserAffichees(); aller("calcul"); }
function recommencerTest(){
  S.deja = []; S.garde = null; S.arbitre = null; S.relances = 0; S.verdict = null;
  S.joueurs.forEach(p => p.bonus = []); S.bonusFait = false; S.duels = null;
  if (!S.invite) tirerVariantes();   // on recommence avec des scènes pas encore jouées
  S.scene = 0;
  if (S.invite){ S.joueurs[1].rep = []; S.joueur = 1; }
  else { S.joueurs.forEach(p => p.rep = []); S.joueur = 0; }
  aller("scene");
}
function viderCarnet(btn){
  if (btn.dataset.ok){ ecrireCarnet([]); rendre(); return; }
  btn.dataset.ok = 1; btn.textContent = "Sûr ? Touche encore pour tout effacer";
}

/* --- Cartes retournables, photos, choix final --- */
function retourner(id){
  const c = document.getElementById("carte-" + id); if (!c) return;
  const ret = c.classList.toggle("retournee");
  c.querySelector(".recto").setAttribute("aria-hidden", ret);
  c.querySelector(".verso").setAttribute("aria-hidden", !ret);
  if (ret) chargerPhoto(id);
}
const PHOTOS = {};
async function chargerPhoto(id){
  const fig = document.getElementById("photo-" + id); if (!fig || fig.dataset.ok) return;
  fig.dataset.ok = 1;
  const d = DESTINATIONS.find(x => x.id === id), q = (ENVIE[id] && ENVIE[id].wp) || d.ot || OT_PROPRE(d.n);
  try {
    if (!PHOTOS[id]){
      const url = "https://fr.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1&prop=pageimages%7Cinfo&inprop=url&pithumbsize=900&gsrsearch=" + encodeURIComponent(q);
      const r = await fetch(url); const j = await r.json();
      const page = j.query && Object.values(j.query.pages)[0];
      if (!page || !page.thumbnail) return;
      PHOTOS[id] = {src: page.thumbnail.source, page: page.fullurl, titre: page.title};
    }
    const ph = PHOTOS[id], img = new Image();
    img.alt = ph.titre; img.decoding = "async"; img.src = ph.src;
    img.onload = () => {
      fig.innerHTML = "";
      fig.appendChild(img);
      const cap = document.createElement("figcaption");
      const a = document.createElement("a"); a.href = ph.page; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Photo : Wikipédia";
      cap.appendChild(a); fig.appendChild(cap);
    };
  } catch(e){ /* pas de réseau : la carte postale reste affichée */ }
}
function choisir(k){
  S.final = S.verdict[k];
  const c = lireCarnet(), e = c.find(x => x.id === S.final.id && x.duo === duo());
  if (e){ e.choisie = true; e.garde = true; } else c.unshift({id:S.final.id, role:"Destination choisie", duo:duo(), date:new Date().toLocaleDateString("fr-FR"), garde:true, choisie:true});
  ecrireCarnet(c);
  aller("final");
}
function annoncer(){
  const d = S.final;
  const texte = `C'est décidé, cap sur ${OT_PROPRE(d.n)} ! Départ ${d.g}, ${S.cadre[2]} jour${S.cadre[2]>1?"s":""}.`;
  if (navigator.share){ navigator.share({title:"Où qu'on va ?", text:texte}).catch(() => {}); return; }
  navigator.clipboard.writeText(texte).then(() => toast("Message copié. Colle-le où tu veux."), () => toast(texte));
}

/* --- Médiation --- */
function ouvrirMediation(){ aller("mediation"); }
function appliquerMediation(){ S.arbitre = S.med.gagnant; memoriserAffichees(); S.med = null; aller("calcul"); }
const LEURRES = ["FROMENT","FRAMBOISE","FORMAGE","FROMAGER ?","FAUX MAGE","FROTTAGE","PAS ENCORE"];
function duelPrep(){
  S.med = {mot:"Posez vos pouces", messages:{}, fini:false, pret:false, paire: pairePlusOpposee()};
  aller("duel");
  let etapes = 2 + Math.floor(Math.random()*4);
  const suite = () => {
    if (!S.med || S.med.fini) return;
    if (etapes-- > 0){ S.med.mot = LEURRES[Math.floor(Math.random()*LEURRES.length)]; S.med.pret = false; }
    else { S.med.mot = "FROMAGE"; S.med.pret = true; majMot(); return; }
    majMot(); S.med.t = setTimeout(suite, 700 + Math.random()*900);
  };
  S.med.t = setTimeout(() => { S.med.mot = "Attention…"; majMot(); S.med.t = setTimeout(suite, 900); }, 900);
}
function majMot(){ const el = document.getElementById("mot"); if (el) el.textContent = S.med.mot; }
function duelTape(j){
  const m = S.med; if (!m || m.fini) return;
  const autre = m.paire[0] === j ? m.paire[1] : m.paire[0];
  clearTimeout(m.t); m.fini = true;
  if (m.pret){ m.gagnant = j; m.perdant = autre; m.messages[j] = "Premier sur le fromage !"; m.messages[autre] = "Trop lent"; m.mot = "FROMAGE"; }
  else { m.gagnant = autre; m.perdant = j; m.messages[j] = "Faux départ !"; m.messages[autre] = "Gagné par forfait"; m.mot = m.mot + " ≠ FROMAGE"; }
  rendre();
}
function chifoumiDebut(){ S.med = {manche: 0}; chifoumiManche(tous()); }
function chifoumiManche(participants){
  S.med = {...S.med, participants: [...participants], tour: 0, choix: {}, etape: "choix", manche: (S.med.manche || 0) + 1, resultat: null};
  aller("chifoumi");
}
function chifoumiChoix(k){
  const m = S.med; m.choix[m.participants[m.tour]] = k;
  if (m.tour < m.participants.length - 1){ m.tour++; m.etape = "passe"; rendre(); return; }
  const armes = new Set(m.participants.map(i => m.choix[i]));
  if (armes.size !== 2) m.resultat = {egalite: true};
  else {
    const [x, y] = [...armes], arme = CHIFOUMI[x].bat === y ? x : y;
    m.resultat = {arme, gagnants: m.participants.filter(i => m.choix[i] === arme)};
  }
  m.etape = "resultat"; rendre();
}

/* --- Partage --- */
function partagerLien(complet){
  const texte = complet ? "Le verdict est tombé : on va où ?" : `Où qu'on va ? ${nomDe(0)} te lance un défi de week-end.`;
  partager(lien(complet), texte);
}
async function partager(url, texte){
  if (navigator.share){ try { await navigator.share({title:"Où qu'on va ?", text:texte, url}); return; } catch(e){ if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); toast("Lien copié. Colle-le dans un message."); }
  catch(e){ toast("Copie le lien à la main."); }
}
function toast(m){ const t = document.createElement("div"); t.className = "toast"; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }

/* ---------------- Démarrage ---------------- */
lireLien();
rendre();
