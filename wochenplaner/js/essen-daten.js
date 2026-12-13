/* Essen – feste Daten: Lebensmittel, Nährwerte, Rezepte (aus „Wochentisch“ übernommen).
   hist: 0 gut verträglich · 1 mäßig · 2 unverträglich · 3 stark unverträglich (vereinfacht nach SIGHI-Liste)
   flags: l Laktose · g Gluten · f Fruktose · n Nüsse · e Ei · fi Fisch · s Soja */
const CATS={gem:"Obst & Gemüse",get:"Getreide & Beilagen",mil:"Milch & Ei",fle:"Fleisch & Fisch",fer:"Fertiggerichte & Teigwaren",vor:"Vorrat & Gewürze",dri:"Getränke",son:"Sonstiges"};
const CAT_IC={gem:"leaf",get:"wheat",mil:"milk",fle:"fish",fer:"pot",vor:"jar",dri:"cup",son:"tag"};
const LOCS={kuehl:"Kühlschrank",tk:"Tiefkühler",schrank:"Vorratsschrank",raum:"Obstkorb & Raumtemperatur"};
const LOC_IC={kuehl:"fridge",tk:"snow",schrank:"jar",raum:"leaf"};
const KUEHL_GEM=new Set(["Frühlingszwiebeln","Brokkoli","Blattsalat","Spinat","Champignons","Heidelbeeren","Erdbeeren","Petersilie","Schnittlauch","Zucchini","Paprika","Gurke","Fenchel","Lauch","Karotte","Pastinake"]);
const ING_RAW=[
 ["Zucchini","Stk","gem",0,""],["Karotte","Stk","gem",0,"",["karotten","möhre","möhren","mohrrüben","mohrrübe","rüebli","bundmöhren","bundkarotten","babykarotten"]],["Brokkoli","g","gem",1,""],
 ["Kürbis","g","gem",0,"",["hokkaido","hokaido","hokkaidokürbis","butternut","butternutkürbis","muskatkürbis","speisekürbis","kürbis hokkaido","kürbis butternut"]],["Kartoffeln","g","gem",0,"",["kartoffel","speisekartoffeln"]],["Süßkartoffel","g","gem",0,"",["süßkartoffeln"]],
 ["Paprika","Stk","gem",1,"",["paprikaschote","paprika rot","spitzpaprika"]],["Gurke","Stk","gem",0,"",["salatgurke"]],["Fenchel","Stk","gem",0,""],["Pastinake","Stk","gem",0,"",["pastinaken"]],
 ["Blattsalat","Stk","gem",0,"",["salat","kopfsalat","eisbergsalat","feldsalat"]],["Zwiebel","Stk","gem",0,"",["zwiebeln","schalotte","schalotten","gemüsezwiebel","speisezwiebel"]],["Frühlingszwiebeln","Bund","gem",0,"",["frühlingszwiebel","lauchzwiebeln","lauchzwiebel"]],["Knoblauch","Zehe","gem",0,"",["knoblauchzehe","knoblauchzehen"]],["Lauch","Stk","gem",0,"",["porree"]],
 ["Tomaten","g","gem",2,"",["tomate","cherrytomaten","dosentomaten","passierte tomaten","strauchtomaten"]],["Spinat","g","gem",3,"",["blattspinat"]],["Aubergine","Stk","gem",2,""],
 ["Avocado","Stk","gem",3,""],["Champignons","g","gem",2,"",["pilze","champignon"]],["Apfel","Stk","gem",0,"f",["äpfel"]],["Birne","Stk","gem",0,"f",["birnen"]],
 ["Heidelbeeren","g","gem",0,"",["blaubeeren"]],["Banane","Stk","gem",2,"f",["bananen"]],["Zitrone","Stk","gem",2,"",["zitronen","zitronensaft"]],["Erdbeeren","g","gem",2,""],
 ["Ingwer","g","gem",0,""],["Petersilie","Bund","gem",0,""],["Basilikum","Bund","gem",0,""],["Schnittlauch","Bund","gem",0,""],
 ["Reis","g","get",0,"",["basmati","basmatireis","langkornreis","risottoreis","jasminreis"]],["Nudeln","g","get",0,"g",["spaghetti","penne","pasta","fusilli","bandnudeln"]],
 ["Haferflocken","g","get",0,"g",["hafer"]],["Hirse","g","get",0,""],["Quinoa","g","get",0,""],["Dinkelmehl","g","get",0,"g",["mehl","weizenmehl"]],
 ["Brot","Scheibe","get",1,"g",["dinkelbrot","toast","brötchen","vollkornbrot"]],["Reiswaffeln","Stk","get",0,""],["Couscous","g","get",0,"g",["kuskus","cous cous"]],
 ["Rote Linsen","g","get",1,"",["linsen"]],["Kichererbsen","g","get",1,""],
 ["Milch","ml","mil",0,"l",["vollmilch","frischmilch","h-milch"]],["Butter","g","mil",0,"l"],["Sahne","ml","mil",0,"l",["schlagsahne","kochsahne"]],["Frischkäse","g","mil",0,"l"],
 ["Mozzarella","g","mil",0,"l"],["Quark","g","mil",0,"l",["magerquark","speisequark"]],["Naturjoghurt","g","mil",1,"l",["joghurt"]],
 ["Parmesan","g","mil",3,"l",["hartkäse","grana padano"]],["Gouda","g","mil",3,"l",["käse","bergkäse","emmentaler"]],["Feta","g","mil",2,"l",["schafskäse","hirtenkäse"]],["Ei","Stk","mil",0,"e",["eier"]],
 ["Haferdrink","ml","mil",0,"g",["hafermilch"]],
 ["Hähnchenbrust","g","fle",0,"",["hähnchen","hühnchen","hähnchenfilet","hähnchenbrustfilet","hühnerbrust"]],["Putenbrust","g","fle",0,"",["pute","putenfilet","putenschnitzel"]],
 ["Rinderhack","g","fle",1,"",["hackfleisch","hack","gemischtes hack"]],["Lachs (TK)","g","fle",1,"fi",["lachs","lachsfilet"]],["Kabeljau (TK)","g","fle",1,"fi",["kabeljau","fisch","seelachs","fischfilet"]],
 ["Thunfisch (Dose)","g","fle",3,"fi",["thunfisch"]],["Salami","g","fle",3,""],["Kochschinken","g","fle",1,"",["schinken"]],["Räucherlachs","g","fle",3,"fi"],
 ["Olivenöl","ml","vor",0,""],["Rapsöl","ml","vor",0,"",["öl","sonnenblumenöl"]],["Salz","Prise","vor",0,""],["Kokosmilch","ml","vor",1,""],
 ["Gemüsebrühe","ml","vor",1,"",["brühe","gemüsebrühe pulver","brühpulver","brühwürfel","gemüsebrühwürfel","gemüsefond","fond","bouillon","gemüsebouillon","instantbrühe","klare brühe"]],["Honig","EL","vor",0,"f"],["Ahornsirup","EL","vor",0,""],["Tomatenmark","EL","vor",3,""],
 ["Sojasauce","EL","vor",3,"s g",["sojasoße"]],["Balsamico","EL","vor",3,"",["balsamicoessig","aceto balsamico"]],["Weinessig","ml","vor",3,"",["rotweinessig","weißweinessig","weisswein essig","rotwein essig"]],["Apfelessig","ml","vor",1,"",["apfel essig","obstessig"]],["Essig","ml","vor",1,"",["branntweinessig","tafelessig","essigessenz"]],["Walnüsse","g","vor",3,"n",["walnuss"]],
 ["Mandeln","g","vor",1,"n",["mandel"]],["Kürbiskerne","g","vor",0,""],["Erdnussbutter","g","vor",2,"n"],["Kakao","g","vor",3,"",["schokolade"]],["Kurkuma","TL","vor",0,""],
 ["Wasser","ml","vor",0,"",["leitungswasser","trinkwasser"]],["Zimt","TL","vor",1,""],["Zucker","g","vor",0,""],
 ["Pfeffer","Prise","vor",1,"",["schwarzer pfeffer","pfeffer schwarz","pfeffer weiß","weißer pfeffer"]],["Muskat","Prise","vor",1,"",["muskatnuss"]],
 ["Paprikapulver","TL","vor",1,"",["paprika edelsüß","paprika rosenscharf","paprikagewürz"]],["Curry","TL","vor",1,"",["currypulver"]],
 ["Oregano","TL","vor",0,""],["Thymian","TL","vor",0,""],["Rosmarin","TL","vor",0,""],["Kreuzkümmel","TL","vor",0,"",["cumin"]],["Lorbeer","Stk","vor",0,"",["lorbeerblatt","lorbeerblätter"]]
];
/* kcal: je 100 g/ml bzw. je Stück/EL/Bund … (gerundete Richtwerte) */
const KC={Zucchini:60,Karotte:30,Brokkoli:34,"Kürbis":40,Kartoffeln:77,"Süßkartoffel":86,Paprika:40,Gurke:50,Fenchel:75,Pastinake:90,Blattsalat:40,Zwiebel:40,"Frühlingszwiebeln":30,Knoblauch:4,Lauch:60,
 Tomaten:18,Spinat:23,Aubergine:75,Avocado:240,Champignons:22,Apfel:80,Birne:90,Heidelbeeren:57,Banane:105,Zitrone:20,Erdbeeren:32,Ingwer:80,Petersilie:15,Basilikum:10,Schnittlauch:10,
 Reis:350,Nudeln:355,Haferflocken:370,Hirse:355,Quinoa:360,Dinkelmehl:340,Brot:110,Reiswaffeln:30,Couscous:360,"Rote Linsen":340,Kichererbsen:120,
 Milch:64,Butter:740,Sahne:300,"Frischkäse":250,Mozzarella:250,Quark:70,Naturjoghurt:65,Parmesan:400,Gouda:360,Feta:270,Ei:80,Haferdrink:45,
 "Hähnchenbrust":110,Putenbrust:105,Rinderhack:250,"Lachs (TK)":200,"Kabeljau (TK)":80,"Thunfisch (Dose)":110,Salami:400,Kochschinken:120,"Räucherlachs":180,
 "Olivenöl":820,"Rapsöl":820,Salz:0,Kokosmilch:180,"Gemüsebrühe":5,Honig:60,Ahornsirup:50,Tomatenmark:15,Sojasauce:10,Balsamico:15,Apfelessig:20,Essig:20,Weinessig:20,"Walnüsse":650,Mandeln:600,"Kürbiskerne":560,Erdnussbutter:600,Kakao:360,Kurkuma:8,Wasser:0,Pfeffer:0,Muskat:0,Paprikapulver:6,Curry:6,Oregano:3,Thymian:3,Rosmarin:3,Kreuzkümmel:8,Lorbeer:0,Zimt:6,Zucker:400};
/* Gewicht je Stück/Packung in g */
const W={Zucchini:300,Karotte:80,Zwiebel:80,Paprika:150,Gurke:400,Apfel:150,Birne:170,Banane:120,Fenchel:250,Pastinake:150,Avocado:200,Lauch:250,Aubergine:300,Zitrone:100,Blattsalat:300,
 Kartoffeln:150,"Süßkartoffel":300,Tomaten:100,Brokkoli:400,"Kürbis":1200,"Hähnchenbrust":150,Putenbrust:150,"Lachs (TK)":125,"Kabeljau (TK)":125,Mozzarella:125,Feta:200,Quark:250,"Frischkäse":175,Butter:250,Naturjoghurt:500,Heidelbeeren:125,Erdbeeren:500,Spinat:450,Champignons:250,Rinderhack:500,Ei:60};
/* Saison (Monate 1–12) */
const SEASON={"Kürbis":[9,10,11,12],Pastinake:[10,11,12,1,2,3],Lauch:[9,10,11,12,1,2,3,4],Fenchel:[6,7,8,9,10,11],Zucchini:[6,7,8,9],Gurke:[6,7,8,9],Heidelbeeren:[7,8,9],Erdbeeren:[5,6,7],
 Apfel:[8,9,10,11,12,1,2,3,4],Birne:[8,9,10,11,12],Brokkoli:[6,7,8,9,10],Blattsalat:[5,6,7,8,9]};
/* Haltbarkeit ab Einkauf in Tagen */
const SHELF={Zucchini:7,Karotte:21,Brokkoli:4,"Kürbis":60,Kartoffeln:30,"Süßkartoffel":14,Paprika:7,Gurke:7,Fenchel:7,Pastinake:21,Blattsalat:4,Zwiebel:30,Knoblauch:30,Lauch:10,
 Tomaten:5,Spinat:3,Aubergine:6,Avocado:4,Champignons:4,Apfel:30,Birne:7,Heidelbeeren:5,Banane:5,Zitrone:21,Erdbeeren:2,Ingwer:21,Petersilie:5,Basilikum:4,Schnittlauch:5,"Frühlingszwiebeln":5};
const MONTHS=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const ING=ING_RAW.map(([name,unit,cat,hist,flags,al])=>({name,unit,cat,hist,flags:flags?flags.split(" "):[],al:al||[],kc:KC[name]}));
const ING_BY=Object.fromEntries(ING.map(i=>[i.name,i]));
/* Icon und Farbe je Lebensmittel */
const FOOD={Zucchini:["cuke","#4E8F3A"],Karotte:["carrot","#E07B24"],Brokkoli:["broccoli","#3E8E41"],"Kürbis":["pumpkin","#E58A2B"],Kartoffeln:["potato","#B58A4C"],"Süßkartoffel":["potato","#C9683A"],
 Paprika:["pepper","#D9442E"],Gurke:["cuke","#5FA04E"],Fenchel:["onion","#93B55C"],Pastinake:["carrot","#C8AE74"],Blattsalat:["leaf","#6DB34F"],"Frühlingszwiebeln":["leaf","#6DB34F"],Zwiebel:["onion","#B9824D"],Knoblauch:["garlic","#A8997F"],Lauch:["leaf","#7FA34A"],
 Tomaten:["tomato","#D93B2B"],Spinat:["leaf","#2F7D3A"],Aubergine:["pepper","#6B3F8E"],Avocado:["avocado","#5E8C31"],Champignons:["mushroom","#A08670"],Apfel:["apple","#C8372D"],Birne:["pear","#A2B23A"],
 Heidelbeeren:["berries","#4A5BA8"],Banane:["banana","#D9AE1F"],Zitrone:["lemon","#D9B71E"],Erdbeeren:["berries","#D8344A"],Ingwer:["potato","#C29A55"],Petersilie:["leaf","#3F9A4A"],Basilikum:["leaf","#3A8C46"],Schnittlauch:["leaf","#4CA048"],
 Reis:["bowl","#A3977B"],Nudeln:["pasta","#D19F35"],Haferflocken:["bowl","#B08C55"],Hirse:["bowl","#C9A43E"],Quinoa:["bowl","#B0935F"],Dinkelmehl:["jar","#B39A70"],Brot:["bread","#B47A3C"],Reiswaffeln:["bread","#BFA170"],
 Couscous:["bowl","#C9A64F"],"Rote Linsen":["beans","#D2683A"],Kichererbsen:["beans","#C29A50"],Milch:["milk","#5B8DC9"],Butter:["butter","#D9B02E"],Sahne:["milk","#7F9BC0"],"Frischkäse":["cheese","#8FA5BB"],
 Mozzarella:["cheese","#93A6B8"],Quark:["jar","#8FA3BA"],Naturjoghurt:["jar","#7E9CC2"],Parmesan:["cheese","#CFA93A"],Gouda:["cheese","#D99E22"],Feta:["cheese","#9CA88E"],Ei:["egg","#C29455"],Haferdrink:["milk","#B08C55"],
 "Hähnchenbrust":["meat","#D58F6C"],Putenbrust:["meat","#D29A7C"],Rinderhack:["meat","#B84A3E"],"Lachs (TK)":["fish","#E2775A"],"Kabeljau (TK)":["fish","#6F90AE"],"Thunfisch (Dose)":["can","#6E87A8"],Salami:["meat","#A8323A"],
 Kochschinken:["meat","#D07B80"],"Räucherlachs":["fish","#E0684A"],"Olivenöl":["oil","#8C9A2E"],"Rapsöl":["oil","#CFA92E"],Salz:["shaker","#8A96A3"],Kokosmilch:["can","#A2927C"],"Gemüsebrühe":["jar","#C2913E"],
 Honig:["drop","#D99A1E"],Ahornsirup:["drop","#B5651D"],Tomatenmark:["can","#C83A2C"],Sojasauce:["oil","#6A4A36"],Balsamico:["oil","#6A3346"],Apfelessig:["oil","#B9892E"],Weinessig:["oil","#8A3A4A"],Essig:["oil","#A7A08A"],"Walnüsse":["nut","#9A6A3E"],Mandeln:["nut","#A8754A"],"Kürbiskerne":["nut","#5F8A3A"],
 Erdnussbutter:["jar","#B07A3A"],Kakao:["jar","#6A4A3A"],Kurkuma:["shaker","#D9A21E"],Zimt:["shaker","#A0623A"],Wasser:["drop","#5B8DC9"],Pfeffer:["shaker","#4A4A48"],Muskat:["nut","#8A5A3A"],Paprikapulver:["shaker","#C8402E"],Curry:["shaker","#D9A21E"],Oregano:["leaf","#5E8A3A"],Thymian:["leaf","#6E8A4A"],Rosmarin:["leaf","#4E7A5A"],Kreuzkümmel:["shaker","#9A7A3E"],Lorbeer:["leaf","#7A9A4A"],Zucker:["jar","#9A9AAA"]};
const FC={Reis:"#EFE8D6",Nudeln:"#EBC765",Haferflocken:"#D9C08F",Hirse:"#E8CF7A",Couscous:"#E8D08A",Quinoa:"#E3D3B0",Kartoffeln:"#E3C27A",Mozzarella:"#F4F2EA","Frischkäse":"#F2EFE6",Quark:"#F3F1EA",Naturjoghurt:"#F3F1EA",
 "Hähnchenbrust":"#E8C9A6",Putenbrust:"#EDD2B3","Kabeljau (TK)":"#F1EDE6",Feta:"#F4F2EA",Brot:"#C99254",Reiswaffeln:"#E8D6AE",Ingwer:"#E2C58A",Knoblauch:"#EFE7D6",Zwiebel:"#E9D9B8",Fenchel:"#D9E6BF",Butter:"#F2D667",
 "Thunfisch (Dose)":"#C9A79A",Kokosmilch:"#F4F1EA",Pastinake:"#EADFC2",Champignons:"#CDB7A0",Kichererbsen:"#E2C27A"};
const CAT_COL={gem:"#5E9C4A",get:"#B8955C",mil:"#6E93C0",fle:"#C2665A",fer:"#B0703C",vor:"#A08A5E",dri:"#4F8FB8",son:"#8A968E"};
const ALLERG={l:"Laktose",g:"Gluten",f:"Fruktose",n:"Nüsse",e:"Ei",fi:"Fisch",s:"Soja"};
const ALLERG_LONG={l:"Laktoseintoleranz",g:"Gluten / Zöliakie",f:"Fruktoseintoleranz",n:"Nussallergie",e:"Eiallergie",fi:"Fischallergie",s:"Sojaallergie"};
const HIST_TXT=["gut verträglich","mäßig verträglich","unverträglich","stark unverträglich"];
const MEALS={f:"Frühstück",m:"Mittag",a:"Abend"};
const MEAL_IC={f:"cup",m:"sun",a:"moon"};
const DAYS=["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
const STAPLES=["Reis","Nudeln","Haferflocken","Kartoffeln","Zwiebel","Knoblauch","Olivenöl","Rapsöl","Butter","Milch","Ei","Gemüsebrühe"];
const DEFQ={Ei:6,Zwiebel:4,Knoblauch:10};
/* übliche Packungsgrößen */
const PACK={Apfelessig:500,Weinessig:500,Essig:1000,"Olivenöl":500,"Rapsöl":1000,Ei:6,Quark:250,"Frischkäse":175,Mozzarella:125,Butter:250,Sahne:200,Kokosmilch:400,Naturjoghurt:500,Parmesan:100,Feta:200,"Hähnchenbrust":400,Putenbrust:400,Rinderhack:500,"Lachs (TK)":250,"Kabeljau (TK)":400,Heidelbeeren:125,Erdbeeren:500,Champignons:250,Spinat:450};
const PRESETS=[[1300,"Kind 4–6 J."],[1700,"Kind 7–10 J."],[2100,"Jugendliche:r 13–15 J."],[1800,"Frau, wenig aktiv"],[2200,"Frau, aktiv"],[2300,"Mann, wenig aktiv"],[2800,"Mann, aktiv"],[1700,"Ab 65, wenig aktiv"]];
/* Ähnliche Produkte als Ersatz */
const SUB_GROUPS=[["Olivenöl","Rapsöl"],["Apfelessig","Essig"],["Hähnchenbrust","Putenbrust"],["Lachs (TK)","Kabeljau (TK)"],["Reis","Hirse","Quinoa","Couscous"],["Milch","Haferdrink"],["Quark","Naturjoghurt"],
 ["Petersilie","Schnittlauch","Basilikum"],["Gouda","Parmesan"],["Karotte","Pastinake"],["Honig","Ahornsirup"],["Walnüsse","Mandeln","Kürbiskerne"]];
/* Produktfamilien: alles, was dazu passt, zählt als Ersatz */
const FAMILIES=[
 {re:/käse|gouda|parmesan|mozzarella|feta|emmentaler|cheddar|edamer|pecorino|grana|tilsiter|leerdammer|appenzeller|halloumi|camembert|brie|manchego|raclette|scamorza/i,not:/frischkäse|käsekuchen|frischkäsezubereitung/i},
 {re:/zwiebel|schalotte/i},
 {re:/brühe|fond$|bouillon|brühwürfel/i},
 {re:/nudel|spaghetti|penne|fusilli|farfalle|tagliatelle|makkaroni|rigatoni|linguine|pasta/i},
 {re:/milch$|drink$/i,not:/kokosmilch|buttermilch|kondensmilch/i},
 {re:/sahne|cuisine|schmand|crème fraîche|creme fraiche/i,not:/sauerrahm/i},
 {re:/joghurt|skyr|quark/i},
 {re:/reis$/i},
 {re:/öl$/i},
 {re:/essig$/i}];
const PRESENCE=new Set(["Gemüsebrühe"]);
const BUND={Karotte:6,Radieschen:12};
const COUNT=new Set(["Stk","Zehe","Bund","Scheibe","Dose","Pck","Becher","Glas"]);
const GRUND=new Set(["Salz","Pfeffer","Wasser"]);
const SPICES=new Set(["Kurkuma","Zimt","Muskat","Paprikapulver","Curry","Oregano","Thymian","Rosmarin","Kreuzkümmel","Lorbeer"]);
const UNITS=["g","ml","Stk","EL","TL","Bund","Zehe","Scheibe","Prise","Dose","Pck","Becher","Glas"];

/* Rezepte (für 2 Normalportionen) */
const R=[
 {id:"r1",name:"Haferbrei mit Apfel",meals:"f",ingr:[["Haferflocken",100],["Milch",400],["Apfel",1],["Honig",1]],steps:"Haferflocken mit Milch 5 Min. köcheln, Apfel reiben und unterrühren, mit Honig süßen."},
 {id:"r2",name:"Heidelbeer-Quark mit Hafer",meals:"f",ingr:[["Quark",250],["Heidelbeeren",125],["Haferflocken",40],["Ahornsirup",1]],steps:"Quark glatt rühren, mit Ahornsirup süßen, Beeren und Haferflocken darüber."},
 {id:"r3",name:"Rührei mit Schnittlauch & Brot",meals:"f",ingr:[["Ei",4],["Butter",10],["Brot",4],["Schnittlauch",0.5]],steps:"Eier verquirlen, in Butter langsam stocken lassen, Schnittlauch darüber, mit Brot servieren."},
 {id:"r4",name:"Hirsebrei mit Birne",meals:"f",ingr:[["Hirse",100],["Haferdrink",400],["Birne",1],["Ahornsirup",1]],steps:"Hirse heiß abspülen, im Haferdrink 15 Min. quellen lassen, Birne in Würfeln unterheben."},
 {id:"r5",name:"Reiswaffeln mit Frischkäse & Gurke",meals:"f",ingr:[["Reiswaffeln",6],["Frischkäse",100],["Gurke",0.5],["Schnittlauch",0.5]],steps:"Reiswaffeln mit Frischkäse bestreichen, Gurkenscheiben und Schnittlauch darauf."},
 {id:"r6",name:"Bananen-Erdbeer-Bowl",meals:"f",ingr:[["Banane",2],["Erdbeeren",200],["Naturjoghurt",250],["Walnüsse",30]],steps:"Banane und Erdbeeren mit Joghurt pürieren, mit gehackten Walnüssen bestreuen."},
 {id:"r7",name:"Avocado-Brot mit Ei",meals:"f",ingr:[["Brot",4],["Avocado",1],["Ei",2],["Zitrone",0.5]],steps:"Avocado mit Zitrone zerdrücken, aufs Brot streichen, mit gekochtem Ei belegen."},
 {id:"r8",name:"Hähnchen-Reispfanne mit Zucchini",meals:"ma",ingr:[["Hähnchenbrust",300],["Reis",150],["Zucchini",1],["Karotte",2],["Zwiebel",1],["Rapsöl",15]],steps:"Reis kochen. Hähnchen in Streifen anbraten, Gemüse dazu, 8 Min. braten, mit Reis mischen."},
 {id:"r9",name:"Kürbissuppe mit Ingwer",meals:"ma",ingr:[["Kürbis",800],["Kartoffeln",200],["Zwiebel",1],["Ingwer",15],["Kokosmilch",200],["Gemüsebrühe",500]],steps:"Zwiebel andünsten, Kürbis, Kartoffeln und Ingwer zugeben, mit Brühe 20 Min. kochen, mit Kokosmilch pürieren."},
 {id:"r10",name:"Ofenkartoffeln mit Kräuterquark",meals:"ma",ingr:[["Kartoffeln",800],["Quark",250],["Petersilie",1],["Olivenöl",20],["Gurke",0.5]],steps:"Kartoffeln halbieren, mit Öl bei 200 °C 35 Min. backen. Quark mit Kräutern und Gurkenwürfeln verrühren."},
 {id:"r11",name:"Nudeln mit Zucchini-Frischkäse-Sauce",meals:"ma",ingr:[["Nudeln",250],["Zucchini",2],["Frischkäse",150],["Knoblauch",1],["Basilikum",0.5]],steps:"Nudeln kochen. Zucchini raspeln, mit Knoblauch andünsten, Frischkäse und etwas Nudelwasser einrühren."},
 {id:"r12",name:"Lachs mit Kartoffeln & Fenchel",meals:"ma",ingr:[["Lachs (TK)",300],["Kartoffeln",600],["Fenchel",1],["Butter",20],["Petersilie",0.5]],steps:"Lachs direkt aus dem Gefrierfach im Ofen garen. Kartoffeln kochen, Fenchel in Butter schmoren."},
 {id:"r13",name:"Süßkartoffel-Kichererbsen-Curry",meals:"ma",ingr:[["Süßkartoffel",500],["Kichererbsen",240],["Kokosmilch",400],["Zwiebel",1],["Ingwer",10],["Kurkuma",1],["Reis",150]],steps:"Zwiebel, Ingwer und Kurkuma anschwitzen, Süßkartoffel und Kokosmilch dazu, 20 Min. köcheln, Kichererbsen unterheben."},
 {id:"r14",name:"Putengeschnetzeltes mit Reis",meals:"ma",ingr:[["Putenbrust",300],["Sahne",200],["Zwiebel",1],["Paprika",1],["Reis",150]],steps:"Pute scharf anbraten, Zwiebel und Paprika dazu, mit Sahne ablöschen, 5 Min. köcheln."},
 {id:"r15",name:"Hirsepfanne mit Karotte & Mozzarella",meals:"ma",ingr:[["Hirse",150],["Karotte",2],["Zucchini",1],["Mozzarella",125],["Olivenöl",15],["Petersilie",0.5]],steps:"Hirse garen. Gemüse würfeln und anbraten, Hirse unterheben, Mozzarella darauf schmelzen lassen."},
 {id:"r16",name:"Spaghetti Bolognese",meals:"ma",ingr:[["Nudeln",250],["Rinderhack",300],["Tomaten",400],["Tomatenmark",2],["Zwiebel",1],["Parmesan",30]],steps:"Hack krümelig braten, Zwiebel und Tomatenmark dazu, Tomaten 25 Min. einkochen, mit Parmesan servieren."},
 {id:"r17",name:"Spinat-Feta-Kartoffeln",meals:"ma",ingr:[["Spinat",300],["Feta",150],["Kartoffeln",500],["Knoblauch",1]],steps:"Kartoffeln kochen und anbraten, Spinat mit Knoblauch zusammenfallen lassen, Feta darüberbröseln."},
 {id:"r18",name:"Rote-Linsen-Suppe mit Karotte",meals:"ma",ingr:[["Rote Linsen",200],["Karotte",2],["Kartoffeln",200],["Gemüsebrühe",800],["Zwiebel",1]],steps:"Zwiebel andünsten, Linsen und Gemüse zugeben, mit Brühe 20 Min. kochen, grob pürieren."},
 {id:"r19",name:"Hähnchen-Couscous-Salat",meals:"ma",ingr:[["Couscous",150],["Hähnchenbrust",250],["Gurke",1],["Paprika",1],["Olivenöl",20],["Petersilie",1]],steps:"Couscous mit heißem Wasser quellen lassen, Hähnchen braten, alles mit Gemüse, Öl und Kräutern mischen."},
 {id:"r20",name:"Thunfisch-Tomaten-Salat",meals:"ma",ingr:[["Thunfisch (Dose)",150],["Tomaten",300],["Blattsalat",1],["Zwiebel",1],["Balsamico",2]],steps:"Salat zupfen, Tomaten und Zwiebel schneiden, Thunfisch darüber, mit Balsamico anmachen."},
 {id:"r21",name:"Kabeljau mit Pastinaken-Stampf",meals:"ma",ingr:[["Kabeljau (TK)",300],["Pastinake",2],["Karotte",2],["Kartoffeln",300],["Butter",20],["Milch",100]],steps:"Gemüse weich kochen, mit Butter und Milch stampfen. Kabeljau gefroren in der Pfanne garen."},
 {id:"r22",name:"Brokkoli-Reis-Auflauf",meals:"ma",ingr:[["Brokkoli",400],["Reis",150],["Mozzarella",125],["Sahne",150],["Ei",1]],steps:"Reis vorkochen, Brokkoli blanchieren, mit Sahne-Ei-Guss in die Form, Mozzarella darauf, 25 Min. bei 190 °C."},
 {id:"r23",name:"Pilzrisotto mit Parmesan",meals:"ma",ingr:[["Reis",200],["Champignons",300],["Parmesan",40],["Gemüsebrühe",800],["Zwiebel",1],["Butter",20]],steps:"Reis glasig dünsten, nach und nach Brühe zugeben, Pilze separat braten, mit Parmesan und Butter vollenden."},
 {id:"r24",name:"Kartoffel-Lauch-Suppe",meals:"ma",ingr:[["Kartoffeln",600],["Lauch",1],["Karotte",1],["Gemüsebrühe",800],["Sahne",100]],steps:"Lauch andünsten, Kartoffeln und Karotte dazu, mit Brühe 20 Min. kochen, Sahne einrühren, teilweise pürieren."},
 {id:"r25",name:"Gefüllte Paprika mit Reis",meals:"ma",ingr:[["Paprika",3],["Rinderhack",250],["Reis",100],["Zwiebel",1],["Frischkäse",50]],steps:"Hack mit Zwiebel braten, mit vorgekochtem Reis und Frischkäse mischen, in Paprika füllen, 30 Min. bei 180 °C."},
 {id:"r26",name:"Ofengemüse mit Hähnchen",meals:"ma",ingr:[["Hähnchenbrust",300],["Kürbis",400],["Karotte",2],["Zwiebel",1],["Kartoffeln",400],["Olivenöl",30]],steps:"Gemüse und Hähnchen würfeln, mit Öl und Salz aufs Blech, 35 Min. bei 200 °C."},
 {id:"r27",name:"Lachs-Reis-Bowl mit Avocado",meals:"ma",ingr:[["Lachs (TK)",250],["Reis",150],["Gurke",1],["Avocado",1],["Sojasauce",2]],steps:"Reis kochen, Lachs braten, mit Gurke und Avocado anrichten, mit Sojasauce beträufeln."},
 {id:"r28",name:"Quinoa-Salat mit Mozzarella",meals:"ma",ingr:[["Quinoa",150],["Gurke",1],["Mozzarella",125],["Petersilie",1],["Olivenöl",20],["Kürbiskerne",20]],steps:"Quinoa garen und abkühlen, mit Gurke, Mozzarella, Kräutern, Öl und gerösteten Kürbiskernen mischen."}
];
