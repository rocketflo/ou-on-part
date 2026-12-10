/* =========================================================
   « Où on part ? » — MOTEUR DU JEU
   Aucune donnée ne quitte le navigateur : tout tient dans le lien.
   ========================================================= */

const AXES = ["de","ac","na","vi","ga","cu","in"];
const AXE_NOM = {de:"Peignoir", ac:"Mollets", na:"Écorce", vi:"Terrasse", ga:"Fourchette", cu:"Panneau explicatif", in:"Bizarrerie"};
const AXE_ENVIE = {
  de:"une baignoire", ac:"en baver dans une côte", na:"faire un câlin à un arbre",
  vi:"une terrasse bruyante", ga:"manger jusqu'à 15 h", cu:"lire tous les panneaux du musée",
  in:"dormir dans un endroit louche"
};
const COMPROMIS = [
  "Compromis officiel : on fera les deux, dans le désordre.",
  "Le jury suggère une baignoire au sommet d'une côte. On vérifie si ça existe.",
  "Solution retenue : chacun son samedi matin, on se retrouve pour le dîner.",
  "Arbitrage : celui qui perd porte le pique-nique.",
  "Médiation en cours. Une vache a été désignée comme arbitre."
];
const CALCULS = ["Consultation des vaches…","Pesée des fromages…","Interrogatoire du contrôleur…","Comparaison des peignoirs…","Mesure du dénivelé…","Verdict imminent."];

const KM  = [80, 150, 250, 999];
const TPS = [90, 120, 180, 99999];
const BUD = [300, 600, 1000, 999999];

const CADRE = [
  {k:"mode",   q:"Le vélo, dans tout ça ?", o:["On part à vélo depuis Paris","Train + vélo","Sans vélo"]},
  {k:"temps",  q:null, o:null},
  {k:"duree",  q:"Combien de temps ?", o:["Un week-end","Un long week-end"]},
  {k:"budget", q:"Budget pour deux, tout compris ?", o:["Moins de 300 €","300 à 600 €","600 à 1 000 €","On ne compte pas"]}
];
function questionTemps(mode){
  return mode === 0
    ? {q:"Jusqu'où à vélo ?", o:["80 km max","150 km max","250 km max","On est des machines"]}
    : {q:"Combien de train, au maximum ?", o:["1 h 30","2 h","3 h","Peu importe"]};
}

/* ---------------- État ---------------- */
const S = {
  ecran: "accueil",
  solo: true,          // true = lien à envoyer ; false = même écran
  invite: false,       // ouvert depuis un lien reçu
  cadre: [null,null,null,null],
  etapeCadre: 0,
  nomA: "", nomB: "",
  repA: [], repB: [],
  joueur: "A",
  scene: 0,
  deja: [],            // destinations déjà proposées (relance)
  garde: null,         // destination « plutôt dans cet esprit »
  verdict: null
};

const $app = () => document.getElementById("app");
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------------- Lien (encodage) ---------------- */
function lien(complet){
  const p = new URLSearchParams();
  p.set("c", S.cadre.join(""));
  p.set("a", S.nomA); p.set("ra", S.repA.join(""));
  if (complet){ p.set("b", S.nomB); p.set("rb", S.repB.join("")); }
  return location.origin + location.pathname + "#" + p.toString();
}
function lireLien(){
  if (!location.hash || location.hash.length < 3) return false;
  const p = new URLSearchParams(location.hash.slice(1));
  const c = p.get("c"), ra = p.get("ra");
  if (!c || !ra || c.length !== 4) return false;
  S.cadre = c.split("").map(Number);
  S.nomA = p.get("a") || "Joueur 1";
  S.repA = ra.split("").map(Number);
  if (p.get("rb")){
    S.nomB = p.get("b") || "Joueur 2";
    S.repB = p.get("rb").split("").map(Number);
    S.ecran = "calcul";
  } else {
    S.invite = true;
    S.ecran = "invite";
  }
  return true;
}

/* ---------------- Profils ---------------- */
function profil(rep){
  const v = {}; AXES.forEach(a => v[a] = 0.5);
  rep.forEach((ri, si) => {
    const r = SCENES[si] && SCENES[si].r[ri];
    if (r) for (const a in r.p) v[a] += r.p[a];
  });
  AXES.forEach(a => v[a] = Math.max(0, v[a]));
  return v;
}
function norm(v){
  const s = Math.sqrt(AXES.reduce((t,a) => t + (v[a]||0)**2, 0)) || 1;
  const o = {}; AXES.forEach(a => o[a] = (v[a]||0)/s); return o;
}
function parts(v){
  const s = AXES.reduce((t,a) => t + v[a], 0) || 1;
  const o = {}; AXES.forEach(a => o[a] = v[a]/s); return o;
}
function dot(u, w){ return AXES.reduce((t,a) => t + u[a]*w[a], 0); }
function indicesLogement(){
  const n = {};
  [[S.repA],[S.repB]].forEach(([rep]) => rep.forEach((ri,si) => {
    const r = SCENES[si] && SCENES[si].r[ri];
    if (r && r.lg) n[r.lg] = (n[r.lg]||0) + 1;
  }));
  return Object.keys(n).sort((x,y) => n[y]-n[x]);
}
const MOTS_LG = {bain:/bain/i, cheminee:/chemin|poêle/i, roulotte:/roulotte/i, cabane:/cabane/i, refuge:/refuge|alpage|chalet|yourte/i};
function choisirLogement(d, indices){
  for (const k of indices){
    const hit = d.l.find(l => MOTS_LG[k].test(l));
    if (hit) return hit;
  }
  return d.l[0];
}

/* ---------------- Cadre & budget ---------------- */
function duree(){ return S.cadre[2] === 1 ? "long" : "we"; }
function budgetDe(d){
  let m = S.cadre[2] === 1 ? 1.6 : 1;
  if (S.cadre[0] === 0) m *= 0.8;               // à vélo depuis Paris : pas de billet aller
  return [d.b[0]*m, d.b[1]*m];
}
function dansBudget(d, marge = 1){ return budgetDe(d)[0] <= BUD[S.cadre[3]] * marge; }
function dansCadre(d){
  if (d.d && !d.d.includes(duree())) return false;
  if (S.cadre[0] === 0) return d.km != null && d.km <= KM[S.cadre[1]];
  return d.t <= TPS[S.cadre[1]];
}
function dansCadreLarge(d){
  if (S.cadre[0] === 0) return true;
  const cap = TPS[S.cadre[1]];
  return cap > 9000 || d.t <= cap + 180;
}

/* ---------------- Croisement ---------------- */
function calculerVerdict(){
  // On accentue les penchants marqués (carré) pour éviter que les destinations « fourre-tout » gagnent toujours
  const accent = (v) => { const o = {}; AXES.forEach(a => o[a] = v[a]*v[a]); return norm(o); };
  let pA = accent(profil(S.repA)), pB = accent(profil(S.repB));
  const graine = S.repA.join("") + S.repB.join("") + S.cadre.join("");
  if (S.garde){
    const g = norm(S.garde.p);
    const mix = (p) => { const o = {}; AXES.forEach(a => o[a] = p[a] + 0.35*g[a]); return norm(o); };
    pA = mix(pA); pB = mix(pB);
  }
  const deja = new Set(S.deja);
  const notes = DESTINATIONS.filter(d => !deja.has(d.id)).map(d => {
    const nd = norm(d.p);
    const sA = dot(pA, nd), sB = dot(pB, nd);
    let s = 0.6*Math.min(sA,sB) + 0.4*(sA+sB)/2;
    if (S.cadre[0] < 2 && d.vv) s += S.cadre[0] === 0 ? 0.05 : 0.03;
    s += hasard(d.id + graine) * 0.05;   // petite variété, mais même verdict pour les mêmes réponses
    if (d.pr) s -= 0.1;
    return {d, s};
  }).sort((x,y) => y.s - x.s);

  const pris = new Set();
  const prendre = (filtre) => { const r = notes.find(n => !pris.has(n.d.id) && filtre(n.d)); if (r) pris.add(r.d.id); return r ? r.d : null; };

  const match = prendre(d => dansCadre(d) && dansBudget(d))
             || prendre(d => dansCadre(d))
             || prendre(() => true);
  const pepite = prendre(d => d.c && dansCadre(d) && dansBudget(d, 1.25))
              || prendre(d => d.c && dansCadreLarge(d))
              || prendre(d => dansCadre(d));
  const gros = prendre(d => dansCadreLarge(d) && (!dansCadre(d) || !dansBudget(d)))
            || prendre(() => true);

  return {match, pepite, gros, pA: profil(S.repA), pB: profil(S.repB)};
}

function hasard(txt){ let h = 2166136261; for (const c of txt){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }

function desaccords(){
  const a = parts(profil(S.repA)), b = parts(profil(S.repB));
  const diff = AXES.map(x => ({x, v: a[x]-b[x]}));
  const plusA = [...diff].sort((p,q) => q.v-p.v);
  const plusB = [...diff].sort((p,q) => p.v-q.v);
  const lignes = [];
  for (let i = 0; i < 2; i++){
    if (plusA[i].v > 0.06 && -plusB[i].v > 0.06)
      lignes.push(`<b>${esc(S.nomA)}</b> veut ${AXE_ENVIE[plusA[i].x]}, <b>${esc(S.nomB)}</b> veut ${AXE_ENVIE[plusB[i].x]}.`);
  }
  const compat = Math.round(100 * dot(norm(profil(S.repA)), norm(profil(S.repB))));
  const graine = (S.repA.join("") + S.repB.join("")).split("").reduce((t,c) => t + Number(c), 0);
  return {lignes, compat, compromis: COMPROMIS[graine % COMPROMIS.length]};
}

/* ---------------- Carnet (localStorage) ---------------- */
const CLE = "ouonpart.carnet.v1";
function lireCarnet(){ try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch(e){ return []; } }
function ecrireCarnet(c){ try { localStorage.setItem(CLE, JSON.stringify(c)); } catch(e){} }
function noterCarnet(v){
  const c = lireCarnet(), duo = `${S.nomA} & ${S.nomB}`, date = new Date().toISOString().slice(0,10);
  [["match","Le match"],["pepite","La pépite"],["gros","Le gros coup"]].forEach(([k,role]) => {
    const d = v[k]; if (!d) return;
    if (!c.some(e => e.id === d.id && e.duo === duo)) c.unshift({id:d.id, role, duo, date, garde:false});
  });
  ecrireCarnet(c.slice(0, 200));
}
function marquerGarde(id){
  const c = lireCarnet(), duo = `${S.nomA} & ${S.nomB}`;
  const e = c.find(x => x.id === id && x.duo === duo); if (e) e.garde = true;
  ecrireCarnet(c);
}

/* ---------------- Formatage ---------------- */
function fmtTemps(d){
  const h = Math.floor(d.t/60), m = d.t % 60;
  const s = h === 0 ? `${m} min` : `${h} h${m ? " " + String(m).padStart(2,"0") : ""}`;
  return (d.ap ? "≈ " : "") + s;
}
const r50 = n => Math.round(n/50)*50;
function fmtBudget(d){ const [a,b] = budgetDe(d); return `≈ ${r50(a)} – ${r50(b)} €`; }
function regleVelo(d){ return REGLES_VELO[["TGV","INTL","NUIT","IDF"].includes(d.tr) ? d.tr : d.r] || REGLES_VELO._; }
function fiab(d){
  if (VERIFIES.includes(d.id)) return `<span class="fiab ok">trajet vérifié déc. 2026</span>`;
  if (d.ap) return `<span class="fiab">trajet approximatif</span>`;
  return "";
}

/* ---------------- Rendu ---------------- */
function rendre(){
  const f = ECRANS[S.ecran]; $app().innerHTML = f();
  window.scrollTo(0,0);
  const foc = $app().querySelector("[data-focus]"); if (foc) foc.focus();
}
function aller(e){ S.ecran = e; rendre(); }

function entete(manche, titre){
  return `<header class="entete"><span class="manche">${manche}</span><h2>${titre}</h2></header>`;
}

const ECRANS = {
  accueil(){
    const n = lireCarnet().length;
    return `
    <section class="accueil">
      <div class="billet-titre">
        <p class="surtitre">Jeu de week-end · départ Paris</p>
        <h1>Où on<br>part&nbsp;?</h1>
        <p class="chapo">Trois manches, douze questions absurdes, et un verdict qui vous met d'accord. Ou presque.</p>
      </div>
      <div class="actions">
        <button class="btn btn-plein" onclick="demarrer(true)">Je joue et j'envoie le lien</button>
        <button class="btn" onclick="demarrer(false)">On joue ensemble, sur ce téléphone</button>
        ${n ? `<button class="btn btn-lien" onclick="aller('carnet')">Le carnet · ${n} idée${n>1?"s":""}</button>` : ""}
      </div>
      <p class="mini">Aucun compte, aucune donnée envoyée : vos réponses voyagent dans le lien.</p>
    </section>`;
  },

  noms(){
    return `
    ${entete("Avant de commencer","Qui joue ?")}
    <form class="pile" onsubmit="event.preventDefault(); validerNoms()">
      <label class="champ"><span>${S.solo ? "Ton prénom" : "Joueur 1"}</span>
        <input id="nA" maxlength="20" required value="${esc(S.nomA)}" data-focus autocomplete="given-name"></label>
      ${S.solo ? "" : `<label class="champ"><span>Joueur 2</span>
        <input id="nB" maxlength="20" required value="${esc(S.nomB)}"></label>`}
      <button class="btn btn-plein" type="submit">C'est parti</button>
    </form>`;
  },

  cadre(){
    const i = S.etapeCadre;
    const c = i === 1 ? questionTemps(S.cadre[0]) : CADRE[i];
    return `
    ${entete(`Manche 1 · Le cadre · ${i+1}/4`, c.q)}
    <div class="pile">
      ${c.o.map((o,k) => `<button class="choix ${S.cadre[i]===k?"actif":""}" onclick="choisirCadre(${k})">${o}</button>`).join("")}
    </div>
    ${i>0 ? `<button class="retour" onclick="S.etapeCadre--; rendre()">← Retour</button>` : ""}`;
  },

  scene(){
    const si = S.scene, sc = SCENES[si];
    const nom = S.joueur === "A" ? S.nomA : S.nomB;
    const ordre = [0,1,2,3].map(k => (k + si) % 4);
    return `
    ${entete(`Manche 2 · ${esc(nom)} · scène ${si+1}/${SCENES.length}`, sc.q)}
    <div class="barre"><i style="width:${(si/SCENES.length)*100}%"></i></div>
    <div class="pile">
      ${ordre.map(k => `<button class="choix scene-choix" onclick="repondre(${k})">${sc.r[k].t}</button>`).join("")}
    </div>
    ${si>0 ? `<button class="retour" onclick="S.scene--; (S.joueur==='A'?S.repA:S.repB).pop(); rendre()">← Scène précédente</button>` : ""}`;
  },

  envoi(){
    const url = lien(false);
    return `
    ${entete("Profil scellé","Ton profil est dans l'enveloppe 🔒")}
    <p class="texte">Le jeu sait déjà des choses sur toi. Il ne dira rien tant que l'autre n'aura pas joué.</p>
    <div class="pile">
      <button class="btn btn-plein" onclick="partagerLien(false)">Envoyer le lien</button>
      <label class="champ"><span>Ou copie-le à la main</span><input readonly value="${esc(url)}" onclick="this.select()"></label>
    </div>
    <p class="mini">Elle joue de son côté, puis le verdict s'affiche chez elle, avec un lien à te renvoyer pour que tu le voies aussi.</p>
    <button class="retour" onclick="location.hash=''; location.reload()">← Accueil</button>`;
  },

  invite(){
    const t = questionTemps(S.cadre[0]);
    const lignes = [
      CADRE[0].o[S.cadre[0]], t.o[S.cadre[1]] + (S.cadre[0]===0 ? "" : " de train"),
      CADRE[2].o[S.cadre[2]], CADRE[3].o[S.cadre[3]]
    ];
    return `
    <section class="accueil">
      <div class="billet-titre">
        <p class="surtitre">Invitation · aller simple</p>
        <h1 class="h1-moyen">${esc(S.nomA)} te propose un week-end.</h1>
        <p class="chapo">Mais d'abord, douze questions très sérieuses.</p>
      </div>
      <div class="cadre-recap">
        <p class="manche">Le cadre fixé par ${esc(S.nomA)}</p>
        <ul>${lignes.map(l => `<li>${l}</li>`).join("")}</ul>
      </div>
      <form class="pile" onsubmit="event.preventDefault(); validerInvite()">
        <label class="champ"><span>Ton prénom</span><input id="nB" maxlength="20" required data-focus autocomplete="given-name"></label>
        <button class="btn btn-plein" type="submit">J'accepte le défi</button>
      </form>
    </section>`;
  },

  passe(){
    return `
    <section class="accueil passe">
      <div class="billet-titre">
        <p class="surtitre">Changement de joueur</p>
        <h1 class="h1-moyen">Passe le téléphone à ${esc(S.nomB)}.</h1>
        <p class="chapo">${esc(S.nomA)}, détourne le regard. On te voit.</p>
      </div>
      <button class="btn btn-plein" onclick="S.joueur='B'; S.scene=0; aller('scene')">Je suis ${esc(S.nomB)}, je commence</button>
    </section>`;
  },

  calcul(){
    setTimeout(lancerCalcul, 30);
    return `<section class="calcul"><p class="manche">Manche 3 · Le verdict</p><p id="calc" class="calc-texte">${CALCULS[0]}</p><div class="barre"><i id="calcb" style="width:5%"></i></div></section>`;
  },

  verdict(){
    const v = S.verdict, dz = desaccords();
    const pa = parts(v.pA), pb = parts(v.pB);
    const ind = indicesLogement();
    const detente = (pa.de + pb.de)/2 >= 0.24;
    const carte = (d, role, sous) => {
      if (!d) return "";
      const lg = choisirLogement(d, ind);
      const titre = detente ? lg.charAt(0).toUpperCase()+lg.slice(1) : d.n;
      const sousTitre = detente ? `à ${d.n}` : "";
      return `
      <article class="carte carte-${role}">
        <div class="carte-tete"><span class="role">${sous}</span>${fiab(d)}</div>
        <h3>${esc(titre)}</h3>${sousTitre ? `<p class="sous">${esc(sousTitre)}</p>` : ""}
        <p class="accroche">${esc(d.x)}</p>
        <dl>
          <div><dt>Train</dt><dd>${esc(d.g)} → ${esc(d.a)} · ${fmtTemps(d)}</dd></div>
          <div><dt>Vélo</dt><dd>${d.km ? `≈ ${d.km} km depuis Paris. ` : ""}${regleVelo(d)}${d.vv ? ". Terrain vélo agréable" : ""}</dd></div>
          <div><dt>Budget</dt><dd>${fmtBudget(d)} pour deux</dd></div>
          ${detente ? "" : `<div><dt>Où dormir</dt><dd>${esc(lg)}</dd></div>`}
        </dl>
        <button class="btn btn-petit" onclick="garder('${d.id}')">Plutôt dans cet esprit → relancer</button>
      </article>`;
    };
    const barres = (p, nom) => {
      const top = AXES.map(a => [a, p[a]]).sort((x,y) => y[1]-x[1]).slice(0,3);
      return `<div class="profil"><p class="profil-nom">${esc(nom)}</p>${top.map(([a,x]) =>
        `<div class="pbar"><span>${AXE_NOM[a]}</span><i style="--w:${Math.round(x*100)}%"></i><em>${Math.round(x*100)} %</em></div>`).join("")}</div>`;
    };
    return `
    ${entete("Manche 3 · Le verdict", `${esc(S.nomA)} & ${esc(S.nomB)}`)}
    <section class="duo">
      <p class="compat">Compatibilité week-end : <b>${dz.compat} %</b></p>
      <div class="profils">${barres(pa, S.nomA)}${barres(pb, S.nomB)}</div>
      ${dz.lignes.length ? `<div class="desaccords">${dz.lignes.map(l => `<p>${l}</p>`).join("")}<p class="compromis">${dz.compromis}</p></div>`
                         : `<div class="desaccords"><p>Aucun désaccord détecté. C'est suspect.</p></div>`}
    </section>
    ${S.garde ? `<p class="mini">Relance dans l'esprit de « ${esc(S.garde.n)} ».</p>` : ""}
    ${carte(v.match, "match", "Le match")}
    ${carte(v.pepite, "pepite", "La pépite")}
    ${carte(v.gros, "gros", "Le gros coup · un jour, peut-être")}
    <div class="pile fin">
      <button class="btn" onclick="relancer()">Aucun ne nous tente, on relance</button>
      <button class="btn btn-plein" onclick="partagerLien(true)">${S.invite ? `Renvoyer le verdict à ${esc(S.nomA)}` : "Partager ce verdict"}</button>
      <button class="btn btn-lien" onclick="aller('carnet')">Ouvrir le carnet</button>
      <button class="btn btn-lien" onclick="location.hash=''; location.reload()">Nouvelle partie</button>
    </div>
    <p class="mini">Temps de trajet et règles vélo indicatifs : vérifie sur SNCF Connect avant de réserver.</p>`;
  },

  carnet(){
    const c = lireCarnet();
    const parId = Object.fromEntries(DESTINATIONS.map(d => [d.id, d]));
    return `
    ${entete("Le carnet", "Toutes les idées déjà sorties")}
    ${c.length ? `<ul class="carnet">${c.map(e => { const d = parId[e.id]; if (!d) return "";
      return `<li class="${e.garde?"garde":""}"><div><b>${esc(d.n)}</b>${e.garde?" ★":""}<span>${esc(e.role)} · ${esc(e.duo)} · ${e.date}</span></div><p>${esc(d.x)}</p></li>`; }).join("")}</ul>
      <button class="btn btn-lien" id="vider" onclick="viderCarnet(this)">Vider le carnet</button>`
      : `<p class="texte">Rien encore. Le carnet se remplit tout seul à chaque verdict.</p>`}
    <button class="retour" onclick="S.verdict ? aller('verdict') : aller('accueil')">← Retour</button>`;
  }
};

/* ---------------- Actions ---------------- */
function demarrer(solo){ S.solo = solo; S.invite = false; aller("noms"); }
function validerNoms(){
  S.nomA = document.getElementById("nA").value.trim() || "Joueur 1";
  if (!S.solo) S.nomB = document.getElementById("nB").value.trim() || "Joueur 2";
  S.etapeCadre = 0; aller("cadre");
}
function choisirCadre(k){
  S.cadre[S.etapeCadre] = k;
  if (S.etapeCadre === 0) S.cadre[1] = null;
  if (S.etapeCadre < 3){ S.etapeCadre++; rendre(); }
  else { S.joueur = "A"; S.scene = 0; S.repA = []; aller("scene"); }
}
function repondre(k){
  const rep = S.joueur === "A" ? S.repA : S.repB;
  rep[S.scene] = k; rep.length = S.scene + 1;
  if (S.scene < SCENES.length - 1){ S.scene++; rendre(); return; }
  if (S.joueur === "A"){
    if (S.solo) aller("envoi"); else { S.repB = []; aller("passe"); }
  } else aller("calcul");
}
function validerInvite(){
  S.nomB = document.getElementById("nB").value.trim() || "Joueur 2";
  S.joueur = "B"; S.scene = 0; S.repB = []; aller("scene");
}
function lancerCalcul(){
  let i = 0;
  const t = setInterval(() => {
    i++;
    const el = document.getElementById("calc"), b = document.getElementById("calcb");
    if (el && i < CALCULS.length){ el.textContent = CALCULS[i]; b.style.width = (i/(CALCULS.length-1))*100 + "%"; }
    if (i >= CALCULS.length){ clearInterval(t); S.verdict = calculerVerdict(); noterCarnet(S.verdict); aller("verdict"); }
  }, 380);
}
function memoriserAffichees(){ const v = S.verdict; [v.match, v.pepite, v.gros].forEach(d => d && S.deja.push(d.id)); }
function garder(id){
  S.garde = DESTINATIONS.find(d => d.id === id);
  marquerGarde(id); memoriserAffichees(); aller("calcul");
}
function relancer(){ memoriserAffichees(); aller("calcul"); }
function viderCarnet(btn){
  if (btn.dataset.ok){ ecrireCarnet([]); rendre(); return; }
  btn.dataset.ok = 1; btn.textContent = "Sûr ? Touche encore pour tout effacer";
}
function partagerLien(complet){
  const texte = complet ? "Le verdict est tombé : on part où ?" : `Où on part ? ${S.nomA} te lance un défi de week-end.`;
  partager(lien(complet), texte);
}
async function partager(url, texte){
  if (navigator.share){ try { await navigator.share({title:"Où on part ?", text:texte, url}); return; } catch(e){ if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); toast("Lien copié. Colle-le dans un message."); }
  catch(e){ toast("Copie le lien affiché à la main."); }
}
function toast(m){
  const t = document.createElement("div"); t.className = "toast"; t.textContent = m;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}

/* ---------------- Démarrage ---------------- */
lireLien();
rendre();
