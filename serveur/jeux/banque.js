// Contenu des 4 jeux. Qui suis-je : [facile, difficile]
const l = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
export const QUI = {
  celebrites: [l("Napoléon,Cléopâtre,Albert Einstein,Charlie Chaplin,Père Noël,Omar Sy,Teddy Riner,Jules César,Louis XIV,Jeanne d'Arc,Charles de Gaulle,Coluche,Thomas Pesquet,Mona Lisa,Cyril Lignac,Barack Obama"), l("Marie Curie,Louis Pasteur,Frida Kahlo,Christophe Colomb,Gandhi,Simone Veil,Léonard de Vinci,Vincent van Gogh,Elon Musk,Stephen Hawking,Victor Hugo,Coco Chanel")],
  cinema: [l("Harry Potter,Dark Vador,James Bond,Louis de Funès,Spider-Man,Shrek,Indiana Jones,Rocky,Forrest Gump,Jack Sparrow,E.T.,Jean Dujardin,Batman"), l("Amélie Poulain,Audrey Hepburn,Alfred Hitchcock,Quentin Tarantino,Gandalf,Terminator,Marilyn Monroe,Hannibal Lecter,Belmondo,Marty McFly")],
  musique: [l("Michael Jackson,Johnny Hallyday,Céline Dion,Madonna,Elvis Presley,Stromae,Aya Nakamura,Jul,Beyoncé,Mozart,Angèle,Soprano"), l("Freddie Mercury,Édith Piaf,Bob Marley,Jacques Brel,Beethoven,David Bowie,Serge Gainsbourg,Charles Aznavour,Daft Punk,Mylène Farmer")],
  sport: [l("Kylian Mbappé,Zinédine Zidane,Lionel Messi,Cristiano Ronaldo,Usain Bolt,Teddy Riner,Antoine Dupont,Tony Parker,Rafael Nadal,Léon Marchand"), l("Mohamed Ali,Michael Jordan,Marie-José Pérec,Michael Schumacher,Sébastien Chabal,Eddy Merckx,Serena Williams,Martin Fourcade,Tiger Woods")],
  fictifs: [l("Mickey,Astérix,Obélix,Tintin,Superman,Cendrillon,Pinocchio,Homer Simpson,Bob l'éponge,Pikachu,Blanche-Neige,Zorro,Schtroumpfette,Barbie"), l("Sherlock Holmes,Dracula,Frankenstein,Lucky Luke,Robin des Bois,Don Quichotte,Le Petit Prince,Arsène Lupin,Gaston Lagaffe,Fantômas")],
  objets: [l("Grille-pain,Parapluie,Brosse à dents,Télécommande,Aspirateur,Ventilateur,Valise,Lunettes,Réveil,Frigo,Échelle,Téléphone,Ballon,Fourchette"), l("Tire-bouchon,Boussole,Sablier,Bouillotte,Métronome,Paratonnerre,Agrafeuse,Passoire,Extincteur,Stéthoscope")],
  animaux: [l("Girafe,Éléphant,Pingouin,Kangourou,Dauphin,Crocodile,Lion,Chat,Vache,Escargot,Requin,Singe,Cheval,Poule"), l("Ornithorynque,Paresseux,Hérisson,Flamant rose,Caméléon,Pieuvre,Autruche,Lama,Chauve-souris,Hippocampe,Suricate")],
};
// Le menteur : [question, bonne réponse]
export const MENTEUR = [
  ["Quelle est la capitale de l'Australie ?", "Canberra"], ["Quel animal peut dormir debout ?", "Le cheval (aussi la girafe, l'éléphant)"], ["Quel est le plus grand désert du monde ?", "L'Antarctique"],
  ["Quelle est la capitale du Canada ?", "Ottawa"], ["Combien de pattes a une araignée ?", "8"], ["Quelle planète est la plus proche du Soleil ?", "Mercure"], ["Quel est le plus long fleuve de France ?", "La Loire"],
  ["En quelle année l'homme a-t-il marché sur la Lune ?", "1969"], ["Qui a peint la Joconde ?", "Léonard de Vinci"], ["Quel est le plus grand océan ?", "Le Pacifique"], ["Quel fruit donne le vin ?", "Le raisin"],
  ["Combien de joueurs dans une équipe de rugby à XV ?", "15"], ["Quel est le plus haut sommet du monde ?", "L'Everest"], ["Dans quel pays se trouve Marrakech ?", "Le Maroc"], ["Quel métal est liquide à température ambiante ?", "Le mercure"],
  ["Combien d'os a un adulte ?", "Environ 206"], ["Quelle est la capitale du Brésil ?", "Brasilia"], ["Quel oiseau peut voler en arrière ?", "Le colibri"], ["Combien de cœurs a une pieuvre ?", "3"],
  ["Quel est le plus grand animal du monde ?", "La baleine bleue"], ["De quel pays vient la pizza ?", "L'Italie"], ["Quelle est la monnaie du Japon ?", "Le yen"], ["Qui a écrit Les Misérables ?", "Victor Hugo"],
  ["Combien de temps met la Terre pour faire le tour du Soleil ?", "Un an"], ["Quel gaz les plantes absorbent-elles ?", "Le CO2"], ["Quelle ville est surnommée la Ville rose ?", "Toulouse"], ["Quel est le plus petit pays du monde ?", "Le Vatican"],
  ["Comment s'appelle le petit du cerf ?", "Le faon"], ["Combien de couleurs dans l'arc-en-ciel ?", "7"], ["Quelle mer borde Nice ?", "La Méditerranée"], ["Quel est l'animal terrestre le plus rapide ?", "Le guépard"],
  ["Dans quelle ville se trouve le Colisée ?", "Rome"], ["Quel est l'organe le plus grand du corps humain ?", "La peau"], ["Quelle est la capitale de la Suisse ?", "Berne"], ["Quel fromage met-on dans la tartiflette ?", "Le reblochon"],
];
// L'intrus : [mot, mot proche]. facile = mots un peu éloignés, difficile = très proches
export const INTRUS = {
  facile: [["Chien","Loup"],["Pizza","Crêpe"],["Vélo","Moto"],["Plage","Piscine"],["Pomme","Poire"],["Avion","Hélicoptère"],["Chat","Tigre"],["Café","Chocolat chaud"],["Canapé","Lit"],["Football","Rugby"],["Guitare","Violon"],["Neige","Pluie"],["Boulanger","Cuisinier"],["Bateau","Sous-marin"],["Montagne","Volcan"],["Lunettes","Jumelles"],["Princesse","Sorcière"],["Glace","Yaourt"]],
  difficile: [["Crocodile","Alligator"],["Champagne","Cidre"],["Raclette","Fondue"],["Métro","Tramway"],["Citron","Citron vert"],["Lac","Étang"],["Mariage","Fiançailles"],["Fauteuil","Chaise"],["Couette","Couverture"],["Dauphin","Marsouin"],["Cinéma","Théâtre"],["Croissant","Pain au chocolat"],["Ski","Snowboard"],["Lapin","Lièvre"],["Confiture","Compote"],["Château","Palais"],["Bougie","Lampe"],["Camping","Caravane"]],
};
// Tu préfères
const p = (s) => s.split(";").map((x) => x.split("|").map((y) => y.trim()));
export const PREFERE = {
  humour: p("Parler comme un bébé toute la journée|Rire à chaque fois qu'on te parle; Avoir un nez de clown à vie|Avoir des chaussures de clown à vie; Éternuer des confettis|Pleurer des paillettes; Chanter au lieu de parler|Danser au lieu de marcher; Avoir la voix d'un canard|Le rire d'une chèvre; Que ton chien parle de toi|Que ton téléphone parle de toi; Sentir la frite|Sentir le poisson"),
  absurde: p("Te battre contre 1 canard géant|Contre 100 petits chevaux; Avoir des doigts en saucisses|Des cheveux en spaghettis; Être une chaise une journée|Être une porte une journée; Avoir 3 bras|Avoir 3 jambes; Vivre dans une maison en fromage|Dans une maison en chocolat qui fond; Parler aux animaux|Que les meubles te parlent; Avoir une queue de singe|Des oreilles de lapin"),
  quotidien: p("Ne plus jamais manger de chocolat|Ne plus jamais boire de café; Vivre sans musique|Vivre sans cinéma; Ne plus avoir de téléphone|Ne plus avoir de voiture; Toujours avoir trop chaud|Toujours avoir trop froid; Faire la vaisselle à vie|Faire le repassage à vie; Te lever à 5 h|Te coucher à 21 h; Pizza tous les jours|Sushis tous les jours"),
  extreme: p("Sauter en parachute|Plonger avec des requins; Dormir seul en forêt|Dormir seul dans un château hanté; Manger un insecte|Boire un verre de vinaigre; Un an sur une île déserte|Un an dans une station polaire; Traverser l'océan à la voile|Gravir un sommet enneigé; Voyager dans le passé|Voyager dans le futur; Marcher sur un fil|Sauter à l'élastique"),
  culture: p("Parler toutes les langues|Jouer de tous les instruments; Dîner avec Léonard de Vinci|Dîner avec Cléopâtre; Peindre comme Picasso|Chanter comme Céline Dion; Vivre au Moyen Âge|Vivre en l'an 3000; Visiter l'Égypte|Visiter le Japon; Écrire un best-seller|Tourner un film culte; Tout savoir en histoire|Tout savoir en sciences"),
  insolite: p("Lire dans les pensées|Devenir invisible; Gagner 1 million d'euros|Voyager gratuitement toute ta vie; Voler comme un oiseau|Respirer sous l'eau; Ne jamais dormir|Ne jamais avoir faim; Arrêter le temps|Revenir 10 minutes en arrière; Te téléporter|Déplacer les objets par la pensée; Connaître ton avenir|Changer un moment de ton passé"),
};
