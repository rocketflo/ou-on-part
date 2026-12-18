/* =========================================================
   « Où qu'on va ? » — CONTENU DU JEU
   ---------------------------------------------------------
   Tu peux éditer ce fichier sans toucher à jeu.js.

   AXES DU PROFIL (clés courtes) :
     de = détente   ac = actif     na = nature   vi = ville
     ga = gastro    cu = culture   in = insolite

   CHAMPS D'UNE DESTINATION :
     id    identifiant unique (sans espace, ne jamais le changer : sert au carnet)
     n     nom affiché
     g     gare parisienne de départ
     a     gare d'arrivée (et indications)
     t     temps de train en minutes (meilleur trajet courant)
     tr    type de train : TER | TGV | IDF | INTL | NUIT
     r     région (sert aux règles vélo) : HDF NOR CVL BFC GE IDF PDL BRE NAQ ARA PACA OCC
     km    distance approximative à vélo depuis Paris (null = pas raisonnable)
     vv    1 = terrain vélo agréable (voie verte, plat, itinéraire balisé)
     b     budget indicatif pour 2, séjour de 2 jours / 1 nuit : [min, max] en euros
           (le jeu l'adapte au nombre de jours : ≈ 40 % de train, ≈ 60 % par nuit)
     ot    (facultatif) nom à chercher pour l'office de tourisme
     p     profil : { axe: 0 à 3 }
     c     1 = coin confidentiel (candidat « pépite »)
     pr    1 = trop près de Paris / déjà connu (léger malus)
     d     ["long"] = demande au moins 3 jours (les trains de nuit demandent 2 jours et l'option couchette)
     l     idées de logement
     x     accroche
     ap    1 = temps de trajet approximatif (non revérifié en déc. 2026)

   FIABILITÉ : les temps marqués « vérifié » ont été contrôlés sur
   SNCF Connect / horaires en décembre 2026. Les budgets sont des
   estimations (train A/R pour 2 + 1 nuit + repas). Tout est indicatif.
   ========================================================= */

const VERIFIES = ["touquet","mers","fecamp","nice","aveyron","bruges","cologne","bale","lausanne","stuttgart","barcelone","somme","perche","vezelay","laon","dieppe","nivernais","ardennes","briare","jura","granville","croisic"];

const DESTINATIONS = [
  // ---------- GARE DU NORD ----------
  {id:"somme", n:"Baie de Somme", g:"Paris Nord", a:"Noyelles-sur-Mer", t:105, tr:"TER", r:"HDF", km:200, vv:1, b:[300,500], p:{na:3,ac:2,ga:1,de:1}, l:["maison de pêcheur à Saint-Valery","cabane d'observation des oiseaux"], x:"Les phoques ont une meilleure vie que toi. Va vérifier sur place."},
  {id:"amiens", n:"Amiens & hortillonnages", g:"Paris Nord", a:"Amiens", t:65, tr:"TER", r:"HDF", km:140, b:[250,420], p:{vi:2,cu:2,na:1,de:1,in:1}, l:["péniche amarrée","maison d'hortillon au bord de l'eau"], x:"Des jardins flottants où l'on circule en barque. Venise, mais avec des poireaux."},
  {id:"lille", n:"Lille", g:"Paris Nord", a:"Lille-Flandres", t:62, tr:"TGV", r:"HDF", km:230, b:[300,550], p:{vi:3,ga:2,cu:2}, l:["loft dans une ancienne filature","hôtel dans le Vieux-Lille"], x:"Une ville où l'on commande une carbonade à 11 h sans que personne ne juge."},
  {id:"laon", n:"Laon, la ville perchée", g:"Paris Nord", a:"Laon", t:95, tr:"TER", r:"HDF", km:150, c:1, b:[220,400], p:{cu:3,in:1,ac:1}, l:["chambre d'hôtes dans les remparts","gîte au pied de la cathédrale"], x:"Seize bœufs sculptés trônent en haut de la cathédrale. Personne ne t'expliquera vraiment pourquoi."},
  {id:"opale", ot:"Wimereux", n:"Côte d'Opale (Wimereux)", g:"Paris Nord", a:"Boulogne-sur-Mer", t:165, ap:1, tr:"TER", r:"HDF", km:260, b:[320,550], p:{na:3,ac:2,ga:1}, l:["villa balnéaire 1900","maison face à la Manche"], x:"Le vent te décoiffe gratuitement, et le cap Gris-Nez fournit l'Angleterre en fond d'écran."},
  {id:"compiegne", n:"Compiègne & Pierrefonds", g:"Paris Nord", a:"Compiègne", t:45, tr:"TER", r:"HDF", km:85, vv:1, b:[200,380], p:{na:2,cu:2,ac:2}, l:["chambre d'hôtes en lisière de forêt","maison forestière"], x:"Un château qui a l'air d'un décor de film, parce qu'il en a servi. Et une forêt entière à arpenter à vélo."},
  {id:"gerberoy", n:"Gerberoy & pays de Bray", g:"Paris Nord", a:"Beauvais (puis vélo)", t:80, ap:1, tr:"TER", r:"HDF", km:105, vv:1, c:1, b:[220,400], p:{de:2,na:2,cu:1,in:1}, l:["maison à colombages","roulotte dans un pré"], x:"Un village peuplé principalement de roses, posé sur l'Avenue Verte Paris-Londres."},
  {id:"bruxelles", n:"Bruxelles", g:"Paris Nord", a:"Bruxelles-Midi", t:85, ap:1, tr:"INTL", r:"INTL", km:null, b:[400,700], p:{vi:3,ga:2,cu:2,in:2}, l:["appartement Art nouveau","hôtel dans les Marolles"], x:"Le surréalisme y est une compétence administrative. Et la frite, une religion d'État."},
  {id:"gand", n:"Gand", g:"Paris Nord", a:"Gent-Sint-Pieters (via Bruxelles ou Lille)", t:150, ap:1, tr:"INTL", r:"INTL", km:null, c:1, b:[450,750], p:{vi:2,cu:3,ga:1,in:1}, l:["péniche-hôtel sur la Lys","maison de guilde"], x:"Bruges sans les cars de touristes, avec des étudiants à vélo à la place."},
  {id:"amsterdam", n:"Amsterdam", g:"Paris Nord", a:"Amsterdam Centraal", t:200, ap:1, tr:"INTL", r:"INTL", km:null, vv:1, b:[800,1300], p:{vi:3,cu:2,in:2,ac:1}, l:["house-boat sur un canal","hôtel étroit de quatre étages"], x:"Plus de vélos que d'habitants. Enfin des gens qui te comprennent."},

  // ---------- EUROPE (carte d'identité suffisante, pas de passeport) ----------
  {id:"bruges", n:"Bruges", g:"Paris Nord", a:"Brugge (via Bruxelles-Midi)", t:170, tr:"INTL", r:"INTL", km:null, vv:1, b:[450,750], p:{cu:3,de:2,in:1}, l:["maison à pignon sur un canal","chambre d'hôtes dans une ancienne brasserie"], x:"Une ville-maquette où les cygnes ont le statut de fonctionnaires. Les frites, elles, sont en CDI."},
  {id:"anvers", n:"Anvers", g:"Paris Nord", a:"Antwerpen-Centraal (via Bruxelles)", t:125, ap:1, tr:"INTL", r:"INTL", km:null, c:1, b:[450,750], p:{vi:3,cu:2,in:1,ga:1}, l:["loft sur les docks","hôtel dans un ancien couvent"], x:"Une gare surnommée la cathédrale des chemins de fer, et des diamantaires qui ne te regarderont pas. Va voir quand même."},
  {id:"rotterdam", n:"Rotterdam", g:"Paris Nord", a:"Rotterdam Centraal", t:160, ap:1, tr:"INTL", r:"INTL", km:null, vv:1, c:1, b:[550,900], p:{vi:3,in:3,cu:1}, l:["chambre dans une maison-cube","hôtel sur un ancien paquebot"], x:"Des maisons en forme de cubes penchés et un marché couvert en forme d'arche. L'architecture locale a perdu un pari."},
  {id:"cologne", n:"Cologne", g:"Paris Nord", a:"Köln Hbf", t:200, tr:"INTL", r:"INTL", km:null, b:[500,850], p:{vi:2,cu:2,ga:2,in:1}, l:["chambre avec vue sur la cathédrale","appartement dans le quartier belge"], x:"Une cathédrale de 157 mètres et une bière servie dans des verres minuscules qu'on remplit sans te demander. Dis stop en posant ton sous-verre dessus."},
  {id:"heidelberg", n:"Heidelberg", g:"Paris Est", a:"Heidelberg (via Mannheim)", t:210, ap:1, tr:"INTL", r:"INTL", km:null, c:1, b:[500,850], p:{cu:2,de:2,na:2,ac:1}, l:["chambre dans la vieille ville","auberge au bord du Neckar"], x:"Un château en ruine, un chemin des philosophes et un tonneau de 220 000 litres dans la cave. Les philosophes buvaient beaucoup."},
  {id:"stuttgart", n:"Stuttgart & vignes du Neckar", g:"Paris Est", a:"Stuttgart Hbf", t:191, tr:"INTL", r:"INTL", km:null, c:1, b:[500,850], p:{vi:2,ga:2,cu:1,de:1}, l:["chambre chez un vigneron souabe","hôtel près des thermes"], x:"Des vignes en pleine ville et des bains minéraux parmi les plus anciens d'Europe. Ils fabriquent aussi des voitures, paraît-il."},
  {id:"foretnoire", n:"Forêt-Noire (Fribourg)", g:"Paris Est", a:"Freiburg im Breisgau (via Strasbourg)", t:225, ap:1, tr:"INTL", r:"INTL", km:null, vv:1, c:1, b:[600,1000], p:{na:3,ac:2,ga:1,de:1}, l:["chalet en bois avec poêle","auberge de forêt avec sauna"], x:"Des sapins, des coucous et un gâteau au kirsch qui a sa propre forêt. Rien n'est noir, tout est vert."},
  {id:"bale", n:"Bâle", g:"Paris Gare de Lyon", a:"Basel SBB", t:184, tr:"INTL", r:"INTL", km:null, b:[650,1100], p:{cu:3,vi:2,in:1,na:1}, l:["hôtel au bord du Rhin","chambre dans la vieille ville"], x:"En été, les Bâlois se jettent dans le Rhin avec leurs affaires dans un sac étanche en forme de poisson. On te prête le poisson."},
  {id:"lausanne", n:"Lausanne & Lavaux", g:"Paris Gare de Lyon", a:"Lausanne", t:223, tr:"INTL", r:"INTL", km:null, d:["long"], b:[800,1400], p:{na:2,ga:2,ac:2,de:1}, l:["chambre avec vue sur le Léman","maison vigneronne en terrasses"], x:"Des vignes en escalier qui plongent dans un lac. Chaque marche a son verre de chasselas."},
  {id:"zurich", n:"Zurich", g:"Paris Gare de Lyon", a:"Zürich HB (via Bâle)", t:244, ap:1, tr:"INTL", r:"INTL", km:null, d:["long"], b:[900,1600], p:{vi:2,na:2,de:2}, l:["chambre dans la vieille ville","bain flottant sur la Limmat"], x:"On s'y baigne en pleine ville, entre deux banques. L'eau est propre, les banques aussi, officiellement."},
  {id:"turin", n:"Turin", g:"Paris Gare de Lyon", a:"Torino Porta Susa", t:345, ap:1, tr:"INTL", r:"INTL", km:null, d:["long"], b:[700,1200], p:{ga:3,cu:2,vi:2}, l:["appartement sous les arcades","chambre dans un palais baroque"], x:"L'apéritif a été inventé ici, le chocolat aux noisettes aussi. Turin assume d'être la capitale de la gourmandise discrète."},
  {id:"barcelone", n:"Barcelone", g:"Paris Gare de Lyon", a:"Barcelona Sants", t:410, tr:"INTL", r:"INTL", km:null, d:["long"], b:[800,1400], p:{vi:3,cu:2,ga:2,de:1}, l:["appartement dans le Gòtic","chambre avec terrasse sur les toits"], x:"Une basilique en chantier depuis 1882, et des gens qui dînent à 22 h comme si c'était normal. C'est normal."},

  // ---------- FOURNÉE 1 (déc. 2026) : détente, insolite, vélo à moins de 80 km ----------
  {id:"bagnoles", ot:"Bagnoles-de-l'Orne", n:"Bagnoles-de-l'Orne", g:"Paris Montparnasse", a:"Argentan (puis car ou taxi, ≈ 30 km)", t:150, ap:1, tr:"TER", r:"NOR", km:null, c:1, b:[350,600], p:{de:3,na:2,cu:1}, l:["chambre Belle Époque près des thermes","cabane en forêt d'Andaine"], x:"Une ville thermale au bord d'un lac, des villas Belle Époque et une forêt tout autour. Ici, on vient officiellement pour ne rien faire."},
  {id:"touquet", ot:"Le Touquet-Paris-Plage", n:"Le Touquet-Paris-Plage", g:"Paris Nord", a:"Étaples-Le Touquet", t:130, tr:"TER", r:"HDF", km:null, vv:1, b:[400,750], p:{de:2,na:2,vi:1,ga:1,ac:1}, l:["villa anglo-normande dans la pinède","hôtel face à la mer"], x:"Une station balnéaire plantée dans une forêt de pins, et des chars à voile sur une plage immense. Paris-Plage, sans le périphérique."},
  {id:"mers", ot:"Mers-les-Bains", n:"Mers-les-Bains & Le Tréport", g:"Paris Nord", a:"Le Tréport-Mers-les-Bains", t:160, tr:"TER", r:"HDF", km:null, c:1, b:[300,550], p:{de:2,in:2,cu:1,na:1}, l:["villa Belle Époque à bow-window","chambre avec vue depuis la falaise"], x:"Des villas colorées qui rivalisent de balcons, et un funiculaire gratuit pour monter la falaise. La Picardie et la Normandie se partagent la plage."},
  {id:"guise", ot:"Guise", n:"Familistère de Guise & Thiérache", g:"Paris Nord", a:"Saint-Quentin (puis bus 521, ≈ 45 min)", t:150, ap:1, tr:"TER", r:"HDF", km:null, c:1, b:[250,450], p:{in:3,cu:3,na:1}, l:["chambre d'hôtes en Thiérache","gîte au bord de l'Oise"], x:"Un industriel du XIXe siècle a bâti un palais pour ses ouvriers, avec piscine et théâtre. Une utopie qui a vraiment existé, et qui se visite."},
  {id:"fecamp", n:"Fécamp", g:"Paris Saint-Lazare", a:"Fécamp (via Bréauté-Beuzeville)", t:160, tr:"TER", r:"NOR", km:null, b:[300,550], p:{cu:2,ga:2,na:2,in:1}, l:["maison de pêcheur sur le port","chambre en haut des falaises"], x:"Un palais néo-gothique construit pour une liqueur, des falaises vertigineuses et des harengs fumés. Fécamp ne fait pas dans la demi-mesure."},
  {id:"milly", ot:"Milly-la-Forêt", n:"Milly-la-Forêt & le Cyclop", g:"Paris Gare de Lyon (RER D)", a:"Maisse (puis ≈ 7 km à pied ou à vélo)", t:70, ap:1, tr:"IDF", r:"IDF", km:60, vv:1, c:1, b:[200,380], p:{in:3,na:2,cu:2,de:1}, l:["refuge de randonneurs en pleine forêt","chambre d'hôtes dans le village"], x:"Une tête géante de métal et de miroirs, haute de sept étages, cachée dans les bois. Elle ne se visite que d'avril à la Toussaint, le week-end."},
  {id:"fabuloserie", ot:"Charny Orée de Puisaye", n:"La Fabuloserie & la Puisaye", g:"Paris Bercy", a:"Joigny (puis ≈ 20 km en taxi)", t:85, ap:1, tr:"TER", r:"BFC", km:null, c:1, b:[280,480], p:{in:3,cu:2,de:1}, l:["gîte en Puisaye","chambre d'hôtes dans une longère"], x:"Un millier d'œuvres d'art brut faites par des bricoleurs de génie, et un manège rêvé par un ouvrier agricole. Le musée le plus étrange de l'Yonne."},
  {id:"rocheguyon", ot:"La Roche-Guyon", n:"La Roche-Guyon & le Vexin", g:"Paris Saint-Lazare", a:"Mantes-la-Jolie (puis bus 95-11)", t:75, ap:1, tr:"IDF", r:"IDF", km:70, vv:1, c:1, b:[220,420], p:{cu:2,na:2,in:1,ac:1}, l:["chambre d'hôtes sous la falaise","gîte dans un village du Vexin"], x:"Un château adossé à une falaise de craie, des salles creusées dans la roche et un potager de plus de 600 arbres fruitiers. Le Moyen Âge en version troglodyte."},
  {id:"chevreuse", ot:"Vallée de Chevreuse", n:"Vallée de Chevreuse", g:"Paris (RER B)", a:"Saint-Rémy-lès-Chevreuse", t:45, ap:1, tr:"IDF", r:"IDF", km:40, pr:1, b:[180,350], p:{na:2,ac:2,de:1,cu:1}, l:["chambre d'hôtes dans un ancien moulin","gîte au bord de l'Yvette"], x:"La côte des 17 Tournants, que tous les cyclistes parisiens ont maudite au moins une fois. Ensuite : châteaux, étangs et sieste méritée."},
  {id:"auvers", n:"Auvers-sur-Oise", g:"Paris Nord ou Saint-Lazare", a:"Auvers-sur-Oise (via Pontoise)", t:60, ap:1, tr:"IDF", r:"IDF", km:35, pr:1, b:[180,350], p:{cu:3,de:1,na:1}, l:["chambre d'hôtes au bord de l'Oise","maison de peintre"], x:"Van Gogh y a peint environ 70 toiles en 70 jours. Toi, tu as droit à un week-end et un carnet de croquis."},
  {id:"chantilly", ot:"Chantilly", n:"Chantilly & Senlis", g:"Paris Nord", a:"Chantilly-Gouvieux", t:25, ap:1, tr:"TER", r:"HDF", km:45, vv:1, b:[250,450], p:{cu:2,ga:2,na:2}, l:["chambre en lisière de forêt","hôtel dans les rues pavées de Senlis"], x:"Un château, des écuries plus grandes que bien des châteaux, et la crème qui porte le nom de la ville. Senlis juste à côté, pour les rues pavées."},
  {id:"enghien", n:"Enghien-les-Bains", g:"Paris Nord", a:"Enghien-les-Bains", t:15, ap:1, tr:"IDF", r:"IDF", km:15, pr:1, b:[200,400], p:{de:3,vi:1,in:1}, l:["hôtel au bord du lac avec spa","chambre avec vue sur le lac"], x:"Une station thermale à un quart d'heure de Paris, un lac, et un casino pour ceux qui veulent perdre autre chose que leur stress."},
  {id:"jumieges", ot:"Jumièges", n:"Jumièges & boucles de Seine", g:"Paris Saint-Lazare", a:"Rouen (puis car ou vélo, ≈ 25 km)", t:100, ap:1, tr:"TER", r:"NOR", km:160, vv:1, c:1, b:[250,450], p:{cu:2,na:2,de:1,ac:1}, l:["chambre d'hôtes dans une ferme normande","gîte au bord de la Seine"], x:"Des ruines d'abbaye immenses, des bacs gratuits pour traverser la Seine et des vergers à perte de vue. On vient pour l'abbaye, on reste pour le cidre."},
  {id:"veules", ot:"Veules-les-Roses", n:"Veules-les-Roses", g:"Paris Saint-Lazare", a:"Yvetot (puis car ou taxi, ≈ 25 km)", t:140, ap:1, tr:"TER", r:"NOR", km:null, c:1, b:[300,550], p:{de:2,na:2,in:1}, l:["chaumière au bord de la Veules","chambre face à la mer"], x:"Le plus petit fleuve de France, à peine plus d'un kilomètre, des cressonnières et des moulins. On le longe en une heure, on le raconte pendant des années."},

  // ---------- SAINT-LAZARE ----------
  {id:"giverny", n:"Giverny & Vernon", g:"Paris Saint-Lazare", a:"Vernon-Giverny", t:50, ap:1, tr:"TER", r:"NOR", km:80, vv:1, b:[220,420], p:{cu:2,de:2,na:2}, l:["chambre d'hôtes au bord de la Seine","maison de peintre"], x:"Monet a peint ses nénuphars environ 250 fois. Toi, tu as droit à un week-end."},
  {id:"rouen", n:"Rouen", g:"Paris Saint-Lazare", a:"Rouen Rive Droite", t:70, ap:1, tr:"TER", r:"NOR", km:135, b:[250,450], p:{vi:2,cu:3,ga:1}, l:["appartement à colombages","hôtel près de la cathédrale"], x:"La ville aux cent clochers, où les maisons penchent toutes, mais avec dignité."},
  {id:"andelys", n:"Les Andelys & Château-Gaillard", g:"Paris Saint-Lazare", a:"Gaillon-Aubevoye (puis vélo)", t:55, ap:1, tr:"TER", r:"NOR", km:100, vv:1, c:1, b:[220,400], p:{ac:2,na:2,cu:2}, l:["gîte dans une boucle de Seine","chambre avec vue sur la falaise"], x:"Richard Cœur de Lion a bâti ce château en deux ans. Toi, tu vas mettre un week-end à arriver en haut."},
  {id:"etretat", n:"Étretat & côte d'Albâtre", g:"Paris Saint-Lazare", a:"Le Havre ou Bréauté (puis bus)", t:150, ap:1, tr:"TER", r:"NOR", km:210, b:[350,600], p:{na:3,ac:1,de:1}, l:["villa normande avec vue","chambre d'hôtes dans une ferme cauchoise"], x:"Des falaises si photogéniques qu'elles devraient avoir un agent. Arsène Lupin y aurait planqué un trésor."},
  {id:"lehavre", n:"Le Havre", g:"Paris Saint-Lazare", a:"Le Havre", t:125, ap:1, tr:"TER", r:"NOR", km:200, c:1, b:[250,450], p:{vi:2,cu:3,in:2}, l:["appartement Perret avec vue mer","cabane de plage"], x:"Une ville entière en béton, classée à l'UNESCO. Si, si. Va voir, puis reviens t'excuser."},
  {id:"honfleur", n:"Honfleur & pays d'Auge", g:"Paris Saint-Lazare", a:"Lisieux (puis bus) ou Trouville", t:150, ap:1, tr:"TER", r:"NOR", km:200, b:[400,700], p:{ga:3,cu:2,de:2}, l:["chaumière avec cheminée","maison d'armateur sur le port"], x:"Camembert, pommeau, calvados : le régime local est simple et non négociable."},
  {id:"trouville", n:"Trouville-Deauville", g:"Paris Saint-Lazare", a:"Trouville-Deauville", t:120, ap:1, tr:"TER", r:"NOR", km:200, b:[400,800], p:{de:2,ga:2,vi:1,na:1}, l:["villa de bord de mer","hôtel Belle Époque"], x:"Trouville pour les crevettes, Deauville pour les pulls noués sur les épaules. Choisis ton camp."},
  {id:"cabourg", n:"Cabourg & Houlgate", g:"Paris Saint-Lazare", a:"Dives-Cabourg (via Deauville)", t:150, ap:1, tr:"TER", r:"NOR", km:null, b:[350,650], p:{de:3,na:1,cu:1}, l:["chambre avec vue sur la digue","villa balnéaire avec cheminée"], x:"Proust y trempait des madeleines face à la mer. Ça a donné 3 000 pages. Toi, une sieste."},
  {id:"caen", n:"Caen & plages du Débarquement", g:"Paris Saint-Lazare", a:"Caen", t:120, ap:1, tr:"TER", r:"NOR", km:240, b:[300,550], p:{cu:3,na:1,ac:1}, l:["chambre d'hôtes près d'Arromanches","hôtel au pied du château"], x:"L'Histoire avec un grand H, puis une teurgoule avec un grand T."},
  {id:"bayeux", n:"Bayeux", g:"Paris Saint-Lazare", a:"Bayeux", t:135, ap:1, tr:"TER", r:"NOR", km:null, b:[300,520], p:{cu:3,ga:1,de:1}, l:["manoir normand","chambre d'hôtes dans une ferme"], x:"Une BD de 70 mètres brodée il y a 950 ans. Attention, spoiler : à la fin, Guillaume gagne."},
  {id:"dieppe", n:"Dieppe & l'Avenue Verte", g:"Paris Saint-Lazare", a:"Dieppe (via Rouen)", t:136, tr:"TER", r:"NOR", km:245, vv:1, b:[280,480], p:{na:2,ac:2,ga:2}, l:["maison de pêcheur","chambre avec vue sur les galets"], x:"Terminus de l'Avenue Verte : tu peux littéralement y aller en pédalant depuis chez toi."},
  {id:"suisse_normande", ot:"Suisse normande", n:"Suisse normande", g:"Paris Saint-Lazare", a:"Caen (puis vélo ou bus)", t:150, ap:1, tr:"TER", r:"NOR", km:null, c:1, b:[280,480], p:{ac:3,na:3}, l:["gîte au bord de l'Orne","cabane perchée"], x:"Ni suisse ni vraiment montagne, mais ça grimpe assez pour que tes mollets protestent en normand."},
  {id:"cotentin", n:"Cotentin & Barfleur", g:"Paris Saint-Lazare", a:"Cherbourg", t:180, ap:1, tr:"TER", r:"NOR", km:null, c:1, b:[400,700], p:{na:3,ac:1,ga:1,in:1}, l:["phare reconverti","maison de granit avec poêle"], x:"Le bout du monde normand. Le vent y a ses habitudes, et des opinions."},
  {id:"granville", n:"Granville & îles Chausey", g:"Paris Montparnasse", a:"Granville", t:185, tr:"TER", r:"NOR", km:null, c:1, b:[400,700], p:{na:3,in:2,de:1}, l:["maison de pêcheur sur Chausey","villa dans la Haute-Ville"], x:"Un archipel qui apparaît et disparaît deux fois par jour. Comme ta motivation du dimanche."},
  {id:"msm", ot:"Mont-Saint-Michel", n:"Mont-Saint-Michel", g:"Paris Montparnasse", a:"Pontorson (via Rennes)", t:230, ap:1, tr:"TGV", r:"NOR", km:null, d:["long"], b:[500,900], p:{cu:3,in:2,na:1}, l:["nuit sur le Mont, après le départ des cars","ferme de moutons de prés-salés"], x:"Dormir sur le Mont, c'est l'avoir pour toi à 22 h. Toi, les mouettes et la marée."},

  // ---------- MONTPARNASSE ----------
  {id:"chartres", n:"Chartres", g:"Paris Montparnasse", a:"Chartres", t:62, ap:1, tr:"TER", r:"CVL", km:90, b:[220,400], p:{cu:3,vi:1,de:1}, l:["chambre d'hôtes dans la ville basse","maison au bord de l'Eure"], x:"Un bleu de vitrail que personne n'a su refaire depuis 800 ans. Pas même ta lessive."},
  {id:"perche", n:"Le Perche", g:"Paris Montparnasse", a:"Nogent-le-Rotrou", t:100, tr:"TER", r:"CVL", km:150, b:[350,550], p:{de:3,na:2,ga:2}, l:["longère avec cheminée","cabane perchée avec bain nordique"], x:"Collines douces, chevaux percherons et zéro réseau : ton téléphone va enfin se reposer, lui aussi."},
  {id:"rambouillet", ot:"Rambouillet", n:"Forêt de Rambouillet", g:"Paris Montparnasse", a:"Rambouillet", t:35, ap:1, tr:"IDF", r:"IDF", km:50, vv:1, pr:1, b:[180,350], p:{na:2,ac:2,de:1}, l:["cabane dans les arbres","gîte forestier"], x:"La forêt où chassaient les rois. Aujourd'hui, ce sont des cyclistes en lycra, mais l'esprit est le même."},
  {id:"lemans", n:"Le Mans", g:"Paris Montparnasse", a:"Le Mans", t:55, ap:1, tr:"TGV", r:"PDL", km:null, b:[220,400], p:{vi:2,cu:2,ga:1}, l:["appartement dans la Cité Plantagenêt","chambre d'hôtes"], x:"Célèbre pour une course de 24 heures, mais sa vieille ville se visite très lentement. Les rillettes aussi."},
  {id:"rennes", n:"Rennes", g:"Paris Montparnasse", a:"Rennes", t:90, ap:1, tr:"TGV", r:"BRE", km:null, b:[300,520], p:{vi:3,ga:2,cu:1}, l:["appartement à pans de bois","hôtel près des Lices"], x:"Un marché du samedi gigantesque et une galette-saucisse qui a son propre fan-club."},
  {id:"stmalo", n:"Saint-Malo & Dinard", g:"Paris Montparnasse", a:"Saint-Malo", t:140, ap:1, tr:"TGV", r:"BRE", km:null, b:[450,800], p:{na:2,cu:2,ga:2,de:1}, l:["chambre intra-muros","villa à Dinard"], x:"Corsaires, remparts et marées de 13 mètres. La mer n'est jamais là où tu l'as laissée."},
  {id:"nantes", n:"Nantes", g:"Paris Montparnasse", a:"Nantes", t:125, ap:1, tr:"TGV", r:"PDL", km:null, b:[350,600], p:{vi:3,in:3,cu:2}, l:["appartement sur l'île de Nantes","hôtel design"], x:"Un éléphant mécanique de 12 mètres se promène en ville. Les Nantais trouvent ça normal."},
  {id:"vannes", n:"Golfe du Morbihan", g:"Paris Montparnasse", a:"Vannes", t:155, ap:1, tr:"TGV", r:"BRE", km:null, b:[450,800], p:{na:3,de:2,ga:1}, l:["cabane flottante dans le golfe","longère avec bain nordique"], x:"Une mer intérieure avec, dit la légende, une île par jour de l'année. Le compte dépend des marées."},
  {id:"belleile", n:"Belle-Île-en-Mer", g:"Paris Montparnasse", a:"Auray (puis Quiberon et bateau)", t:270, ap:1, tr:"TGV", r:"BRE", km:null, d:["long"], b:[700,1200], p:{na:3,ac:2,de:2}, l:["maison de pêcheur à Sauzon","phare reconverti"], x:"Une citadelle, des aiguilles de rocher et le même vent qu'à l'époque de Monet."},
  {id:"croisic", n:"Le Croisic & marais salants", g:"Paris Montparnasse", a:"Le Croisic", t:205, tr:"TGV", r:"PDL", km:null, vv:1, c:1, b:[450,800], p:{na:2,ga:2,de:2,ac:1}, l:["maison de paludier","villa face à l'océan"], x:"Des paludiers récoltent le sel à la main entre des bassins géométriques. Un jeu vidéo apaisant, mais en vrai."},
  {id:"larochelle", n:"La Rochelle & île de Ré", g:"Paris Montparnasse", a:"La Rochelle", t:170, ap:1, tr:"TGV", r:"NAQ", km:null, vv:1, b:[500,900], p:{na:2,ac:2,de:2,vi:1,ga:1}, l:["maison de pêcheur à Ars-en-Ré","appartement sur le Vieux-Port"], x:"Des pistes cyclables partout et des ânes en culotte. L'île de Ré ne s'explique pas, elle se vit."},
  {id:"bordeaux", n:"Bordeaux", g:"Paris Montparnasse", a:"Bordeaux Saint-Jean", t:125, ap:1, tr:"TGV", r:"NAQ", km:null, b:[500,900], p:{vi:3,ga:3,cu:2}, l:["échoppe bordelaise","chambre dans un château viticole"], x:"Une ville qui a ravalé ses façades et ne s'en remet toujours pas. Vin compris, évidemment."},
  {id:"arcachon", n:"Arcachon & Cap Ferret", g:"Paris Montparnasse", a:"Arcachon", t:190, ap:1, tr:"TGV", r:"NAQ", km:null, b:[700,1300], p:{de:3,na:2,ga:2}, l:["cabane tchanquée sur pilotis","villa de la Ville d'Hiver"], x:"Une dune de 100 mètres, des huîtres à 9 h du matin et des cabanes sur pattes. On ne te demande rien d'autre."},
  {id:"biarritz", n:"Biarritz & Pays basque", g:"Paris Montparnasse", a:"Biarritz", t:255, ap:1, tr:"TGV", r:"NAQ", km:null, d:["long"], b:[800,1500], p:{de:2,ac:2,ga:2,vi:1}, l:["villa basque","chambre face aux surfeurs"], x:"Surf, pintxos et piment d'Espelette. Le plus loin possible sans changer de pays."},
  {id:"angers", n:"Angers", g:"Paris Montparnasse", a:"Angers Saint-Laud", t:90, ap:1, tr:"TGV", r:"PDL", km:null, b:[300,520], p:{cu:2,ga:2,de:1,vi:1}, l:["maison de tuffeau","chambre dans un hôtel particulier"], x:"Une tapisserie de l'Apocalypse de 100 mètres, puis du vin blanc pour s'en remettre."},
  {id:"saumur", n:"Saumur & troglodytes", g:"Paris Montparnasse", a:"Saumur (via Saint-Pierre-des-Corps)", t:135, ap:1, tr:"TGV", r:"PDL", km:null, vv:1, c:1, b:[300,550], p:{in:3,ga:2,cu:2,de:1}, l:["chambre troglodyte creusée dans le tuffeau","gîte de vigneron"], x:"Ici, on habite dans la roche, on cultive des champignons dans des grottes et on trouve ça chic."},
  {id:"marais", n:"Marais poitevin", g:"Paris Montparnasse", a:"Niort", t:135, ap:1, tr:"TGV", r:"NAQ", km:null, vv:1, c:1, b:[300,550], p:{na:3,de:2,ac:1}, l:["maison de maraîchin au bord d'une conche","cabane sur l'eau"], x:"La Venise verte : on s'y déplace en barque, et les canards ont la priorité."},
  {id:"touraine", n:"Touraine & Loire à vélo", g:"Paris Montparnasse", a:"Saint-Pierre-des-Corps (Tours)", t:70, ap:1, tr:"TGV", r:"CVL", km:null, vv:1, b:[320,600], p:{cu:3,ga:2,ac:2}, l:["chambre dans un château","maison troglodyte"], x:"Un château tous les dix kilomètres. Au bout d'un moment, tu dis « encore un château » comme on dit « encore un rond-point »."},

  // ---------- AUSTERLITZ ----------
  {id:"orleans", n:"Orléans & la Loire", g:"Paris Austerlitz", a:"Orléans", t:60, ap:1, tr:"TER", r:"CVL", km:130, vv:1, b:[220,400], p:{vi:2,cu:2,ac:1}, l:["péniche sur la Loire","appartement en centre-ville"], x:"Jeanne d'Arc à chaque coin de rue, et la Loire à vélo qui démarre au bout du quai."},
  {id:"blois", n:"Blois & Chambord", g:"Paris Austerlitz", a:"Blois-Chambord", t:90, ap:1, tr:"TER", r:"CVL", km:180, vv:1, b:[300,550], p:{cu:3,ac:2,na:1}, l:["gîte en lisière du domaine de Chambord","chambre d'hôtes à Blois"], x:"Chambord compte 282 cheminées. Tu peux en choisir une pour ta sieste."},
  {id:"amboise", n:"Amboise", g:"Paris Austerlitz", a:"Amboise", t:125, ap:1, tr:"TER", r:"CVL", km:null, vv:1, b:[350,600], p:{cu:3,ga:1,de:1}, l:["chambre troglodyte","maison vigneronne"], x:"Léonard de Vinci y a fini ses jours à inventer des trucs. Toi, tu peux y inventer un pique-nique."},
  {id:"sologne", n:"Sologne", g:"Paris Austerlitz", a:"Lamotte-Beuvron ou Salbris", t:90, ap:1, tr:"TER", r:"CVL", km:170, c:1, b:[300,550], p:{na:3,de:2,in:1}, l:["cabane sur pilotis au bord d'un étang","lodge en forêt"], x:"Des étangs, des cerfs et une tarte Tatin née d'une erreur. La région de l'échec réussi."},
  {id:"bourges", n:"Bourges & ses marais", g:"Paris Austerlitz", a:"Bourges", t:120, ap:1, tr:"TER", r:"CVL", km:240, c:1, b:[250,450], p:{cu:2,na:1,de:1,vi:1}, l:["maison à pans de bois","cabane dans les marais"], x:"Une cathédrale gigantesque, des potagers sur l'eau en pleine ville, et une ville qui ignore qu'elle est jolie."},
  {id:"briancon", ot:"Briançon", n:"Briançon, en train de nuit", g:"Paris Austerlitz", a:"Briançon", t:660, ap:1, tr:"NUIT", r:"PACA", km:null, b:[700,1200], p:{ac:3,na:3,in:3}, l:["chalet d'alpage","refuge gardé"], x:"Tu t'endors à Austerlitz, tu te réveilles dans les Alpes. Téléportation homologuée."},
  {id:"ariege", ot:"Foix", n:"L'Ariège, en train de nuit", g:"Paris Austerlitz", a:"Foix (ligne vers Ax suspendue depuis février 2026, à vérifier)", t:560, ap:1, tr:"NUIT", r:"OCC", km:null, b:[600,1100], p:{ac:2,na:3,de:2,in:2}, l:["cabane de berger","gîte avec bains chauds"], x:"Couchette, réveil en pleine montagne, bains chauds le soir. Le week-end que tu racontes encore en mars."},

  // ---------- GARE DE LYON / BERCY ----------
  {id:"fontainebleau", n:"Fontainebleau & Moret", g:"Paris Gare de Lyon", a:"Fontainebleau-Avon", t:40, ap:1, tr:"IDF", r:"IDF", km:70, vv:1, pr:1, b:[200,380], p:{ac:2,na:2,cu:1}, l:["gîte de grimpeurs","chambre d'hôtes à Moret-sur-Loing"], x:"Des rochers posés là comme si un géant avait renversé son sac. Des grimpeurs du monde entier viennent les tripoter."},
  {id:"provins", n:"Provins", g:"Paris Est", a:"Provins", t:85, ap:1, tr:"IDF", r:"IDF", km:90, pr:1, b:[200,380], p:{cu:2,in:2}, l:["chambre dans une maison médiévale","gîte dans la ville haute"], x:"Une cité médiévale où l'on vend de la confiture de roses et où les chevaliers ont des horaires de spectacle."},
  {id:"briare", n:"Briare & son pont-canal", g:"Paris Bercy", a:"Briare", t:93, tr:"TER", r:"CVL", km:160, vv:1, c:1, b:[250,450], p:{ac:2,na:2,in:1,de:1}, l:["péniche chambre d'hôtes","maison éclusière"], x:"Des bateaux qui traversent la Loire en volant au-dessus. On l'attribue à Eiffel. À tort."},
  {id:"sancerre", n:"Sancerre", g:"Paris Bercy", a:"Tracy-Sancerre ou Cosne", t:125, ap:1, tr:"TER", r:"CVL", km:null, vv:1, c:1, b:[300,550], p:{ga:3,de:2,na:1}, l:["gîte vigneron","chambre avec vue sur les vignes"], x:"Crottin de Chavignol et sancerre blanc. Le nom du fromage est une épreuve qu'il faut assumer."},
  {id:"guedelon", ot:"Guédelon Puisaye", n:"Guédelon & Puisaye", g:"Paris Bercy", a:"Briare ou Cosne (puis 30 à 40 km)", t:100, ap:1, tr:"TER", r:"CVL", km:null, c:1, b:[280,480], p:{in:3,cu:2,na:1}, l:["roulotte","gîte en Puisaye"], x:"Des gens bâtissent un château fort avec les techniques du XIIIe siècle. Depuis 1997. Ils ne sont pas pressés."},
  {id:"auxerre", n:"Auxerre & Chablis", g:"Paris Bercy", a:"Auxerre Saint-Gervais", t:110, ap:1, tr:"TER", r:"BFC", km:170, vv:1, b:[280,480], p:{ga:2,cu:2,ac:1}, l:["chambre d'hôtes au bord de l'Yonne","maison vigneronne à Chablis"], x:"Des vignes, une rivière, une cathédrale : le kit week-end bourguignon, notice fournie."},
  {id:"nivernais", n:"Canal du Nivernais", g:"Paris Bercy", a:"Clamecy", t:160, tr:"TER", r:"BFC", km:210, vv:1, c:1, b:[280,500], p:{ac:2,na:3,de:2}, l:["maison éclusière","bateau habitable sans permis"], x:"Une voie verte au bord d'un canal où les écluses vont plus vite que toi. Et c'est très bien comme ça."},
  {id:"vezelay", n:"Vézelay & Morvan", g:"Paris Bercy", a:"Sermizelles-Vézelay ou Avallon", t:160, tr:"TER", r:"BFC", km:220, b:[350,600], p:{ac:2,na:2,cu:2,ga:1}, l:["chambre d'hôtes chez un vigneron","gîte au bord du lac des Settons"], x:"Les pèlerins montaient là-haut à pied. Toi, tu as un vélo et des excuses."},
  {id:"dijon", n:"Dijon", g:"Paris Gare de Lyon", a:"Dijon-Ville", t:95, ap:1, tr:"TGV", r:"BFC", km:null, b:[300,520], p:{vi:2,ga:3,cu:2}, l:["hôtel particulier","appartement près des Halles"], x:"Moutarde, kir, pain d'épices et une chouette porte-bonheur à caresser. Dijon a ses priorités."},
  {id:"beaune", n:"Beaune & côte de Nuits", g:"Paris Bercy", a:"Beaune", t:140, ap:1, tr:"TER", r:"BFC", km:null, vv:1, b:[450,850], p:{ga:3,ac:2,cu:1}, l:["chambre dans un domaine viticole","maison vigneronne"], x:"La voie des vignes à vélo : des grands crus à chaque virage. Le seul circuit où ralentir est encouragé."},
  {id:"jura", n:"Arbois & le Jura", g:"Paris Gare de Lyon", a:"Arbois (via Dole ou Mouchard)", t:190, tr:"TGV", r:"BFC", km:null, c:1, b:[350,600], p:{ga:3,na:2,ac:1}, l:["ferme comtoise avec poêle","chalet en forêt"], x:"Vin jaune, comté de 36 mois et Pasteur qui y a grandi. Ici, même les microbes sont fiers."},
  {id:"besancon", n:"Besançon & vallée du Doubs", g:"Paris Gare de Lyon", a:"Besançon-Viotte", t:150, ap:1, tr:"TGV", r:"BFC", km:null, c:1, b:[300,520], p:{cu:2,na:2,vi:1,ac:1}, l:["appartement dans la Boucle","gîte au bord du Doubs"], x:"Une citadelle de Vauban avec des babouins dedans. Oui. Des babouins."},
  {id:"lyon", n:"Lyon", g:"Paris Gare de Lyon", a:"Lyon Part-Dieu", t:120, ap:1, tr:"TGV", r:"ARA", km:null, b:[450,800], p:{vi:3,ga:3,cu:2}, l:["appartement à la Croix-Rousse","hôtel dans le Vieux-Lyon"], x:"Capitale de la gastronomie, où une quenelle peut avoir la taille d'un avant-bras. Prévois la sieste."},
  {id:"annecy", n:"Annecy", g:"Paris Gare de Lyon", a:"Annecy", t:225, ap:1, tr:"TGV", r:"ARA", km:null, d:["long"], vv:1, b:[700,1300], p:{na:3,de:2,ac:2}, l:["chalet au bord du lac","cabane flottante"], x:"Un lac si turquoise que les photos ont l'air retouchées. Elles ne le sont pas."},
  {id:"vercors", n:"Vercors", g:"Paris Gare de Lyon", a:"Grenoble (puis bus)", t:185, ap:1, tr:"TGV", r:"ARA", km:null, d:["long"], b:[500,900], p:{ac:3,na:3}, l:["gîte d'alpage","yourte sur les hauts plateaux"], x:"Une forteresse de falaises. Les vaches y ont une meilleure vue que n'importe quel bureau parisien."},
  {id:"marseille", n:"Marseille & Calanques", g:"Paris Gare de Lyon", a:"Marseille Saint-Charles", t:200, ap:1, tr:"TGV", r:"PACA", km:null, b:[700,1300], p:{na:2,vi:2,ac:2,ga:2}, l:["cabanon dans une calanque","appartement au Panier"], x:"Les Calanques à pied, puis une bouillabaisse qui exige un débat préalable sur la recette."},
  {id:"avignon", n:"Avignon & Luberon", g:"Paris Gare de Lyon", a:"Avignon TGV", t:160, ap:1, tr:"TGV", r:"PACA", km:null, b:[600,1100], p:{cu:3,ga:2,de:1}, l:["mas provençal avec piscine","chambre dans les remparts"], x:"Les papes y ont vécu soixante-dix ans. Le pont, lui, s'arrête au milieu, et c'est voulu."},
  {id:"geneve", n:"Genève & lac Léman", g:"Paris Gare de Lyon", a:"Genève Cornavin", t:190, ap:1, tr:"INTL", r:"INTL", km:null, b:[900,1500], p:{vi:2,na:2,de:2}, l:["chambre avec vue sur le jet d'eau","chalet côté Salève"], x:"Lac, montagnes, chocolat, et un jet d'eau de 140 mètres qui ne sert absolument à rien."},

  // ---------- TRAINS DE NUIT (option « train couchette ») et longues distances ----------
  {id:"nice", ot:"Nice", n:"Nice, en train de nuit", g:"Paris Austerlitz", a:"Nice-Ville", t:734, tr:"NUIT", r:"PACA", km:null, b:[700,1200], p:{vi:2,de:2,na:1,ga:1,in:1}, l:["chambre avec vue sur la baie des Anges","appartement dans le Vieux-Nice"], x:"Tu t'endors à Austerlitz, tu te réveilles devant la Méditerranée. Le petit-déjeuner a un goût de socca."},
  {id:"pyrenees", ot:"Cauterets", n:"Pyrénées, en train de nuit", g:"Paris Austerlitz", a:"Lourdes ou Tarbes", t:620, ap:1, tr:"NUIT", r:"OCC", km:null, c:1, b:[600,1000], p:{na:3,ac:3,de:1}, l:["chalet à Cauterets","refuge au pont d'Espagne"], x:"Couchette, réveil au pied des montagnes, cascades à la place du café. Les isards ne disent pas bonjour, c'est normal."},
  {id:"collioure", ot:"Collioure", n:"Collioure, en train de nuit", g:"Paris Austerlitz", a:"Collioure (ligne Paris–Cerbère)", t:660, ap:1, tr:"NUIT", r:"OCC", km:null, b:[650,1100], p:{de:2,cu:2,na:2,ga:1}, l:["maison de pêcheur catalane","chambre avec vue sur le clocher-phare"], x:"Un clocher les pieds dans l'eau, des anchois, et des peintres qui s'y sont tous arrêtés. Ligne quotidienne surtout en été."},
  {id:"aveyron", ot:"Conques", n:"Aveyron & Conques, en train de nuit", g:"Paris Austerlitz", a:"Rodez", t:701, tr:"NUIT", r:"OCC", km:null, c:1, b:[550,950], p:{cu:2,na:2,ga:2,in:1}, l:["chambre d'hôtes dans un buron","maison de pierre à Conques"], x:"Le musée Soulages, l'aligot qui file sur deux mètres et Conques, village de carte postale. Le train ne circule pas tous les jours."},
  {id:"rocamadour", ot:"Rocamadour", n:"Rocamadour & Padirac, en train de nuit", g:"Paris Austerlitz", a:"Rocamadour-Padirac", t:560, ap:1, tr:"NUIT", r:"OCC", km:null, c:1, b:[550,950], p:{in:2,cu:2,na:2}, l:["cabane perchée dans le causse","gîte en pierre sèche"], x:"Une ville accrochée à la falaise et une rivière souterraine qu'on visite en barque. Le Lot fait les choses en vertical."},
  {id:"toulouse", n:"Toulouse", g:"Paris Montparnasse", a:"Toulouse-Matabiau", t:265, ap:1, tr:"TGV", r:"OCC", km:null, b:[550,950], p:{vi:3,ga:2,cu:1}, l:["appartement en brique rose","chambre au bord de la Garonne"], x:"La ville rose, où le cassoulet est un sujet sérieux et où l'on te répondra « peuchère » sans que tu saches pourquoi."},
  {id:"sete", n:"Sète", g:"Paris Gare de Lyon", a:"Sète (via Montpellier)", t:230, ap:1, tr:"TGV", r:"OCC", km:null, c:1, b:[550,950], p:{ga:3,de:2,na:1,in:1}, l:["maison de pêcheur sur un canal","cabane sur l'étang de Thau"], x:"Des joutes nautiques où l'on se fait tomber à l'eau avec une lance, des tielles et des huîtres de Bouzigues. Sète ne fait rien comme les autres."},
  {id:"nimes", ot:"Nîmes", n:"Nîmes & pont du Gard", g:"Paris Gare de Lyon", a:"Nîmes Centre", t:175, ap:1, tr:"TGV", r:"OCC", km:null, b:[500,850], p:{cu:3,de:1,na:1}, l:["chambre dans un hôtel particulier","mas au bord du Gardon"], x:"Des arènes romaines en état de marche et un aqueduc qui tient debout depuis 2 000 ans. Les Romains bâtissaient pour durer, toi tu pars trois jours."},
  {id:"camargue", ot:"Arles", n:"Arles & Camargue", g:"Paris Gare de Lyon", a:"Arles (via Avignon)", t:225, ap:1, tr:"TGV", r:"PACA", km:null, vv:1, c:1, b:[550,950], p:{na:3,cu:2,in:1}, l:["mas camarguais","cabane de gardian"], x:"Des flamants roses, des chevaux blancs et des taureaux noirs : la Camargue a choisi sa palette et n'en démord pas."},

  // ---------- GARE DE L'EST ----------
  {id:"reims", n:"Reims", g:"Paris Est", a:"Reims", t:46, ap:1, tr:"TGV", r:"GE", km:145, b:[300,550], p:{ga:3,cu:2,vi:1}, l:["chambre dans une maison de champagne","appartement près de la cathédrale"], x:"Des crayères creusées par les Romains, qu'on visite une coupe à la main. Les Romains auraient approuvé."},
  {id:"epernay", n:"Épernay & montagne de Reims", g:"Paris Est", a:"Épernay", t:75, ap:1, tr:"TER", r:"GE", km:140, vv:1, b:[350,650], p:{ga:3,ac:2,na:1}, l:["cabane dans les vignes","chambre chez un vigneron"], x:"Une avenue sous laquelle dorment des millions de bouteilles. Marche doucement, tu pourrais les réveiller."},
  {id:"marne", ot:"Château-Thierry", n:"La Marne à vélo jusqu'au champagne", g:"Paris Est", a:"Château-Thierry", t:60, ap:1, tr:"TER", r:"HDF", km:95, vv:1, c:1, b:[220,420], p:{ac:3,ga:2,na:2}, l:["chambre d'hôtes chez un vigneron","gîte au bord de la Marne"], x:"Suivre la Marne depuis Paris jusqu'aux vignes. Ton seul GPS : la rivière."},
  {id:"troyes", n:"Troyes & forêt d'Orient", g:"Paris Est", a:"Troyes", t:90, ap:1, tr:"TER", r:"GE", km:170, vv:1, c:1, b:[250,450], p:{cu:2,na:2,vi:1,ac:1}, l:["maison à pans de bois","cabane au bord du lac d'Orient"], x:"Le centre-ville a la forme d'un bouchon de champagne. Coïncidence ? Les Troyens disent que non."},
  {id:"der", n:"Lac du Der", g:"Paris Est", a:"Saint-Dizier ou Vitry-le-François", t:130, ap:1, tr:"TER", r:"GE", km:null, vv:1, c:1, b:[250,450], p:{na:3,de:2,in:1}, l:["cabane d'observation des grues","gîte sur la digue"], x:"En automne, des dizaines de milliers de grues cendrées s'y arrêtent. Elles font plus de bruit que ta coloc."},
  {id:"ardennes", n:"Ardennes & voie verte de la Meuse", g:"Paris Est", a:"Charleville-Mézières", t:103, tr:"TGV", r:"GE", km:null, vv:1, c:1, b:[280,500], p:{ac:3,na:3,in:1}, l:["cabane dans les bois au-dessus de la Meuse","gîte d'ardoisier"], x:"La Meuse fait des méandres, la voie verte les suit, et les sangliers te regardent passer, perplexes."},
  {id:"metz", n:"Metz", g:"Paris Est", a:"Metz-Ville", t:85, ap:1, tr:"TGV", r:"GE", km:null, b:[280,500], p:{vi:2,cu:3}, l:["appartement près du Centre Pompidou","chambre dans la vieille ville"], x:"Une gare qui ressemble à un château et un musée qui ressemble à un chapeau. Metz assume."},
  {id:"nancy", n:"Nancy", g:"Paris Est", a:"Nancy", t:95, ap:1, tr:"TGV", r:"GE", km:null, b:[280,500], p:{vi:2,cu:3,ga:1}, l:["appartement Art nouveau","hôtel place Stanislas"], x:"La plus belle place du monde, d'après les Nancéiens. La bergamote, d'après tout le monde."},
  {id:"strasbourg", n:"Strasbourg", g:"Paris Est", a:"Strasbourg", t:110, ap:1, tr:"TGV", r:"GE", km:null, vv:1, b:[400,700], p:{vi:3,ga:2,cu:2,ac:1}, l:["chambre au-dessus d'une winstub","appartement à la Petite France"], x:"Une ville où l'on dit « bonjour » et « santé » à peu près au même rythme."},
  {id:"colmar", n:"Colmar & route des vins", g:"Paris Est", a:"Colmar", t:140, ap:1, tr:"TGV", r:"GE", km:null, vv:1, b:[450,800], p:{ga:3,cu:1,de:1,ac:1}, l:["maison à colombages dans la Petite Venise","gîte vigneron à Riquewihr"], x:"Des maisons couleur bonbon et des villages-boîtes à musique. Ça pique les yeux, puis on s'habitue."},
  {id:"vosges", n:"Vosges & Gérardmer", g:"Paris Est", a:"Remiremont ou Épinal (puis bus)", t:180, ap:1, tr:"TGV", r:"GE", km:null, c:1, b:[400,700], p:{na:3,ac:2,de:2}, l:["chalet avec bain nordique","ferme-auberge"], x:"Sapins, lacs et repas marcaire. Tu repars avec deux kilos de plus et zéro regret."},
  {id:"luxembourg", n:"Luxembourg", g:"Paris Est", a:"Luxembourg", t:125, ap:1, tr:"INTL", r:"INTL", km:null, c:1, b:[450,800], p:{vi:2,in:2,cu:1,na:1}, l:["hôtel dans la Ville Haute","gîte dans le Mullerthal"], x:"Un pays entier où les transports en commun sont gratuits. Tu peux le traverser pour zéro euro."}
];

/* ---------- RÈGLES VÉLO (par type de train / région) ---------- */
const REGLES_VELO = {
  TGV:  "TGV : vélo démonté en housse gratuit, ou place vélo à réserver (≈ 10 €) sur certains trains",
  INTL: "Vélo démonté en housse ; place vélo payante selon l'opérateur",
  NUIT: "Train de nuit : place vélo à réserver (payante)",
  IDF:  "Transilien : vélo gratuit, hors heures de pointe en semaine",
  HDF:  "TER Hauts-de-France : vélo gratuit (réservation gratuite sur certaines lignes en saison)",
  NOR:  "TER Normandie : réservation vélo gratuite obligatoire",
  CVL:  "TER Rémi : réservation vélo payante le week-end et en été",
  BFC:  "TER Bourgogne : réservation vélo gratuite obligatoire",
  GE:   "TER Grand Est : réservation vélo gratuite obligatoire",
  _:    "Vélo à bord selon les règles régionales"
};

/* ---------- LES SCÈNES ----------
   Dans l'ordre du séjour : départ, arrivée, samedi, dimanche, retour, souvenir.
   quand  = repère affiché au-dessus de la question (séjour de 2 jours ou plus)
   quand1 = repère pour une sortie d'une journée
   q1     = (facultatif) question adaptée à une sortie d'une journée
   Chaque réponse : t = texte, p = effet sur le profil,
   lg = indice de logement (bain, cheminee, roulotte, cabane, refuge),
   tsv = texte de remplacement en mode sans vélo ; alt = scène de remplacement sans vélo ;
   v0 = repères et questions pour le mode « à vélo depuis Paris » ; tv = texte pour le mode « train + vélo ».
   ATTENTION : changer l'ordre des scènes rend les anciens liens partagés incohérents. */
const SCENES = [
  {quand:"Vendredi, 18 h", quand1:"Samedi, 7 h", q:"Un pigeon voyageur atterrit sur ton bureau : « Départ dans 10 minutes. » Tu emportes :",
   q1:"Un pigeon voyageur tape à ta fenêtre : « Départ dans 10 minutes. » Tu emportes :", r:[
    {t:"un plaid et un livre, le reste est négociable", p:{de:2}, lg:"cheminee"},
    {t:"une chambre à air et trois barres de céréales", tsv:"des chaussures de marche et trois barres de céréales", p:{ac:2,na:1}},
    {t:"un tire-bouchon. Par principe.", p:{ga:2}},
    {t:"un guide du patrimoine roman de 1974, trouvé chez un bouquiniste", p:{cu:2,in:1}}
  ]},
  {quand:"Vendredi, 19 h, dans le train", quand1:"Samedi, 8 h, dans le train", q:"Le train démarre. Ta phrase pour lancer le week-end :", q1:"Le train démarre. Ta phrase pour lancer la journée :",
   v0:{quand:"Vendredi, 19 h, en selle", quand1:"Samedi, 8 h, en selle", q:"Premier coup de pédale. Ta phrase pour lancer le week-end :", q1:"Premier coup de pédale. Ta phrase pour lancer la journée :"}, r:[
    {t:"« On ne met pas de réveil. »", p:{de:2}},
    {t:"« C'est juste derrière la colline. » (c'est faux)", p:{ac:2,na:1}},
    {t:"« Tu as réservé où, ce soir ? »", p:{vi:2,ga:1}},
    {t:"« Attends… c'est quoi, ce truc ? »", p:{in:2,cu:1}}
  ]},
  {quand:"Vendredi, 22 h, à l'arrivée", quand1:"Samedi, 9 h, à l'arrivée", q:"Tu ne peux dormir que dans un seul de ces endroits :",
   q1:"Pour la sieste de l'après-midi, tu ne peux choisir qu'un seul de ces endroits :", r:[
    {t:"une cabane perchée avec un bain fumant sur la terrasse", p:{de:2,na:1}, lg:"cabane"},
    {t:"une roulotte ayant appartenu (paraît-il) à un dompteur d'ours", p:{in:3}, lg:"roulotte"},
    {t:"un appartement au-dessus d'une boulangerie, odeur de croissant incluse", p:{vi:2,ga:1}},
    {t:"un refuge à 1 800 m où il faut mériter sa soupe", p:{ac:2,na:2}, lg:"refuge"}
  ]},
  {quand:"Samedi, 10 h", quand1:"Samedi, 10 h", q:"Le guide local, très sérieux, te propose une activité :", r:[
    {t:"une visite de caves avec dégustation « pédagogique »", p:{ga:2,cu:1}},
    {t:"40 km de voie verte « plutôt plats » (selon lui)", tsv:"15 km de sentier « plutôt plat » (selon lui)", p:{ac:2,na:1}},
    {t:"un atelier de poterie animé par un philosophe en sandales", p:{in:2,cu:1}},
    {t:"rien. Le guide est vexé. Tu assumes pleinement.", p:{de:3}}
  ]},
  {quand:"Samedi, 12 h 30", quand1:"Samedi, 12 h 30", q:"Un inconnu en cape te tend une carte au trésor. Tu…", r:[
    {t:"la plies en avion : tu as rendez-vous avec une sieste", p:{de:2}},
    {t:"suis le chemin, même s'il traverse une forêt et deux vaches méfiantes", p:{na:2,ac:1}},
    {t:"demandes s'il y a un bistrot au point X", p:{ga:2}},
    {t:"exiges d'abord une datation au carbone 14", p:{cu:1,in:1}}
  ]},
  {quand:"Samedi, 15 h", quand1:"Samedi, 14 h", q:"Une vache te fixe intensément depuis son pré. Tu…", r:[
    {t:"la fixes aussi. Personne ne cligne. C'est beau.", p:{na:2,de:1}},
    {t:"lui demandes la direction du prochain col", p:{ac:2,na:1}},
    {t:"lui racontes l'histoire de l'abbaye derrière elle", p:{cu:2}},
    {t:"te demandes, sans honte, quel fromage elle produit", p:{ga:2}}
  ]},
  {quand:"Samedi, 19 h", quand1:"Samedi, 16 h", q:"La météo annonce de la pluie. Ta réaction :", r:[
    {t:"Parfait. Cheminée, plaid, roman de 600 pages. Que personne ne m'appelle.", p:{de:2}, lg:"cheminee"},
    {t:"Une pluie fine, c'est un spa gratuit. Je sors.", p:{na:2,ac:1}},
    {t:"On se réfugie dans un musée pour faire semblant de comprendre l'art contemporain.", p:{cu:2,vi:1}},
    {t:"On dort dans une roulotte pour que la pluie nous joue de la batterie.", p:{in:2,de:1}, lg:"roulotte"}
  ]},
  {quand:"Samedi, 20 h 30", quand1:"Samedi, 17 h 30", q:"Ton repas idéal :", r:[
    {t:"une fondue partagée, même si « ce n'est pas la saison »", p:{ga:2,de:1}, lg:"cheminee"},
    {t:"un plateau de fruits de mer face au port, avec une mouette qui te juge", p:{ga:2,na:1}},
    {t:"un plat inconnu dans un bistrot sans carte ni enseigne", p:{in:2,vi:1,ga:1}},
    {t:"un sandwich écrasé, mangé au sommet de quelque chose", p:{ac:2,na:1}}
  ]},
  {quand:"Dimanche, 11 h", quand1:"Samedi, 18 h", q:"Il est l'heure de la dernière balade. Tu es…", r:[
    {t:"en peignoir dans un bain nordique, à négocier cinq minutes de plus avec la vapeur", p:{de:2,in:1}, lg:"bain"},
    {t:"en haut d'une colline, essoufflé·e, à prétendre que c'est pour la vue", p:{ac:2,na:1}},
    {t:"devant un étal, à juger un comté 24 mois comme un jury de télé-crochet", p:{ga:2,vi:1}},
    {t:"dans une église romane, à chuchoter « c'est quoi déjà, une abside ? »", p:{cu:2}}
  ]},
  {quand:"Dimanche, 17 h", quand1:"Samedi, 19 h", q:"Le train du retour part dans une heure. Tu es…",
   v0:{q:"Il faut repartir à vélo vers Paris dans une heure. Tu es…"}, r:[
    {t:"encore dans le bain, en pleine négociation avec le temps", p:{de:2}, lg:"bain"},
    {t:"en train de gonfler tes pneus en panique, comme dans un film d'action", tv:"en train de pédaler très vite vers la gare, comme dans un film d'action", tsv:"en train de courir vers la gare, comme dans un film d'action", p:{ac:2,in:1}},
    {t:"à la boulangerie, à acheter « de quoi tenir jusqu'à Paris »", p:{ga:2}},
    {t:"au musée, devant le dernier panneau explicatif. Le plus long.", p:{cu:2,vi:1}}
  ]},
  {quand:"Dimanche, 21 h, de retour à Paris", quand1:"Samedi, 22 h, de retour à Paris", q:"Si ton vélo pouvait parler, il dirait :",
   alt:{q:"Si ta valise pouvait parler, elle dirait :", q1:"Si ta besace pouvait parler, elle dirait :", r:[
    {t:"« On ne m'a pas ouverte. Respect. »", p:{de:2,ac:-1}},
    {t:"« 25 000 pas par jour. J'ai porté des chaussures de rechange pour rien. »", p:{ac:3}},
    {t:"« Je suis pleine de terrines. Je ne ferme plus. »", p:{ga:2,ac:1}},
    {t:"« J'ai dormi dans un ancien moulin. Toi aussi, d'ailleurs. »", p:{in:2}}
   ]},
   r:[
    {t:"« On est restés au parking. Merci du fond du pédalier. »", p:{de:2,ac:-1}},
    {t:"« 140 km. J'ai vu ma vie défiler. Deux fois. »", p:{ac:3}},
    {t:"« On s'est arrêtés à chaque boulangerie. Chaque. »", p:{ga:2,ac:1}},
    {t:"« J'ai dormi dans un ancien moulin. Toi aussi, d'ailleurs. »", p:{in:2}}
  ]},
  {quand:"Lundi, 10 h, au bureau", quand1:"Lundi, 10 h, au bureau", q:"Tu repenses à ce week-end. Vu du ciel par un drone, il ressemblait à :", r:[
    {t:"un petit point immobile au bord d'un lac", p:{de:2,na:1}},
    {t:"une trace GPS en forme de chameau", p:{ac:2,in:1}},
    {t:"une ville qui grouille, avec toi pile au centre d'une terrasse", p:{vi:2,ga:1}},
    {t:"deux silhouettes devant une cathédrale, la tête renversée en arrière", p:{cu:2}}
  ]}
];


/* ---------- SCÈNES ALTERNATIVES (rejouabilité) ----------
   Une variante par moment du séjour, dans le même ordre que SCENES.
   À chaque partie, le jeu tire au hasard la scène A ou B pour chaque moment
   (les repères horaires viennent de SCENES). « Recommencer le test » prend l'autre version. */
const SCENES_B = [
  {q:"Tu fais ton sac. Le dernier objet que tu glisses dedans :", r:[
    {t:"des chaussons. Le confort n'est pas négociable.", p:{de:2}, lg:"cheminee"},
    {t:"une lampe frontale, au cas où", p:{ac:1,na:2}},
    {t:"une boîte vide, pour rapporter des choses à manger", p:{ga:2}},
    {t:"un carnet pour noter les trucs bizarres qu'on va croiser", p:{in:2,cu:1}}
  ]},
  {q:"Ta voisine de siège te demande où tu vas. Tu réponds :",
   v0:{q:"Au premier feu rouge, un cycliste te demande où tu vas. Tu réponds :"}, r:[
    {t:"« Nulle part, et c'est voulu. »", p:{de:2}},
    {t:"« Là où ça monte. »", p:{ac:2,na:1}},
    {t:"« Là où on mange bien. »", p:{ga:2,vi:1}},
    {t:"« Aucune idée, c'est un jeu qui a décidé. »", p:{in:2}}
  ]},
  {q:"À l'arrivée, l'hôte te remet une clé. Elle ouvre :", q1:"À l'arrivée, on te remet une clé pour la journée. Elle ouvre :", r:[
    {t:"une chambre avec une baignoire à pattes de lion", p:{de:2}, lg:"bain"},
    {t:"une yourte au milieu d'un champ", p:{na:2,in:1}, lg:"refuge"},
    {t:"un studio au-dessus du meilleur restaurant de la ville", p:{vi:2,ga:1}},
    {t:"une chambre dans un ancien moulin qui grince", p:{in:2,cu:1}}
  ]},
  {q:"Le ciel est parfait. Le programme :", r:[
    {t:"un marché, un café, puis un deuxième café", p:{vi:1,ga:1,de:1}},
    {t:"aller voir quelque chose de très haut, à pied", p:{ac:2,na:1}},
    {t:"le château du coin, audioguide compris", p:{cu:2}},
    {t:"une grasse matinée assumée. Le ciel attendra.", p:{de:3}}
  ]},
  {q:"Il est midi et demi et rien n'est prévu. Vous mangez :", r:[
    {t:"un pique-nique sur une souche : pain, fromage, couteau suisse", p:{na:2,ga:1}},
    {t:"dans le restaurant que tout le monde vous a conseillé", p:{ga:2,vi:1}},
    {t:"une barre de céréales en marchant. Pas le temps.", p:{ac:2}},
    {t:"dans un endroit qui n'a même pas de fiche sur internet", p:{in:2}}
  ]},
  {q:"Un panneau indique quatre directions. Tu prends :", r:[
    {t:"« Point de vue, 2 h aller-retour »", p:{ac:2,na:1}},
    {t:"« Musée de la vie d'autrefois »", p:{cu:2}},
    {t:"« Salon de thé, 50 m »", p:{de:2,ga:1}},
    {t:"« Curiosité locale (?) »", p:{in:2}}
  ]},
  {q:"Le soleil commence à baisser. Tu le regardes :", r:[
    {t:"depuis un bain chaud en plein air", p:{de:2}, lg:"bain"},
    {t:"en haut d'un sommet, essoufflé·e mais fier·e", p:{ac:2,na:1}},
    {t:"depuis une terrasse, verre à la main", p:{vi:1,ga:1,de:1}},
    {t:"depuis le toit d'un monument où tu n'as peut-être pas le droit d'être", p:{in:2,cu:1}}
  ]},
  {q:"Le serveur te propose « le plat du chef, surprise ». Tu :", r:[
    {t:"acceptes, et tu prends aussi le dessert surprise", p:{ga:2,in:1}},
    {t:"demandes le plus léger : demain, ça grimpe", p:{ac:2}},
    {t:"demandes l'histoire du plat, de la recette et du chef", p:{cu:2}},
    {t:"demandes si on peut le manger au coin du feu", p:{de:2}, lg:"cheminee"}
  ]},
  {q:"Le dernier souvenir à rapporter :", r:[
    {t:"un pot de confiture locale. Voire trois.", p:{ga:2}},
    {t:"un caillou ramassé au sommet", p:{ac:1,na:2}},
    {t:"une carte postale d'un monument, envoyée à toi-même", p:{cu:2}},
    {t:"une photo de toi endormi·e sur un transat", p:{de:2}}
  ]},
  {q:"Le train du retour a 40 minutes de retard. Tu :",
   v0:{q:"Le retour à vélo s'annonce face au vent. Tu :"}, r:[
    {t:"t'allonges sur un banc : c'est du bonus", p:{de:2}},
    {t:"fais un dernier tour au pas de course", p:{ac:2}},
    {t:"trouves une buvette juste en face", p:{ga:2}},
    {t:"lis tous les panneaux d'information du coin, même les anciens", p:{cu:1,in:1}}
  ]},
  {q:"Tu racontes le week-end à un ami au téléphone. Ta première phrase :", q1:"Tu racontes la journée à un ami au téléphone. Ta première phrase :", r:[
    {t:"« Rien. On n'a rien fait. C'était parfait. »", p:{de:2}},
    {t:"« J'ai des courbatures à des endroits que je ne connaissais pas. »", p:{ac:3}},
    {t:"« Il faut que je te parle d'un fromage. »", p:{ga:2}},
    {t:"« Tu ne vas pas me croire. »", p:{in:2}}
  ]},
  {q:"Au bureau, quelqu'un remarque quelque chose chez toi. C'est :", r:[
    {t:"ton teint reposé, presque suspect", p:{de:2}},
    {t:"ta démarche raide, courbatures obligent", p:{ac:2,na:1}},
    {t:"ta boîte remplie de spécialités locales", p:{ga:2}},
    {t:"ton nouveau savoir sur l'architecture romane", p:{cu:2}}
  ]}
];

/* ---------- TROISIÈME SÉRIE DE SCÈNES ----------
   Même principe que SCENES_B : une scène par moment du séjour, dans le même ordre. */
const SCENES_C = [
  {q:"Ton téléphone sonne. C'est le week-end : il veut savoir comment se passer. Tu réponds :", r:[
    {t:"« Doucement. Très doucement. »", p:{de:2}},
    {t:"« Avec du dénivelé, et vite. »", p:{ac:2,na:1}},
    {t:"« Avec une table déjà réservée, merci. »", p:{ga:2,vi:1}},
    {t:"« Surprends-moi. »", p:{in:2}}
  ]},
  {q:"Dans le wagon, tu sors de ton sac :", v0:{q:"Avant de partir, tu glisses dans ta sacoche :"}, r:[
    {t:"un masque de sommeil", p:{de:2}},
    {t:"une carte IGN pliée n'importe comment", p:{na:2,ac:1}},
    {t:"un saucisson et un couteau", p:{ga:2}},
    {t:"un livre sur l'histoire de la région", p:{cu:2}}
  ]},
  {q:"À l'arrivée, l'hôte te propose un « petit plus » :", q1:"À l'arrivée, l'office de tourisme te propose un « petit plus » :", r:[
    {t:"un sauna au fond du jardin", p:{de:2}, lg:"bain"},
    {t:"un vélo prêté avec la carte des sentiers", tsv:"la carte des sentiers secrets du coin", p:{ac:2,na:1}},
    {t:"la liste de ses trois restaurants préférés", p:{ga:2,vi:1}},
    {t:"la visite de la cave, où il se passe des choses bizarres", p:{in:2,cu:1}}
  ]},
  {q:"Un habitant t'arrête : « Ah, vous devez absolument voir… » Il termine sa phrase par :", r:[
    {t:"« …le banc au bord de l'eau. Rien d'autre. »", p:{de:2,na:1}},
    {t:"« …le sommet, là-haut. Deux heures, à peu près. »", p:{ac:2,na:1}},
    {t:"« …le marché, avant que les touristes arrivent. »", p:{vi:2,ga:1}},
    {t:"« …l'église. Il y a une fresque très bizarre. »", p:{cu:2,in:1}}
  ]},
  {q:"Pique-nique improvisé. Toi, tu te charges :", r:[
    {t:"de la nappe, des coussins et de l'ombre", p:{de:2}},
    {t:"de rien : tu montes déjà vers le coin avec vue", p:{ac:2,na:1}},
    {t:"de trois fromages, et du débat sur le meilleur", p:{ga:2}},
    {t:"d'une salade de quelque chose que personne n'a jamais goûté", p:{in:2,ga:1}}
  ]},
  {q:"Une averse vous surprend. Vous vous abritez :", r:[
    {t:"dans un hammam, puisque c'est possible", p:{de:2}, lg:"bain"},
    {t:"nulle part : la pluie, ça rafraîchit les mollets", p:{ac:2,na:1}},
    {t:"dans un salon de thé, et vous commandez de tout", p:{ga:2,vi:1}},
    {t:"dans une chapelle, et tu lis toutes les plaques", p:{cu:2}}
  ]},
  {q:"L'activité du soir proposée par ton hôte :", q1:"L'activité de fin d'après-midi proposée par l'office de tourisme :", r:[
    {t:"un bain chaud avec vue", p:{de:2}, lg:"bain"},
    {t:"une balade pour écouter les oiseaux du coin", p:{na:2,ac:1}},
    {t:"un apéritif chez le producteur d'à côté", p:{ga:2,vi:1}},
    {t:"une visite contée par un conteur très, très convaincu", p:{in:2,cu:1}}
  ]},
  {q:"Il ne reste qu'une table libre dans le village. Elle est :", r:[
    {t:"près de la cheminée, avec un chat dessus", p:{de:2}, lg:"cheminee"},
    {t:"en terrasse, au milieu de l'agitation", p:{vi:2}},
    {t:"chez un chef étoilé qui vient d'avoir une annulation", p:{ga:3}},
    {t:"dans une ancienne gare, entre deux rails", p:{in:2,cu:1}}
  ]},
  {q:"La ville se réveille à peine. Tu es :", q1:"Le soleil baisse sur la place du village. Tu es :", r:[
    {t:"assis·e sur un banc, à ne rien faire, très bien", p:{de:2}},
    {t:"parti·e faire une dernière boucle à pied", p:{ac:2,na:1}},
    {t:"au marché, à goûter tout ce qu'on te tend", p:{ga:2,vi:1}},
    {t:"dans une brocante, un objet inexplicable dans les mains", p:{in:2,cu:1}}
  ]},
  {q:"Sur le quai, il reste dix minutes. Tu :", v0:{q:"Avant de remonter en selle, il reste dix minutes. Tu :"}, r:[
    {t:"t'assois et fermes les yeux", p:{de:2}},
    {t:"fais des étirements devant tout le monde", p:{ac:2}},
    {t:"files acheter un dernier sandwich local", p:{ga:2}},
    {t:"observes les gens et inventes leur vie", p:{in:2}}
  ]},
  {q:"De retour à Paris, ce qui te manque déjà :", r:[
    {t:"le silence", p:{de:2,na:1}},
    {t:"les côtes. Si, si.", p:{ac:2}},
    {t:"le fromage. Évidemment, le fromage.", p:{ga:2}},
    {t:"le guide qui croyait aux fantômes", p:{in:2,cu:1}}
  ]},
  {q:"Au bureau, ton fond d'écran a changé. C'est maintenant :", r:[
    {t:"un hamac vide face à un lac", p:{de:2,na:1}},
    {t:"toi, au sommet, en sueur et triomphant·e", p:{ac:2}},
    {t:"une assiette, en gros plan", p:{ga:2}},
    {t:"une gargouille qui fait une grimace", p:{in:2,cu:1}}
  ]}
];

/* ---------- TEXTES « SANS VÉLO » ----------
   Quand on choisit « Sans vélo », ces textes remplacent ceux de la fiche. */
const SANS_VELO = {
  andelys:   {a:"Gaillon-Aubevoye (puis bus ou taxi)"},
  ardennes:  {n:"Ardennes & vallée de la Meuse", x:"La Meuse fait des méandres, le sentier les suit, et les sangliers te regardent passer, perplexes."},
  beaune:    {x:"Des grands crus à chaque coin de rue et des toits vernissés qui brillent comme des bonbons. On goûte, on recommence."},
  compiegne: {x:"Un château qui a l'air d'un décor de film, parce qu'il en a servi. Et une forêt entière à arpenter à pied."},
  dieppe:    {n:"Dieppe & côte d'Albâtre", x:"Galets, falaises et coquilles Saint-Jacques. Ici, même le vent sent le beurre salé."},
  gerberoy:  {a:"Beauvais (puis bus ou taxi)", x:"Un village peuplé principalement de roses. Il n'y a rien à faire, et c'est exactement le programme."},
  marne:     {n:"La vallée de la Marne jusqu'au champagne", x:"Suivre la Marne depuis Paris jusqu'aux vignes, en train cette fois. Ton seul GPS : la rivière."},
  nivernais: {x:"Un canal où les écluses vont plus vite que toi. On le longe à pied, on le descend en bateau, on ne se presse pas."},
  orleans:   {x:"Jeanne d'Arc à chaque coin de rue, et la Loire qui coule tranquillement au bout du quai."},
  suisse_normande: {a:"Caen (puis bus)"},
  touraine:  {n:"Touraine & châteaux de la Loire"},
  vezelay:   {x:"Les pèlerins montaient là-haut à pied. Toi aussi, mais avec un pique-nique."}
};

/* ---------- DOS DES CARTES : « À ne pas manquer » ----------
   wp = recherche Wikipédia pour la photo ; f = trois incontournables */
const ENVIE = {
  bagnoles:{wp:"Bagnoles-de-l'Orne", f:["Le tour du lac à pied","Les thermes et leurs bains","La forêt d'Andaine et ses légendes"]},
  touquet:{wp:"Le Touquet-Paris-Plage", f:["Le char à voile sur la grande plage","Les villas cachées dans la pinède","Le marché couvert"]},
  mers:{wp:"Mers-les-Bains", f:["Le quartier des villas Belle Époque","Le funiculaire du Tréport","La vue depuis les falaises"]},
  guise:{wp:"Familistère de Guise", f:["Le Palais social et ses appartements","La piscine des ouvriers","Les églises fortifiées de Thiérache"]},
  fecamp:{wp:"Palais Bénédictine", f:["Le palais Bénédictine","Le cap Fagnet au-dessus du port","Les Pêcheries, musée de la ville"]},
  milly:{wp:"Le Cyclop", f:["Le Cyclop de Tinguely","La maison de Jean Cocteau","Les rochers du Coquibus"]},
  fabuloserie:{wp:"La Fabuloserie", f:["La maison et ses mille œuvres","Le manège de Petit Pierre","Le château de Saint-Fargeau, pas loin"]},
  rocheguyon:{wp:"Château de La Roche-Guyon", f:["Le château et ses salles troglodytes","Le potager-fruitier","La route des Crêtes au-dessus de la Seine"]},
  chevreuse:{wp:"Vallée de Chevreuse", f:["La côte des 17 Tournants","Le château de la Madeleine","Les petits ponts de Chevreuse"]},
  auvers:{wp:"Auvers-sur-Oise", f:["La maison de Van Gogh","L'église peinte par Van Gogh","Le château et son parcours impressionniste"]},
  chantilly:{wp:"Château de Chantilly", f:["Le château et le musée Condé","Les Grandes Écuries","Les rues pavées de Senlis"]},
  enghien:{wp:"Enghien-les-Bains", f:["Les thermes","Le tour du lac en pédalo","Les villas au bord de l'eau"]},
  jumieges:{wp:"Abbaye de Jumièges", f:["Les ruines de l'abbaye de Jumièges","Le bac pour traverser la Seine","La route des fruits"]},
  veules:{wp:"Veules-les-Roses", f:["La Veules, de sa source à la mer","Les cressonnières","Les moulins le long du fleuve"]},
  nice:{wp:"Promenade des Anglais", f:["La promenade des Anglais au réveil","Le marché du cours Saleya","La colline du Château et sa vue"]},
  pyrenees:{wp:"Pont d'Espagne", f:["Le pont d'Espagne et ses cascades","Le lac de Gaube","Le cirque de Gavarnie"]},
  collioure:{wp:"Collioure", f:["Le clocher-phare les pieds dans l'eau","Une dégustation d'anchois","Le chemin du fauvisme, sur les pas de Matisse et Derain"]},
  aveyron:{wp:"Conques", f:["L'abbatiale de Conques","Le musée Soulages à Rodez","Un aligot dans l'Aubrac"]},
  rocamadour:{wp:"Rocamadour", f:["La cité accrochée à la falaise","Le gouffre de Padirac en barque","Un cabécou, le petit fromage de chèvre local"]},
  toulouse:{wp:"Capitole de Toulouse", f:["La place du Capitole","Le couvent des Jacobins","Un cassoulet, sans débat"]},
  sete:{wp:"Sète", f:["Les canaux et le quartier haut","Le mont Saint-Clair","Une tielle, tourte au poulpe"]},
  nimes:{wp:"Pont du Gard", f:["Le pont du Gard","Les arènes de Nîmes","La Maison carrée"]},
  camargue:{wp:"Camargue", f:["Les flamants roses du parc ornithologique","Les arènes et les Alyscamps d'Arles","Les Saintes-Maries-de-la-Mer"]},
  somme:{wp:"Baie de Somme", f:["Les phoques à marée basse, pointe du Hourdel","Le petit train à vapeur de la baie","Le Crotoy au coucher du soleil"]},
  amiens:{wp:"Hortillonnages d'Amiens", f:["Les hortillonnages en barque","La plus vaste cathédrale gothique de France","Le quartier Saint-Leu et ses canaux"]},
  lille:{wp:"Vieux-Lille", f:["Les façades flamandes du Vieux-Lille","Une gaufre fourrée chez Méert","La Piscine de Roubaix, musée Art déco"]},
  laon:{wp:"Cathédrale Notre-Dame de Laon", f:["Les bœufs de la cathédrale, vus d'en bas","Le tour des remparts de la ville haute","Les souterrains de la citadelle"]},
  opale:{wp:"Cap Gris-Nez", f:["Les caps Gris-Nez et Blanc-Nez","La digue de Wimereux et ses villas","Nausicaá à Boulogne-sur-Mer"]},
  compiegne:{wp:"Château de Pierrefonds", f:["Le château de Pierrefonds","Le palais impérial de Compiègne","La clairière de l'Armistice"]},
  gerberoy:{wp:"Gerberoy", f:["Les ruelles couvertes de roses en juin","Les jardins Henri Le Sidaner","La collégiale Saint-Pierre"]},
  bruxelles:{wp:"Grand-Place de Bruxelles", f:["La Grand-Place, de jour puis de nuit","Le musée Magritte","Le parcours des fresques BD"]},
  gand:{wp:"Gand", f:["Le quai aux Herbes à la tombée du jour","Le retable de l'Agneau mystique","Le château des Comtes en plein centre"]},
  amsterdam:{wp:"Canaux d'Amsterdam", f:["Les canaux en bateau","Le Rijksmuseum et ses Rembrandt","Le marché Albert Cuyp"]},
  bruges:{wp:"Bruges", f:["Le beffroi et ses 366 marches","Une balade en bateau sur les canaux","Le béguinage et le lac d'Amour"]},
  anvers:{wp:"Gare d'Anvers-Central", f:["La gare d'Anvers-Central","La maison de Rubens","Le MAS et sa vue sur les docks"]},
  rotterdam:{wp:"Maisons cubiques", f:["Les maisons cubiques","Le Markthal et son plafond peint","Le pont Érasme au coucher du soleil"]},
  cologne:{wp:"Cathédrale de Cologne", f:["Grimper dans les tours de la cathédrale","Une Kölsch dans une brasserie de la vieille ville","Le musée du chocolat au bord du Rhin"]},
  heidelberg:{wp:"Château de Heidelberg", f:["Le château et son tonneau géant","Le chemin des Philosophes","Le Vieux Pont sur le Neckar"]},
  stuttgart:{wp:"Stuttgart", f:["Les vignes en pleine ville","Les bains minéraux de Bad Cannstatt","Le musée Mercedes-Benz, même sans aimer les voitures"]},
  foretnoire:{wp:"Forêt-Noire", f:["Les petits ruisseaux de la vieille ville de Fribourg","Une forêt-noire dans un café de montagne","Le lac Titisee"]},
  bale:{wp:"Bâle", f:["Se laisser dériver dans le Rhin en été","La fondation Beyeler","L'hôtel de ville rouge"]},
  lausanne:{wp:"Lavaux", f:["Les terrasses de Lavaux à pied","Le guet de la cathédrale qui crie l'heure la nuit","Le bord du lac à Ouchy"]},
  zurich:{wp:"Zurich", f:["Les bains flottants sur la Limmat","Les ruelles de la vieille ville","Le lac en bateau"]},
  turin:{wp:"Turin", f:["Un bicerin, café-chocolat-crème, dans un café historique","Le musée égyptien","La Mole Antonelliana et son musée du cinéma"]},
  barcelone:{wp:"Sagrada Família", f:["La Sagrada Família","Le parc Güell","Le marché de la Boqueria"]},
  giverny:{wp:"Maison de Claude Monet", f:["Le jardin de Monet et le bassin aux nymphéas","Le musée des Impressionnismes","La Seine à pied jusqu'à Vernon"]},
  rouen:{wp:"Cathédrale Notre-Dame de Rouen", f:["La cathédrale peinte par Monet","Le Gros-Horloge","Le musée des Beaux-Arts"]},
  andelys:{wp:"Château-Gaillard", f:["La montée à Château-Gaillard","La vue sur les boucles de la Seine","Le Petit Andely au bord de l'eau"]},
  etretat:{wp:"Falaises d'Étretat", f:["L'arche de la Manneporte","Le sentier des douaniers","Le clos Arsène Lupin"]},
  lehavre:{wp:"Le Havre", f:["Le centre reconstruit par Auguste Perret","Le MuMa et ses impressionnistes","Les cabanes de plage colorées"]},
  honfleur:{wp:"Honfleur", f:["Le Vieux-Bassin","L'église Sainte-Catherine, toute en bois","Les cidreries du pays d'Auge"]},
  trouville:{wp:"Trouville-sur-Mer", f:["Le marché aux poissons de Trouville","Les planches de Deauville","Les villas Belle Époque"]},
  cabourg:{wp:"Cabourg", f:["La promenade Marcel-Proust","Le Grand Hôtel","La plage à marée basse jusqu'à Houlgate"]},
  caen:{wp:"Mémorial de Caen", f:["Le Mémorial de Caen","Arromanches et son port artificiel","Le château de Guillaume le Conquérant"]},
  bayeux:{wp:"Tapisserie de Bayeux", f:["La Tapisserie de Bayeux","La cathédrale","Les plages du Débarquement, à côté"]},
  dieppe:{wp:"Dieppe", f:["Le marché du samedi","Le château-musée et ses ivoires","Le Pollet, le quartier des pêcheurs"]},
  suisse_normande:{wp:"Suisse normande", f:["Le pain de sucre de Clécy","Les méandres de l'Orne","Le rocher des Parcs"]},
  cotentin:{wp:"Barfleur", f:["Le port de Barfleur","Le phare de Gatteville","Les falaises de la Hague"]},
  granville:{wp:"Îles Chausey", f:["La traversée vers Chausey","La Haute-Ville de Granville","Le musée Christian Dior"]},
  msm:{wp:"Mont-Saint-Michel", f:["L'abbaye au petit matin","La traversée de la baie à pied avec un guide","Le Mont illuminé la nuit"]},
  chartres:{wp:"Cathédrale Notre-Dame de Chartres", f:["Les vitraux de la cathédrale","Chartres en lumières le soir","La Maison Picassiette et ses mosaïques"]},
  perche:{wp:"Parc naturel régional du Perche", f:["Le village de Bellême","Les manoirs percherons","La forêt de Bellême"]},
  rambouillet:{wp:"Forêt de Rambouillet", f:["La laiterie de la Reine","Le château et son parc","Les étangs de Hollande"]},
  lemans:{wp:"Cité Plantagenêt", f:["La Cité Plantagenêt","La cathédrale Saint-Julien","La Nuit des Chimères, en été"]},
  rennes:{wp:"Marché des Lices", f:["Le marché des Lices le samedi","Le parc du Thabor","Une galette-saucisse"]},
  stmalo:{wp:"Saint-Malo", f:["Le tour des remparts","Le Grand Bé à marée basse","Dinard en bateau-bus"]},
  nantes:{wp:"Machines de l'île", f:["Le Grand Éléphant des Machines de l'île","Le château des ducs de Bretagne","La ligne verte du Voyage à Nantes"]},
  vannes:{wp:"Golfe du Morbihan", f:["L'île aux Moines","La vieille ville de Vannes","Le cairn de Gavrinis"]},
  belleile:{wp:"Belle-Île-en-Mer", f:["Les aiguilles de Port-Coton","Sauzon et son port","La citadelle Vauban du Palais"]},
  croisic:{wp:"Marais salants de Guérande", f:["Les marais salants avec un paludier","La cité médiévale de Guérande","La côte sauvage du Croisic"]},
  larochelle:{wp:"Île de Ré", f:["Saint-Martin-de-Ré et ses fortifications","Le phare des Baleines","Le Vieux-Port de La Rochelle"]},
  bordeaux:{wp:"Miroir d'eau (Bordeaux)", f:["Le miroir d'eau","La Cité du Vin","Le marché des Capucins"]},
  arcachon:{wp:"Dune du Pilat", f:["La dune du Pilat","Le Cap Ferret et ses cabanes","La Ville d'Hiver d'Arcachon"]},
  biarritz:{wp:"Biarritz", f:["Le rocher de la Vierge","Saint-Jean-de-Luz, à côté","Des pintxos à Bayonne"]},
  angers:{wp:"Tenture de l'Apocalypse", f:["La tapisserie de l'Apocalypse au château","Le Chant du Monde de Lurçat","Les bords de Maine"]},
  saumur:{wp:"Saumur", f:["Le Cadre noir","Les caves troglodytes","Le château de Saumur"]},
  marais:{wp:"Marais poitevin", f:["Une balade en barque à Coulon","Le village d'Arçais","Les conches à l'aube"]},
  touraine:{wp:"Château de Chenonceau", f:["Chenonceau, le château sur le Cher","Les guinguettes de Tours","Les caves de Vouvray"]},
  orleans:{wp:"Orléans", f:["La cathédrale Sainte-Croix","La maison de Jeanne d'Arc","Les quais de Loire"]},
  blois:{wp:"Château de Chambord", f:["L'escalier à double révolution de Chambord","Le château royal de Blois","La Maison de la Magie"]},
  amboise:{wp:"Château du Clos Lucé", f:["Le Clos Lucé, maison de Léonard de Vinci","Le château royal d'Amboise","La pagode de Chanteloup"]},
  sologne:{wp:"Sologne", f:["Les étangs au lever du jour","La tarte Tatin à Lamotte-Beuvron","Le domaine de Chambord, tout proche"]},
  bourges:{wp:"Marais de Bourges", f:["La cathédrale Saint-Étienne","Les marais en barque","Le palais Jacques-Cœur"]},
  briancon:{wp:"Briançon", f:["La cité Vauban","Les randonnées du Briançonnais","Les bains du Monêtier"]},
  ariege:{wp:"Château de Foix", f:["Le château de Foix","La grotte de Niaux et ses peintures préhistoriques","Le château de Montségur"]},
  fontainebleau:{wp:"Forêt de Fontainebleau", f:["Le château de Fontainebleau","Les blocs de grès de la forêt","Moret-sur-Loing au bord de l'eau"]},
  provins:{wp:"Provins", f:["Les remparts et la tour César","Les souterrains","Le spectacle des chevaliers"]},
  briare:{wp:"Pont-canal de Briare", f:["Le pont-canal à pied","Le musée des Émaux","La Loire jusqu'à Gien"]},
  sancerre:{wp:"Sancerre", f:["La vue depuis la tour des Fiefs","Le crottin de Chavignol à la source","Les caves des vignerons"]},
  guedelon:{wp:"Château de Guédelon", f:["Le chantier de Guédelon","Le château de Saint-Fargeau","La Puisaye de Colette"]},
  auxerre:{wp:"Auxerre", f:["La cathédrale Saint-Étienne","Les caves de Chablis","Les bords de l'Yonne"]},
  nivernais:{wp:"Canal du Nivernais", f:["Les écluses au fil du canal","La voûte de la Collancelle","Clamecy, ville des flotteurs de bois"]},
  vezelay:{wp:"Basilique Sainte-Marie-Madeleine de Vézelay", f:["La basilique","Le lac des Settons","Les vins de Vézelay"]},
  dijon:{wp:"Dijon", f:["Le parcours de la Chouette","Les Halles","La Cité de la gastronomie"]},
  beaune:{wp:"Hospices de Beaune", f:["Les toits vernissés des Hospices","La route des Grands Crus","Le marché de Beaune"]},
  jura:{wp:"Arbois", f:["La maison de Louis Pasteur","Les cascades du Hérisson","Une fruitière à comté"]},
  besancon:{wp:"Citadelle de Besançon", f:["La citadelle","La boucle du Doubs","Le musée du Temps"]},
  lyon:{wp:"Vieux Lyon", f:["Les traboules du Vieux-Lyon","Un bouchon lyonnais","La colline de Fourvière"]},
  annecy:{wp:"Lac d'Annecy", f:["Le tour du lac","Le palais de l'Île","Une baignade dans le lac, en saison"]},
  vercors:{wp:"Massif du Vercors", f:["Les hauts plateaux","Les maisons suspendues de Pont-en-Royans","Les gorges de la Bourne"]},
  marseille:{wp:"Calanques de Marseille", f:["La calanque de Sormiou","Le Vieux-Port et le MuCEM","Le quartier du Panier"]},
  avignon:{wp:"Palais des papes d'Avignon", f:["Le palais des Papes","Le pont Saint-Bénezet","Les villages du Luberon"]},
  geneve:{wp:"Jet d'eau de Genève", f:["Le jet d'eau","La vieille ville","Le Salève en téléphérique"]},
  reims:{wp:"Cathédrale Notre-Dame de Reims", f:["La cathédrale et son ange au sourire","Les crayères des maisons de champagne","La basilique Saint-Remi"]},
  epernay:{wp:"Avenue de Champagne", f:["L'avenue de Champagne","Hautvillers, le village de Dom Pérignon","Le phare de Verzenay au milieu des vignes"]},
  marne:{wp:"Château-Thierry", f:["Le vieux château de Château-Thierry","La maison natale de La Fontaine","Les coteaux de champagne de la vallée"]},
  troyes:{wp:"Troyes", f:["Les rues à pans de bois","Les magasins d'usine","Les lacs de la forêt d'Orient"]},
  der:{wp:"Lac du Der-Chantecoq", f:["Les grues cendrées à l'automne","Les églises à pans de bois","Le tour du lac"]},
  ardennes:{wp:"Monthermé", f:["La Roche à Sept Heures","Les méandres de la Meuse","La place Ducale de Charleville"]},
  metz:{wp:"Centre Pompidou-Metz", f:["Le Centre Pompidou-Metz","Les vitraux de la cathédrale Saint-Étienne","Le quartier impérial"]},
  nancy:{wp:"Place Stanislas", f:["La place Stanislas","Le musée de l'École de Nancy","La villa Majorelle"]},
  strasbourg:{wp:"Petite France (Strasbourg)", f:["La Petite France","L'horloge astronomique de la cathédrale","Un dîner en winstub"]},
  colmar:{wp:"Colmar", f:["La Petite Venise","Riquewihr et Eguisheim","Le retable d'Issenheim"]},
  vosges:{wp:"Gérardmer", f:["Le lac de Gérardmer","La route des Crêtes","Un repas marcaire en ferme-auberge"]},
  luxembourg:{wp:"Luxembourg (ville)", f:["Le chemin de la Corniche","Les casemates du Bock","Le Mullerthal, la petite Suisse luxembourgeoise"]}
};

/* ---------- MANCHE BONUS : LE DÉPARTAGE ----------
   4 duels construits sur les désaccords. Chaque réponse ajoute 3 points à l'envie choisie. */
const DUEL_QUESTIONS = [
  "Il ne reste qu'une place dans le dernier train. Elle est pour :",
  "Le destin te tend deux billets. Tu n'as le droit d'en garder qu'un :",
  "Une voyante te prédit le week-end idéal. Dans sa boule de cristal, elle voit :",
  "Si tu devais le jurer sur ton peignoir, tu choisirais :"
];
const DUEL_OPTIONS = {
  de:["une sieste homologuée de trois heures","un bain moussant avec vue sur rien du tout","un hamac et zéro programme","un plaid, un poêle et un chat qui n'est même pas le vôtre"],
  ac:["une côte à 12 % que personne n'a demandée","un sentier de crête et des mollets qui chantent","un réveil à 6 h pour voir le soleil se lever d'en haut","une rando de 25 km « avec une pause, promis »"],
  na:["un câlin prolongé à un chêne de 300 ans","une forêt où le réseau ne passe pas","un lac où il n'y a que vous et un héron","une prairie, des vaches et un silence total"],
  vi:["une terrasse bruyante et un serveur qui vous tutoie","une ville où il se passe beaucoup trop de choses","un marché bondé un samedi matin","un bar caché derrière une fausse cabine téléphonique"],
  ga:["un déjeuner de quatre heures, fromage obligatoire","une dégustation chez un vigneron très bavard","une boulangerie dont vous parlerez encore dans dix ans","un menu dont vous ne comprenez aucun mot"],
  cu:["un musée avec un panneau explicatif de trois pages","une cathédrale à admirer la tête renversée","une visite guidée par un passionné intarissable","un château avec un fantôme officiel"],
  in:["une nuit dans un phare désaffecté","un musée du tire-bouchon","une chambre dans une ancienne prison","un concours local de lancer de bottes"]
};
