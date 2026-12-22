// ══════════════════════════════════════════════
// BOSSES.JS — Les 52 boss de l'année (S1 = semaine du 28 déc. 2026)
// 4 actes : Fondation (S1-13), Montée en puissance (S14-26), Le Feu (S27-39), L'Ascension (S40-52)
// ══════════════════════════════════════════════

// Nettoyage unique : efface les anciens boss personnalisés pour afficher cette liste
try {
  if (!localStorage.getItem('ht_bosses_v2')) {
    localStorage.removeItem('ht_cb');
    localStorage.setItem('ht_bosses_v2', '1');
  }
} catch (e) {}

const BOSSES_DEFAULT = [

  // ───────────── ACTE 1 : FONDATION ─────────────
  {week:1,i:'📖',n:'Apprendre a lire l arabe',d:'Legendaire',a:'intelligence',r:1500,
   l:'Passer de zero a une vraie fluidite de lecture. Test final : une page sans hesitation.',
   s:['Lundi : alphabet (28 lettres)','Mardi : lettres attachees','Mercredi : voyelles courtes','Jeudi : voyelles longues et soukoun','Vendredi : lire des mots sans aide','Samedi : lire sans voyelles','Dimanche : une page sans hesitation']},

  {week:2,i:'💯',n:'Le Centurion',d:'Extreme',a:'physique',r:1000,
   l:'Preparation progressive pour un seul objectif : 100 pompes d affilee dimanche.',
   s:['Lundi : test du max de pompes','Mardi : 5 series a 70% du max','Mercredi : pyramide de pompes','Jeudi : repos actif poignets et epaules','Vendredi : 4 series proches du max','Samedi : repos complet','Dimanche : 100 pompes d affilee']},

  {week:3,i:'🕌',n:'Le Gardien des Prieres',d:'Difficile',a:'discipline',r:700,
   l:'5 prieres a l heure exacte, zero retard, zero qada, 7 jours. Ce qui est teste, c est la discipline.',
   s:['Lundi : 5 prieres a l heure','Mardi : 5 prieres a l heure','Mercredi : 5 prieres a l heure','Jeudi : 5 prieres a l heure','Vendredi : 5 prieres a l heure','Samedi : 5 prieres a l heure','Dimanche : 5 prieres a l heure']},

  {week:4,i:'🗣️',n:'Le Polyglotte',d:'Difficile',a:'intelligence',r:700,
   l:'100 mots arabes memorises par jour. Test final dimanche : 80% minimum.',
   s:['Lundi : 100 mots','Mardi : 100 mots','Mercredi : 100 mots','Jeudi : 100 mots','Vendredi : 100 mots','Samedi : 100 mots','Dimanche : test final, 80% minimum']},

  {week:5,i:'⚡',n:'Le Double Effort',d:'Extreme',a:'physique',r:1000,
   l:'2 seances de sport par jour pendant 7 jours, sans exception. Tu decouvres ce que ton corps peut encaisser.',
   s:['Lundi : 2 seances','Mardi : 2 seances','Mercredi : 2 seances','Jeudi : 2 seances','Vendredi : 2 seances','Samedi : 2 seances','Dimanche : 2 seances']},

  {week:6,i:'📿',n:'Juzz Amma',d:'Extreme',a:'spiritualite',r:1000,
   l:'Memoriser les 37 sourates du 30eme juzz et les reciter de memoire.',
   s:['Lundi : sourates 78 a 82','Mardi : sourates 83 a 87','Mercredi : sourates 88 a 93','Jeudi : sourates 94 a 100','Vendredi : sourates 101 a 107','Samedi : sourates 108 a 114','Dimanche : recitation complete de memoire']},

  {week:7,i:'🔕',n:'L Ascete du Silence',d:'Difficile',a:'mental',r:700,
   l:'Zero musique, YouTube ou podcast pendant 7 jours. Tu decouvres combien de bruit tu mets pour eviter d etre seul.',
   s:['Lundi : zero musique, video, podcast','Mardi : zero musique, video, podcast','Mercredi : zero musique, video, podcast','Jeudi : zero musique, video, podcast','Vendredi : zero musique, video, podcast','Samedi : zero musique, video, podcast','Dimanche : zero musique, video, podcast']},

  {week:8,i:'👻',n:'L Invisible Social',d:'Difficile',a:'social',r:700,
   l:'Parler a 1 inconnu par jour, une vraie conversation, pendant 7 jours. Tu brises la peur du regard.',
   s:['Lundi : conversation avec 1 inconnu','Mardi : conversation avec 1 inconnu','Mercredi : conversation avec 1 inconnu','Jeudi : conversation avec 1 inconnu','Vendredi : conversation avec 1 inconnu','Samedi : conversation avec 1 inconnu','Dimanche : conversation avec 1 inconnu']},

  {week:9,i:'✍️',n:'Journal Arabe 100 pages',d:'Extreme',a:'intelligence',r:1000,
   l:'Ecrire uniquement en arabe pendant 7 jours, 100 pages au total. Tu passes de lire a produire massivement.',
   s:['Lundi : 15 pages en arabe','Mardi : 15 pages en arabe','Mercredi : 15 pages en arabe','Jeudi : 15 pages en arabe','Vendredi : 15 pages en arabe','Samedi : 15 pages en arabe','Dimanche : total de 100 pages atteint']},

  {week:10,i:'🌙',n:'Les Dix Dernieres Nuits',d:'Legendaire',a:'spiritualite',r:2000,
   l:'Fin du Ramadan, tout en meme temps. Chaque jour : jeune sans faille, prieres a l heure, Tarawih, au moins 1 juzz, dhikr, aumone, zero reseaux, tahajjud. Veillee complete les nuits 23, 25, 27 et 29. Dates a confirmer apres la Nuit du doute.',
   s:['Jeune sans faille les 7 jours','5 prieres a l heure les 7 jours','Tarawih complet chaque soir','Au moins 1 juzz de Coran par jour','Dhikr matin et soir chaque jour','Une aumone chaque jour','Zero reseaux sociaux','Tahajjud chaque nuit (dernier tiers)','Veillee complete : nuits 23, 25, 27 et 29']},

  {week:11,i:'🏊',n:'Le Nageur',d:'Difficile',a:'physique',r:700,
   l:'1 km de nage non-stop chaque jour pendant 7 jours. L eau ne pardonne pas la faiblesse mentale.',
   s:['Lundi : 1 km non-stop','Mardi : 1 km non-stop','Mercredi : 1 km non-stop','Jeudi : 1 km non-stop','Vendredi : 1 km non-stop','Samedi : 1 km non-stop','Dimanche : 1 km non-stop']},

  {week:12,i:'🇫🇷',n:'1000 Mots Francais',d:'Extreme',a:'intelligence',r:1000,
   l:'Apprendre 1000 mots francais avec leur definition precise en 7 jours. Maitriser sa propre langue est une arme.',
   s:['Lundi : 150 mots','Mardi : 150 mots','Mercredi : 150 mots','Jeudi : 150 mots','Vendredi : 150 mots','Samedi : 150 mots','Dimanche : 100 mots et test de revision']},

  {week:13,i:'🕋',n:'5 Prieres a la Mosquee',d:'Difficile',a:'spiritualite',r:700,
   l:'Les 5 prieres a la mosquee chaque jour pendant 7 jours. La communaute, le trajet, la ponctualite.',
   s:['Lundi : 5 prieres a la mosquee','Mardi : 5 prieres a la mosquee','Mercredi : 5 prieres a la mosquee','Jeudi : 5 prieres a la mosquee','Vendredi : 5 prieres a la mosquee','Samedi : 5 prieres a la mosquee','Dimanche : 5 prieres a la mosquee']},

  // ───────────── ACTE 2 : MONTEE EN PUISSANCE ─────────────
  {week:14,i:'🔁',n:'5 Tractions Doubler Chaque Jour',d:'Extreme',a:'physique',r:1000,
   l:'Commencer a 5 tractions lundi et doubler chaque jour. Dimanche : 320 tractions, reparties dans la journee.',
   s:['Lundi : 5 tractions','Mardi : 10 tractions','Mercredi : 20 tractions','Jeudi : 40 tractions','Vendredi : 80 tractions','Samedi : 160 tractions','Dimanche : 320 tractions']},

  {week:15,i:'🛏️',n:'Le Spartiate',d:'Extreme',a:'discipline',r:1000,
   l:'Dormir sur le sol, zero confort superflu, 7 jours. Le confort est un choix, pas une necessite.',
   s:['Nuit 1 : sommeil sur le sol','Nuit 2 : sommeil sur le sol','Nuit 3 : sommeil sur le sol','Nuit 4 : sommeil sur le sol','Nuit 5 : sommeil sur le sol','Nuit 6 : sommeil sur le sol','Nuit 7 : sommeil sur le sol']},

  {week:16,i:'🌟',n:'Les 99 Noms d Allah',d:'Extreme',a:'spiritualite',r:1000,
   l:'14 noms par jour avec leur sens profond et leur contexte coranique. Test final : tous avec leur sens, de memoire.',
   s:['Lundi : noms 1 a 14 avec leur sens','Mardi : noms 15 a 28','Mercredi : noms 29 a 42','Jeudi : noms 43 a 56','Vendredi : noms 57 a 70','Samedi : noms 71 a 84','Dimanche : noms 85 a 99 puis test complet de memoire']},

  {week:17,i:'🥗',n:'L Abstinent Total',d:'Difficile',a:'nutrition',r:700,
   l:'Zero nourriture transformee, tu cuisines tout. Tu realises a quel point ton alimentation depend de la facilite.',
   s:['Lundi : tout cuisine maison','Mardi : tout cuisine maison','Mercredi : tout cuisine maison','Jeudi : tout cuisine maison','Vendredi : tout cuisine maison','Samedi : tout cuisine maison','Dimanche : tout cuisine maison']},

  {week:18,i:'⚖️',n:'Le Bouclier Juridique',d:'Difficile',a:'intelligence',r:700,
   l:'Apprendre les lois et codes utiles dans la vie de tous les jours pour te proteger : police, achats, logement, travail. Sources fiables : Legifrance et service-public.fr. Ce n est pas un conseil juridique personnalise.',
   s:['Lundi : les bases, hierarchie des lois et comment trouver un texte fiable','Mardi : police et controle d identite, tes droits et tes obligations','Mercredi : garde a vue, plainte et amendes, tes droits','Jeudi : achats et consommation, garanties, retractation, arnaques et litiges','Vendredi : logement, bail, caution et droits du locataire','Samedi : travail, banque et assurances, les reflexes a connaitre','Dimanche : fiche memo d une page par theme et test de revision']},
  
  {week:19,i:'🤸',n:'Le Handstand',d:'Legendaire',a:'physique',r:1500,
   l:'Toute la semaine pour apprendre a tenir un handstand 10 secondes dimanche. Force, equilibre, depassement.',
   s:['Lundi : position dos au mur','Mardi : poirier face au mur','Mercredi : gainage et poignets','Jeudi : decoller un pied puis l autre du mur','Vendredi : essais libres 15 min','Samedi : repos et mobilite d epaules','Dimanche : tenir 10 secondes']},

  {week:20,i:'📚',n:'Lire 1 Livre par Jour',d:'Extreme',a:'intelligence',r:1000,
   l:'7 livres en 7 jours. Tu lis, tu extrais l essentiel, tu notes ce que ca change en toi.',
   s:['Lundi : livre 1 lu et resume','Mardi : livre 2 lu et resume','Mercredi : livre 3 lu et resume','Jeudi : livre 4 lu et resume','Vendredi : livre 5 lu et resume','Samedi : livre 6 lu et resume','Dimanche : livre 7 lu et resume']},

  {week:21,i:'🗿',n:'Le Stoique',d:'Difficile',a:'mental',r:700,
   l:'Zero plainte, zero commentaire negatif, 7 jours. Tu decouvres combien de tes paroles sont de l energie negative.',
   s:['Lundi : zero plainte','Mardi : zero plainte','Mercredi : zero plainte','Jeudi : zero plainte','Vendredi : zero plainte','Samedi : zero plainte','Dimanche : zero plainte']},

  {week:22,i:'🍽️',n:'Manger la Meme Chose 7 Jours',d:'Difficile',a:'discipline',r:700,
   l:'Exactement les memes repas chaque jour. Discipline totale et detachement de la nourriture comme plaisir.',
   s:['Lundi : memes repas','Mardi : memes repas','Mercredi : memes repas','Jeudi : memes repas','Vendredi : memes repas','Samedi : memes repas','Dimanche : memes repas']},

  {week:23,i:'🔥',n:'Le Maitre du Feu',d:'Difficile',a:'nutrition',r:700,
   l:'Cuisiner 7 plats complexes que tu ne sais pas faire, un par jour, pour quelqu un d autre.',
   s:['Lundi : plat 1 prepare pour quelqu un','Mardi : plat 2','Mercredi : plat 3','Jeudi : plat 4','Vendredi : plat 5','Samedi : plat 6','Dimanche : plat 7']},

  {week:24,i:'🎹',n:'You Say Run au Piano',d:'Legendaire',a:'execution',r:1500,
   l:'Apprendre et maitriser ce morceau au piano, de zero a une execution propre en 7 jours.',
   s:['Lundi : main droite, premiere partie','Mardi : main gauche, premiere partie','Mercredi : deux mains, premiere partie','Jeudi : deuxieme partie','Vendredi : assembler le morceau','Samedi : jouer sans partition','Dimanche : execution propre du debut a la fin']},

  {week:25,i:'🌀',n:'Le Backflip',d:'Legendaire',a:'physique',r:1500,
   l:'Toute la semaine pour apprendre un backflip, a reussir seul dimanche. Securite : tapis epais et pareur obligatoires pendant l apprentissage.',
   s:['Lundi : saut en arriere groupe au sol','Mardi : rotations arriere sur tapis epais','Mercredi : backflip avec pareur','Jeudi : backflip avec pareur sur herbe ou tapis','Vendredi : repetitions avec pareur','Samedi : repos et visualisation','Dimanche : backflip reussi seul']},

  {week:26,i:'📜',n:'Les 40 Hadiths',d:'Extreme',a:'spiritualite',r:1000,
   l:'Memoriser et comprendre les 40 hadiths de Nawawi en 7 jours. Il prepare ton boss des 100 Hadiths (S36).',
   s:['Lundi : hadiths 1 a 6','Mardi : hadiths 7 a 12','Mercredi : hadiths 13 a 18','Jeudi : hadiths 19 a 24','Vendredi : hadiths 25 a 30','Samedi : hadiths 31 a 35','Dimanche : hadiths 36 a 40 puis recitation complete']},

  // ───────────── ACTE 3 : LE FEU ─────────────
  {week:27,i:'🎯',n:'Demander l Intimidant',d:'Extreme',a:'social',r:1000,
   l:'Demander quelque chose d intimidant a 1 personne differente chaque jour. 7 demandes que tu n oserais pas faire.',
   s:['Lundi : demande 1','Mardi : demande 2','Mercredi : demande 3','Jeudi : demande 4','Vendredi : demande 5','Samedi : demande 6','Dimanche : demande 7']},

  {week:28,i:'🌴',n:'Sira du Prophete',d:'Extreme',a:'spiritualite',r:1000,
   l:'Memoriser et comprendre la vie complete du Prophete en 7 jours. Pas lire, mais comprendre et pouvoir raconter.',
   s:['Lundi : naissance et jeunesse','Mardi : debut de la revelation','Mercredi : periode mecquoise','Jeudi : l Hegire vers Medine','Vendredi : batailles de Badr et Uhud','Samedi : Hudaybiyya et conquete de la Mecque','Dimanche : raconter la Sira de memoire']},

  {week:29,i:'🎩',n:'Tours de Magie',d:'Extreme',a:'execution',r:1000,
   l:'1 tour de magie appris et maitrise par jour pendant 7 jours. Dimanche : un show complet devant des gens.',
   s:['Lundi : tour 1 maitrise','Mardi : tour 2 maitrise','Mercredi : tour 3 maitrise','Jeudi : tour 4 maitrise','Vendredi : tour 5 maitrise','Samedi : tour 6 maitrise','Dimanche : tour 7 et show complet devant des gens']},

  {week:30,i:'🎒',n:'Sac 20 kg 30 km',d:'Extreme',a:'physique',r:1000,
   l:'Porter un sac de 20 kg et marcher 30 km en une seule journee. Chaque km avec ce poids est une negociation. Securite : bonnes chaussures, eau, pauses ; arrete en cas de douleur vive.',
   s:['Lundi : preparer le sac, l itineraire et les chaussures','Mardi : 5 km avec un sac de 10 kg','Mercredi : repos et etirements','Jeudi : 10 km avec un sac de 15 kg','Vendredi : repos, hydratation, repas riche','Samedi : repos et sommeil','Dimanche : 30 km avec 20 kg']},

  {week:31,i:'⌨️',n:'Le Dactylo',d:'Difficile',a:'execution',r:700,
   l:'Atteindre 80 mots par minute dimanche. Un test chronometre chaque jour pour mesurer ta progression.',
   s:['Lundi : test de depart et exercices','Mardi : test chronometre et exercices','Mercredi : test chronometre et exercices','Jeudi : test chronometre et exercices','Vendredi : test chronometre et exercices','Samedi : test chronometre et exercices','Dimanche : 80 mots par minute']},

  {week:32,i:'📗',n:'Lire le Coran Entier',d:'Legendaire',a:'spiritualite',r:1500,
   l:'Les 114 sourates en 7 jours, environ 4 juzz par jour. Un acte que peu de gens font dans leur vie.',
   s:['Lundi : juzz 1 a 4','Mardi : juzz 5 a 8','Mercredi : juzz 9 a 13','Jeudi : juzz 14 a 17','Vendredi : juzz 18 a 21','Samedi : juzz 22 a 26','Dimanche : juzz 27 a 30']},

  {week:33,i:'🎥',n:'Se Filmer 7 Jours',d:'Difficile',a:'social',r:700,
   l:'Filmer chaque interaction sociale et te regarder le soir. Analyser posture, regard et voix pour devenir conscient. Filme seulement avec l accord des personnes.',
   s:['Lundi : filmer et analyser le soir','Mardi : filmer et analyser le soir','Mercredi : filmer et analyser le soir','Jeudi : filmer et analyser le soir','Vendredi : filmer et analyser le soir','Samedi : filmer et analyser le soir','Dimanche : filmer et analyser le soir']},

  {week:34,i:'🥾',n:'100 km de Marche',d:'Legendaire',a:'mental',r:1500,
   l:'Marcher 100 km en une seule journee. Les 50 premiers sont physiques, les 50 derniers sont mentaux. Securite : eau, nourriture, pauses ; arrete en cas de douleur vive ou de malaise.',
   s:['Lundi : preparer itineraire, equipement et ravitaillement','Mardi : marche de 10 km','Mercredi : repos','Jeudi : marche de 20 km','Vendredi : repos, hydratation, repas riche','Samedi : repos et sommeil','Dimanche : 100 km en une journee']},

  {week:35,i:'🌐',n:'Creer un Site Web',d:'Legendaire',a:'execution',r:1500,
   l:'De zero a un site professionnel en ligne en 7 jours. Domaine, hebergement, structure, contenu, SEO.',
   s:['Lundi : objectif, plan et maquette','Mardi : nom de domaine et hebergement','Mercredi : structure et pages','Jeudi : contenu et textes','Vendredi : design et affichage mobile','Samedi : SEO et tests','Dimanche : mise en ligne']},

  {week:36,i:'🧠',n:'100 Hadiths Memorises',d:'Extreme',a:'intelligence',r:1000,
   l:'Memoriser et comprendre 100 hadiths en 7 jours. Savoir ce que chacun signifie et pourquoi.',
   s:['Lundi : hadiths 1 a 15','Mardi : hadiths 16 a 30','Mercredi : hadiths 31 a 45','Jeudi : hadiths 46 a 60','Vendredi : hadiths 61 a 75','Samedi : hadiths 76 a 90','Dimanche : hadiths 91 a 100 puis revision complete']},

  {week:37,i:'🎤',n:'Eloquence et Eye Contact',d:'Extreme',a:'social',r:1000,
   l:'7 jours d entrainement intensif a l eloquence et au regard, avec des exercices quotidiens et une analyse chaque soir.',
   s:['Lundi : discours de 3 min devant le miroir','Mardi : contact visuel 5 secondes avec 5 personnes','Mercredi : raconter une histoire sans notes','Jeudi : discours filme et analyse','Vendredi : improvisation sur un sujet tire au hasard','Samedi : prise de parole devant au moins 3 personnes','Dimanche : discours final de 5 minutes']},

  {week:38,i:'⏳',n:'Jeuner 48h',d:'Legendaire',a:'nutrition',r:1500,
   l:'48 h de jeune complet. Tu decouvres que la faim est une sensation que l esprit controle. Securite : bois de l eau, ne conduis pas si tu es faible, arrete en cas de malaise, avis medical en cas de souci de sante.',
   s:['Preparation : dernier repas equilibre et hydratation','Heures 0 a 12 : jeune tenu','Heures 12 a 24 : jeune tenu','Heures 24 a 36 : jeune tenu','Heures 36 a 48 : jeune tenu','Rupture douce du jeune']},

  {week:39,i:'🏃',n:'UTMM 271 Allers-Retours',d:'Legendaire',a:'physique',r:1500,
   l:'271 allers-retours des escaliers de la rue Foyatier. Une epreuve de volonte pure dans ta propre ville.',
   s:['Lundi : reperage et 30 allers-retours','Mardi : 60 allers-retours','Mercredi : repos','Jeudi : 90 allers-retours','Vendredi : repos et mobilite','Samedi : repos, hydratation et repas','Dimanche : 271 allers-retours']},

  // ───────────── ACTE 4 : L'ASCENSION ─────────────
  {week:40,i:'💪',n:'1000 Pompes en une Journee',d:'Legendaire',a:'physique',r:1500,
   l:'1000 pompes dans la meme journee. Tu les decoupes comme tu veux, mais le total doit etre fait avant minuit.',
   s:['Lundi : 200 pompes','Mardi : 300 pompes','Mercredi : repos actif','Jeudi : 400 pompes','Vendredi : repos complet','Samedi : etirements et sommeil','Dimanche : 1000 pompes avant minuit']},

  {week:41,i:'🔢',n:'Calcul Mental Rapide',d:'Extreme',a:'intelligence',r:1000,
   l:'Enchainer additions, soustractions, multiplications et divisions comme un jeu tele. 7 jours d entrainement intensif.',
   s:['Lundi : additions et soustractions rapides','Mardi : tables de multiplication','Mercredi : multiplications a 2 chiffres','Jeudi : divisions','Vendredi : enchainement melange chronometre','Samedi : serie de 50 calculs','Dimanche : test final, 50 calculs enchaines']},

  {week:42,i:'🤲',n:'Priere en Khushou Total',d:'Legendaire',a:'spiritualite',r:1500,
   l:'7 jours a prier avec une presence totale, chaque priere comme si c etait la derniere. Tu ecris ce que tu ressens.',
   s:['Lundi : 5 prieres en presence totale et note ecrite','Mardi : 5 prieres en presence totale et note ecrite','Mercredi : 5 prieres en presence totale et note ecrite','Jeudi : 5 prieres en presence totale et note ecrite','Vendredi : 5 prieres en presence totale et note ecrite','Samedi : 5 prieres en presence totale et note ecrite','Dimanche : 5 prieres en presence totale et note ecrite']},

  {week:43,i:'🏋️',n:'Le Muscle-Up',d:'Legendaire',a:'physique',r:1500,
   l:'Un muscle-up strict dimanche, avec une progression chaque jour. Tu passes de la traction a la barre au-dessus de la tete.',
   s:['Lundi : tractions explosives','Mardi : dips profonds et tirage haut','Mercredi : transition (negatifs)','Jeudi : muscle-up avec elastique','Vendredi : repos','Samedi : series de transition','Dimanche : 1 muscle-up strict']},

  {week:44,i:'⛺',n:'72h Dehors sans Maison',d:'Legendaire',a:'mental',r:1500,
   l:'72 h dehors, pas de maison, pas d hotel, tu dors ou tu peux, telephone eteint. Securite : verifie la meteo, prends de quoi t abriter, previens un proche et garde un moyen d appeler en urgence.',
   s:['Preparation : materiel, meteo, proche prevenu','Jour 1 : dehors, nuit 1 passee dehors','Jour 2 : dehors, nuit 2 passee dehors','Jour 3 : dehors, nuit 3 passee dehors','Retour : bilan ecrit']},

  {week:45,i:'🏅',n:'Le Triathlete',d:'Legendaire',a:'physique',r:1500,
   l:'Nager 500 m, courir 5 km et faire 100 pompes chaque jour pendant 7 jours. Ce boss montre ce que tu es devenu.',
   s:['Lundi : 500 m nage, 5 km course, 100 pompes','Mardi : 500 m nage, 5 km course, 100 pompes','Mercredi : 500 m nage, 5 km course, 100 pompes','Jeudi : 500 m nage, 5 km course, 100 pompes','Vendredi : 500 m nage, 5 km course, 100 pompes','Samedi : 500 m nage, 5 km course, 100 pompes','Dimanche : 500 m nage, 5 km course, 100 pompes']},

  {week:46,i:'🛡️',n:'La Citadelle du Musulman',d:'Extreme',a:'spiritualite',r:1000,
   l:'Memoriser et comprendre toutes les duas essentielles. Savoir ce que tu dis et pourquoi a chaque invocation.',
   s:['Lundi : duas du reveil et du coucher','Mardi : duas de la maison et des vetements','Mercredi : duas de l ablution et de la priere','Jeudi : duas du matin et du soir','Vendredi : duas du voyage et de la nourriture','Samedi : duas des epreuves et du pardon','Dimanche : revision complete avec le sens']},

  {week:47,i:'🧊',n:'Rubik s Cube en 30 Secondes',d:'Extreme',a:'execution',r:1000,
   l:'Tu sais deja le faire en moins d 1 min. 7 jours pour descendre sous les 30 secondes.',
   s:['Lundi : chrono de depart et 20 resolutions','Mardi : travailler la croix et les premiers etages','Mercredi : apprendre des algorithmes plus rapides','Jeudi : 30 resolutions chronometrees','Vendredi : reduire les pauses entre les etapes','Samedi : 50 resolutions','Dimanche : une resolution sous 30 secondes']},

  {week:48,i:'🔗',n:'Le Connecteur',d:'Extreme',a:'social',r:1000,
   l:'Creer 5 nouvelles relations solides en 7 jours. Les initier, les nourrir, en consolider 2.',
   s:['Lundi : initier la relation 1','Mardi : initier la relation 2','Mercredi : initier la relation 3','Jeudi : nourrir les nouvelles relations','Vendredi : initier la relation 4','Samedi : initier la relation 5','Dimanche : consolider 2 relations solides']},

  {week:49,i:'🤹',n:'Jongler et Tour du Monde',d:'Extreme',a:'execution',r:1000,
   l:'Apprendre a jongler avec 3 balles, enchainer 100 lancers et reussir un tour du monde dimanche.',
   s:['Lundi : jonglage avec 2 balles','Mardi : 3 balles, cascade de base','Mercredi : 30 lancers','Jeudi : 60 lancers','Vendredi : apprendre le tour du monde','Samedi : repetitions du tour du monde','Dimanche : 100 lancers et tour du monde reussi']},

  {week:50,i:'🌑',n:'48h sans Dormir',d:'Legendaire',a:'mental',r:1500,
   l:'Un journal toutes les 2 h pour observer ton cerveau a minuit, a 3 h et a 30 h. Securite : ne conduis pas pendant ce defi et arrete si tu te sens mal.',
   s:['Preparation : bien dormir la veille et planifier le journal','Heures 0 a 12 : journal toutes les 2 h','Heures 12 a 24 : journal toutes les 2 h','Heures 24 a 36 : journal toutes les 2 h','Heures 36 a 48 : journal toutes les 2 h','Recuperation : dormir et relire le journal']},

  {week:51,i:'🌌',n:'Al-Kahf et Al-Mulk de Memoire',d:'Extreme',a:'spiritualite',r:1000,
   l:'Apprendre les deux sourates par coeur dans la semaine et les reciter sans erreur dimanche. Al-Kahf est celle du vendredi.',
   s:['Lundi : Al-Mulk, versets 1 a 15','Mardi : Al-Mulk, versets 16 a 30','Mercredi : Al-Kahf, versets 1 a 30','Jeudi : Al-Kahf, versets 31 a 60','Vendredi : Al-Kahf, versets 61 a 85','Samedi : Al-Kahf, versets 86 a 110','Dimanche : reciter les deux sourates sans erreur']},

  {week:52,i:'👑',n:'Courir 100 km',d:'Mythique',a:'discipline',r:3000,
   l:'100 km en une seule journee, le boss final. Ce que tu decouvres sur toi apres le 70eme km ne s oublie pas. Securite : eau, nourriture, pauses ; arrete en cas de douleur vive ou de malaise.',
   s:['Lundi : plan de course, ravitaillement, equipement','Mardi : sortie facile de 8 km','Mercredi : repos','Jeudi : sortie de 12 km','Vendredi : repos et repas riche','Samedi : repos et sommeil','Dimanche : 100 km en une journee']}

];
