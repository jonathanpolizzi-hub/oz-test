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
// Le menteur : des questions sur soi, sinon pas de mensonge possible
export const MENTEUR = [
  "La chose la plus bizarre que tu as déjà mangée ?",
  "La plus grosse bêtise que tu as faite petit ?",
  "Ton pire moment de honte ?",
  "Tu gagnes 1 million ce soir : ton premier achat ?",
  "Tu es invisible une heure : tu fais quoi ?",
  "Un extraterrestre sonne chez toi : tu lui dis quoi ?",
  "Le métier que tu voulais faire petit ?",
  "Ton surnom le plus ridicule ?",
  "La chanson que tu chantes sous la douche ?",
  "Le plat que tu ne peux pas avaler ?",
  "Ta plus grande peur un peu idiote ?",
  "Le cadeau le plus nul que tu as reçu ?",
  "Coincé dans un ascenseur : avec quelle star ?",
  "Tu trouves un singe dans ta cuisine : tu fais quoi ?",
  "Ton talent caché ?",
  "La dernière chose qui t’a fait pleurer de rire ?",
  "Le truc le plus étrange dans ton sac ou ta poche ?",
  "Si tu étais un animal, lequel et pourquoi ?",
  "Ta pire coupe de cheveux ?",
  "Tu es président un jour : ta première loi ?",
  "L’excuse la plus folle que tu as inventée ?",
  "Le dessin animé que tu regardes en cachette ?",
  "Ta bêtise en cuisine ?",
  "Sur une île déserte, ton seul objet ?",
  "Un super pouvoir complètement inutile que tu voudrais ?",
  "Tu arrives en pyjama à un mariage : tu dis quoi ?",
  "Ta plus longue grasse matinée, et pourquoi ?",
  "La chose que tu fais quand personne ne regarde ?",
  "Le prénom que tu donnerais à une chèvre ?",
  "Un fantôme dans ta chambre : ta réaction ?",
  "Ta danse préférée en soirée, décris-la ?",
  "La pire odeur que tu as sentie ?",
  "Ton voyage le plus raté ?",
  "Le mot que tu dis toujours de travers ?",
  "Ton doudou, il s’appelait comment et c’était quoi ?",
  "Tu te réveilles en chat : ta première mission ?",
  "La célébrité que tu aurais aimé être une journée ?",
  "Ta chose préférée à grignoter à minuit ?",
  "Le moment où tu t’es senti le plus courageux ?",
  "Un génie t’offre un vœu pour ta maison : lequel ?",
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
