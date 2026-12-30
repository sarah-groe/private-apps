/* Sport – Trainingsplan zuhause (aus „Urlaubs-Training Zuhause“, ohne Cloud-Sync).
   Daten in sp = {start, plan[42], done, log, walks, time, rem}; Tag i = start + i Tage. */
const SP = (() => {
const EQ={mb:'Mini-Band',lb:'Langes Loop-Band',h:'1-kg-Hanteln',m:'Matte',s:'Laufschuhe & warme Kleidung'};
// [Name, Wdh., Einheit, Ausrüstung, Hinweis, Bewegung]
const W={
A:{n:'Beine & Po',min:35,eq:['mb','lb','h','m'],x:[
 ['Kniebeuge mit Mini-Band',15,'Wdh.','mb','Band über den Knien, Knie aktiv nach außen drücken, Gewicht auf den Fersen.','squat'],
 ['Seitliche Band-Walks',12,'je Seite','mb','Leicht in der Hocke bleiben, Füße nie ganz zusammen.','sidewalk'],
 ['Glute Bridge mit Mini-Band',15,'Wdh.','mb','Oben 2 s halten, Po fest anspannen, Rippen unten lassen.','bridge'],
 ['Ausfallschritt rückwärts',10,'je Seite','h','Hanteln seitlich halten, vorderes Knie über dem Fuß.','lunge'],
 ['Clamshells',15,'je Seite','mb','Seitlage, Fersen zusammen, Becken nicht nach hinten kippen.','clam'],
 ['Donkey Kicks mit Band',12,'je Seite','lb','Vierfüßler, langes Band um Fußsohle und Hände, Ferse zur Decke.','kick'],
 ['Einbeinige Standwaage',8,'je Seite','h','Rücken lang, Hüfte zurückschieben, langsam aufrichten.','hinge']]},
B:{n:'Oberkörper & Haltung',min:35,eq:['lb','mb','h','m'],x:[
 ['Rudern im Sitzen',15,'Wdh.','lb','Band um die Füße, Ellbogen eng zurückziehen, Schulterblätter zusammen.','row'],
 ['Band Pull-Aparts',15,'Wdh.','mb','Arme gestreckt auf Schulterhöhe, Band bis zur Brust auseinanderziehen.','pullapart'],
 ['Liegestütz auf den Knien',10,'Wdh.','m','Körper in einer Linie, Brust Richtung Boden, Ellbogen 45°.','pushup'],
 ['Schulterdrücken',15,'Wdh.','h','Langsam, 3 s ablassen; unten nicht ablegen.','press'],
 ['Seitheben',15,'Wdh.','h','Nur bis Schulterhöhe, kleine Finger leicht höher.','raise'],
 ['Bizeps-Curl mit Band',15,'Wdh.','lb','Auf das Band stellen, Ellbogen fest am Körper.','curl'],
 ['Trizeps-Kickbacks',15,'je Seite','h','Oberkörper vorgeneigt, Oberarm bleibt ruhig.','kickback'],
 ['Y-T-W in Bauchlage',8,'Runden','h','Stirn auf der Matte, Daumen nach oben, je Buchstabe 2 s halten.','ytw']]},
C:{n:'Core & Pilates',min:30,eq:['m','mb','h'],x:[
 ['Dead Bug',10,'je Seite','m','Unterer Rücken bleibt am Boden, langsam ausatmen.','deadbug'],
 ['Hundred',40,'Sek.','m','Beine in Tischposition, Arme pumpen, 5 Schläge ein, 5 aus.','hundred'],
 ['Roll-Up mit Band',8,'Wdh.','mb','Band um die Füße als Hilfe, Wirbel für Wirbel abrollen.','rollup'],
 ['Seitstütz',30,'Sek. je Seite','m','Hüfte hoch, Knie dürfen am Boden bleiben.','sideplank'],
 ['Bird Dog',10,'je Seite','m','Arm und Bein lang, Becken bleibt still.','birddog'],
 ['Single Leg Stretch',10,'je Seite','m','Kopf hoch, Bauchnabel nach innen, Beine wechseln.','deadbug'],
 ['Swimming',30,'Sek.','m','Bauchlage, Arme und Beine leicht abheben und flattern.','swim'],
 ['Russian Twist mit Hantel',20,'Wdh.','h','Brust offen, Drehung aus dem Oberkörper.','twist']]},
D:{n:'Ganzkörper-Zirkel',min:30,eq:['h','mb','lb','m'],x:[
 ['Squat to Press',40,'Sek.','h','Aus der Hocke in einer Bewegung nach oben drücken.','squatpress'],
 ['Mountain Climbers',40,'Sek.','m','Langsam oder schnell, Hüfte tief halten.','climber'],
 ['Monster Walk',40,'Sek.','mb','Band um die Fußgelenke, diagonal vor und zurück.','sidewalk'],
 ['Stehendes Rudern',40,'Sek.','lb','Auf dem Band stehen, vorgeneigt rudern.','bentrow'],
 ['Plank Shoulder Taps',40,'Sek.','m','Füße breit, Becken ruhig, auf Knien leichter.','taps'],
 ['Step Jacks mit Armen',40,'Sek.','h','Hanteln seitlich heben, abwechselnd zur Seite steppen.','jacks'],
 ['Glute-Bridge-Pulse',40,'Sek.','mb','Oben bleiben, kleine Pulse, Band über den Knien.','pulse']]},
M:{n:'Mobilität & Dehnen',min:20,eq:['m','lb'],x:[
 ['Katze-Kuh',60,'Sek.','m','Mit dem Atem bewegen, Wirbel für Wirbel.','catcow'],
 ['World’s Greatest Stretch',5,'je Seite','m','Tiefer Ausfallschritt, Arm zur Decke aufdrehen.','wgs'],
 ['Hüftbeuger-Dehnung',45,'Sek. je Seite','m','Halbknien, Po anspannen, Becken nach vorn.','hipstretch'],
 ['Band Pass-Through',10,'Wdh.','lb','Band breit greifen, gestreckt über den Kopf nach hinten.','pass'],
 ['Beinrückseite mit Band',45,'Sek. je Seite','lb','Rückenlage, Band um den Fuß, Bein gestreckt ziehen.','hamstring'],
 ['Brustwirbel-Rotation',8,'je Seite','m','Seitlage, oberen Arm wie ein Buch aufklappen.','rotation'],
 ['Kindhaltung',60,'Sek.','m','Arme lang, in den Rücken atmen.','child']]},
J:{n:'Joggen oder Spazieren',min:32,eq:['s'],x:[]},
K:{n:'Kurs / Tanzen',min:60,eq:[],x:[]},
F:{n:'Frei',min:0,eq:[],x:[]},
X:{n:'',min:0,eq:[],x:[]},
R:{n:'Aktive Pause',min:40,eq:[],x:[
 ['Spaziergang an der frischen Luft',30,'Min.','','Zügig gehen, gern mit Familie oder Freunden.','walk'],
 ['Kurzes Dehnen nach Lust',10,'Min.','m','Lieblingsübungen aus „Mobilität“.','catcow']]}
};
const WARM=[['Armkreisen',30,'Sek.','','Große Kreise, erst vorwärts, dann rückwärts.','raise'],['Step Jacks',60,'Sek.','','Locker zur Seite steppen, Arme mitnehmen.','jacks'],['Gehen am Platz & Hüftkreisen',30,'Sek.','','Locker werden, Atem ruhig.','walk'],['Kniebeugen ohne Gewicht',10,'Wdh.','','Langsam, volle Bewegung.','squat'],['Katze-Kuh',30,'Sek.','m','Wirbelsäule mobilisieren.','catcow'],['Band Pull-Aparts locker',10,'Wdh.','mb','Schultern aufwärmen.','pullapart']];
const SHORT={K:'Kurs',J:'Lauf',A:'Beine',B:'Oben',C:'Core',D:'Zirkel',M:'Mobil',R:'Pause',F:'frei',X:''};
const TRAIN=new Set(['A','B','C','D','J','K']);
const FLEX=new Set(['R','J','K']); // Tage, die über „Eintragen“ erledigt werden
/* Ursprünglicher Plan: Vorbereitung ab 30.11.2026, Urlaub 21.12.2026–10.01.2027 */
const DEF_START='2026-11-30';
const VAC_PLAN=['A','J','B','M','R','C','J','A','J','B','D','R','C','J','A','J','B','C','J','D','M'];
const PRE_PLAN=['X','X','X','X','A','F','C','F','B','F','A','F','C','F','F','A','F','B','F','D','F'];
const DEF_PLAN=PRE_PLAN.concat(VAC_PLAN);
const DEF_WEEK=[{s:2,r:0,t:'Einstieg: 2 Trainings, 2 Sätze, Technik lernen'},{s:2,r:0,t:'Vorbereitung · 3 Trainings, 2 Sätze'},{s:2,r:0,t:'Vorbereitung · 3 Trainings, 2 Sätze (bei Weihnachtsstress reichen 2)'},{s:2,r:0,t:'Urlaub Woche 1 · Einstieg: 2 Sätze · 2× Joggen oder Spazieren'},{s:3,r:0,t:'Urlaub Woche 2 · Aufbau: 3 Sätze · 2× Joggen oder Spazieren'},{s:3,r:1,t:'Urlaub Woche 3 · Steigerung: 3 Sätze, mehr Wdh. · 2× Joggen oder Spazieren'}];
/* Weiter nach dem Urlaubsplan: endlose 4-Wochen-Blöcke (Einstieg, Aufbau, Steigerung, Entlastung).
   Grundwoche Mo–So: Beine, frei, Core, Lauf, Oberkörper, Zirkel, Mobilität. Ein fester Kurs/Tanzen-Termin
   ersetzt seinen Wochentag; ein Krafttraining dort rutscht auf den nächsten freien Tag. Jeder Block legt etwas drauf. */
const BASE=['A','F','C','J','B','D','M'];
const POS=['Einstieg','Aufbau','Steigerung','Entlastung'];
function weekPattern(pos,s){const p=BASE.slice();if(pos===0)p[5]='F';if(pos===3)p[5]='R';
  const k=s&&s.kurs;if(k&&k.on){const di=(k.wd+6)%7,old=p[di];p[di]='K';if(old!=='F'&&old!=='K'){const f=[1,2,3,4,5,6].map(o=>(di+o)%7).find(x=>p[x]==='F');if(f!=null)p[f]=old}}
  return p}
function extend(s){const base=s.start===DEF_START?42:0;let g=0;
  if(s.plan.length<base)return;
  while(idxIn(s,new Date())+21>=s.plan.length&&g++<40){for(let pos=0;pos<4;pos++)s.plan.push(...weekPattern(pos,s))}}
function idxIn(s,d){return Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-parseIso(s.start))/864e5)}
/* Ziele der Block-Planung: Wochennamen, Sätze je Woche und Einheiten nach Anzahl der Trainingstage */
const ZIEL={
 steigern:{n:'Steigerung',d:'Mehr Sätze und Wiederholungen, aufbauend auf den letzten 4 Wochen.',pos:POS,s:[3,3,3,2],r:[0,1,1,0],m:[[],['D'],['A','B'],['A','C','B'],['A','J','B','D'],['A','C','J','B','D'],['A','C','J','B','D','M'],['A','C','J','B','D','M','R']]},
 alltag:{n:'Zurück in den Arbeitsalltag',d:'Sanfter Einstieg: kürzere Trainings mit meist 2 Sätzen und weniger Terminen pro Woche.',pos:['Ankommen','Rhythmus finden','Aufbau','Entlastung'],s:[2,2,3,2],r:[0,0,0,0],m:[[],['D'],['A','B'],['A','C','B'],['A','J','B','M'],['A','C','J','B','M'],['A','C','J','B','D','M'],['A','C','J','B','D','M','R']]}};
/* Eine Woche Mo–So. tage = Wochentage mit Zeit (0 = Mo); der feste Kurs bleibt an seinem Tag und zählt extra. */
function wochenMuster(z,tage,pos,k){
  const kd=k&&k.on?(k.wd+6)%7:-1,d=[...new Set(tage)].filter(x=>x!==kd).sort((a,b)=>a-b),n=d.length,u=ZIEL[z].m[n].slice(),p=Array(7).fill('F');
  const weich=u.includes('D')?u.indexOf('D'):u.indexOf('C');
  if(pos===0&&n>=(z==='alltag'?3:5))u[weich<0?n-1:weich]='F';
  if(pos===3&&n>=3&&weich>=0)u[weich]=u[weich]==='D'?'R':'M';
  d.forEach((x,j)=>p[x]=u[j]);if(kd>=0)p[kd]='K';return p}
const JOGMIN=[30,30,35];
const NOTE={'2026-12-24':'Heiligabend','2026-12-25':'1. Weihnachtstag','2026-12-26':'2. Weihnachtstag','2026-12-31':'Silvester','2027-01-01':'Neujahr'};
const FEEL=['Locker','Genau richtig','Fordernd','Sehr hart'];
const N=()=>sp.plan.length;
const DN=['So','Mo','Di','Mi','Do','Fr','Sa'],DLN=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const MN=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const p2=n=>String(n).padStart(2,'0');
const fmt=s=>Math.floor(s/60)+':'+p2(Math.floor(s%60));
const fmtKm=v=>String(Math.round(v*10)/10).replace('.',',');
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const $=id=>document.getElementById(id);

/* ---------- Zustand ---------- */
const KURS0={on:true,wd:1,name:'Tanzen / Sportkurs',min:60,t:'tanz',urlaub:false};
function blank(start){start=start||DEF_START;const s={v:4,start,plan:start===DEF_START?DEF_PLAN.slice():[],done:{},log:{},walks:{},extra:{},zwei:{},wochen:{},time:'09:00',rem:true,kurs:{...KURS0}};extend(s);return s}
const valid=s=>s&&Array.isArray(s.plan)&&s.plan.length>=7&&s.plan.length%7===0&&s.plan.every(k=>W[k]);
const isVac=()=>!!sp&&sp.start===DEF_START;
const START=()=>parseIso(sp.start);
const dOf=i=>{const s=START();return new Date(s.getFullYear(),s.getMonth(),s.getDate()+i)};
const todayD=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const tIdx=()=>Math.round((todayD()-START())/864e5);
const FIRST=()=>isVac()?4:0;
const VAC=()=>isVac()?21:0;
const BASEW=()=>isVac()?6:0;
/* Selbst geplante Wochen: sp.wochen[Wochennummer] = {z:Ziel, l:Stufe, s:Sätze, r:mehr Wdh.}. Ohne Eintrag gilt die Automatik. */
const geplant=w=>((sp&&sp.wochen)||{})[w];
/* Stufe = zusätzliche Wiederholungen. Automatik: jeder Block eine Stufe mehr als die letzte Woche davor, bis Stufe 3. */
function stufe(w){const e=geplant(w);if(e)return +e.l||0;const c=Math.floor((w-BASEW())/4);if(c<=0)return 0;const v=stufe(BASEW()+c*4-1);return v>=3?v:v+1}
function WEEKT(w){w=Math.max(0,w);if(w<BASEW())return DEF_WEEK[w];const c=Math.floor((w-BASEW())/4),pos=(w-BASEW())%4,g=geplant(w);
  if(g)return{s:+g.s||2,r:g.r?1:0,c,l:stufe(w),g,t:`Block ${c+1} · Woche ${pos+1}: ${(ZIEL[g.z]||ZIEL.steigern).pos[pos]} (${+g.s||2} Sätze${g.r?', mehr Wdh.':''})`};
  return{l:stufe(w),s:pos===3||(c===0&&pos===0)?2:3,r:pos===1||pos===2?1:0,c,t:(isVac()&&c===0?'Nach dem Urlaub · ':'Block '+(c+1)+' · ')+'Woche '+(pos+1)+': '+POS[pos]+(pos===3?' (2 Sätze, Erholung)':pos===0?'':' · mehr Wdh.')}}
const jogOf=i=>isVac()&&i<42?JOGMIN[Math.max(0,Math.min(2,Math.floor((i-21)/7)))]:30+5*Math.min(stufe(Math.floor(i/7)),3);
const jogX=i=>[
 ['Locker joggen am Stück',jogOf(i),'Min.','s','Im Gesprächstempo, ruhig atmen. Genauso gut: 45 Min. zügig spazieren. Danach einfach eintragen.','jog',1],
 ['Waden & Oberschenkel dehnen',2,'Min.','','Je Seite 30 s Wade an einer Wand, 30 s Oberschenkel vorne.','hipstretch',1]];
W.J.x=jogX(21);
const exList=(k,i)=>k==='J'?jogX(i):W[k].x;
/* Zweites Training am selben Tag: sp.zwei[i] = Einheit. Es läuft überall als Tag i + 0,5 (P, done, log, Übungen). */
const P=i=>Number.isInteger(i)?sp.plan[i]:(sp.zwei||{})[Math.floor(i)]||'F';
const reps=(e,i)=>{if(e[6])return e[1];const w=WEEKT(Math.floor(i/7)),c=w.l||0;let r=e[1];if(e[2]==='Min.')return r;if(w.r){r=e[2].startsWith('Sek')?r+10:r+(r>=12?3:2)}if(c)r+=e[2].startsWith('Sek')?5*c:c;return r};
const setsFor=(k,i)=>k==='D'?(geplant(Math.floor(i/7))?WEEKT(Math.floor(i/7)).s:i<28?2:3):k==='M'||k==='R'||k==='J'?1:WEEKT(Math.floor(i/7)).s;
const minsFor=(k,i)=>{if(k==='F'||k==='X')return 0;if(k==='J')return jogOf(i)+2;if(k==='K')return +(sp.kurs||{}).min||60;if(k==='R')return W.R.min;if(iso(dOf(i))==='2026-12-24')return 20;if(geplant(Math.floor(i/7))&&setsFor(k,i)===2&&(k==='A'||k==='B'||k==='C'))return W[k].min-5;return W[k].min+(i>=28&&(k==='A'||k==='B')?5:i<VAC()&&(k==='A'||k==='B'||k==='C')?-5:0)};
const planMin=i=>minsFor(P(i),i)+(lauf(i)?jogOf(i):0)+(zw(i)?minsFor(zw(i),i+.5):0);
const doneArr=i=>sp.done[i]||[];
const wk=i=>(sp.walks||{})[i];
const wMin=i=>(wk(i)||{}).min||0;
const ACT={walk:['Spaziergang','spazieren','spaziert'],jog:['Joggen','joggen','gejoggt'],tanz:['Tanzen','tanzen','getanzt'],kurs:['Sportkurs','Kurs','im Kurs']};
const aKind=w=>ACT[w&&ACT[w.t]?w.t:'walk'];
const nm=k=>k==='K'?((sp&&sp.kurs&&sp.kurs.name)||W.K.n):W[k].n;
const isTr=i=>P(i)!=='F'&&P(i)!=='X';
const isDone=i=>isTr(i)&&(P(i)==='K'?!!wk(i):doneArr(i).length>=W[P(i)].x.length||(P(i)==='R'||P(i)==='J')&&!!wk(i));
/* Laufen zusätzlich zur Einheit am selben Tag: sp.extra[i] = 1; erledigt, sobald über „Eintragen“ (walks) etwas steht */
const KOMBI=new Set(['A','B','C','D','M']);
const lauf=i=>KOMBI.has(P(i))&&!!(sp.extra||{})[i];
const teile=i=>{const o={tot:0,dd:0};if(isTr(i)&&P(i)!=='R'){o.tot++;if(isDone(i))o.dd++}if(lauf(i)){o.tot++;if(wk(i))o.dd++}if(zw(i)){o.tot++;if(isDone(i+.5))o.dd++}return o};
const zw=i=>Number.isInteger(i)&&(KOMBI.has(P(i))||P(i)==='K')&&(sp.zwei||{})[i]||'';
const teilTage=i=>zw(i)?[i,i+.5]:[i];
const tagDone=i=>teilTage(i).every(isDone);
const tagMin=i=>teilTage(i).reduce((a,x)=>a+minsDone(x),0);
const zweiWeg=i=>{if(sp.zwei)delete sp.zwei[i];delete sp.done[i+.5];delete sp.log[i+.5]};
/* Erstes Training streichen: das zweite rückt nach, sonst bleibt der Lauf, sonst ist der Tag frei */
function streichen(i){const z=zw(i),d=sp.done[i+.5],l=sp.log[i+.5],nurLauf=lauf(i)&&!z;delete sp.done[i];delete sp.log[i];
  sp.plan[i]=z||(nurLauf?'J':'F');if(z){if(d)sp.done[i]=d;if(l)sp.log[i]=l}else if(sp.extra)delete sp.extra[i];zweiWeg(i)}
const nextTr=i=>{for(let x=Math.max(i,FIRST());x<N();x++)if(isTr(x)&&!tagDone(x))return x;return -1};
const minsDone=i=>{if(!isTr(i)||FLEX.has(P(i))&&wk(i))return 0;const l=sp.log[i];if(l&&l.min!=null)return l.min;if(!W[P(i)].x.length)return 0;return isDone(i)?minsFor(P(i),i):Math.round(minsFor(P(i),i)*doneArr(i).length/W[P(i)].x.length)};
const put=()=>{save();render()};
const idxOf=d=>Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-START())/864e5);

/* ---------- Animierte Figuren ---------- */
const F={h:[50,14],n:[50,25],e:[42,38],w:[40,50],e2:[58,38],w2:[60,50],p:[50,52],k:[45,70],a:[44,88],k2:[55,70],a2:[56,88]};
const S={h:[50,14],n:[50,25],e:[53,38],w:[56,50],e2:[47,38],w2:[45,50],p:[50,52],k:[51,70],a:[50,88],k2:[49,70],a2:[49,88]};
const SUP={h:[12,80],n:[22,84],p:[50,86],e:[34,86],w:[46,87],k:[64,86],a:[84,87]};
const QUAD={h:[80,46],n:[72,52],e:[72,70],w:[72,88],p:[42,54],k:[42,88],a:[26,88]};
const PLANK={h:[82,52],n:[74,58],e:[74,72],w:[74,88],p:[46,66],k:[30,78],a:[14,88]};
const BENT={h:[78,36],n:[68,41],p:[42,52],k:[46,70],a:[44,88],k2:[40,70],a2:[38,88]};
const SIT={h:[30,46],n:[30,56],p:[30,84],k:[54,84],a:[78,86]};
const M={
 squat:{t:2.6,A:{...S,e:[56,36],w:[66,38]},B:{...S,h:[44,36],n:[46,46],e:[56,50],w:[68,48],p:[36,64],k:[57,68],a:[50,88],k2:[55,68],a2:[50,88]}},
 sidewalk:{t:1.4,bd:['k','k2'],A:{...F,h:[50,17],n:[50,28],p:[50,56],e:[40,42],w:[46,54],e2:[60,42],w2:[54,54],k:[42,72],a:[40,88],k2:[58,72],a2:[60,88]},B:{...F,h:[44,17],n:[44,28],p:[44,56],e:[34,42],w:[40,54],e2:[54,42],w2:[48,54],k:[34,72],a:[28,88],k2:[52,72],a2:[52,88]}},
 bridge:{t:2.6,bd:['k','k2'],A:{...SUP,k:[62,68],a:[70,88]},B:{...SUP,p:[46,64],k:[62,64],a:[70,88]}},
 pulse:{t:.8,bd:['k','k2'],A:{...SUP,p:[46,64],k:[62,64],a:[70,88]},B:{...SUP,p:[46,71],k:[62,66],a:[70,88]}},
 lunge:{t:2.8,db:1,A:{...S,e:[50,38],w:[50,51],e2:[50,38],w2:[50,51]},B:{...S,h:[47,32],n:[47,42],e:[47,54],w:[47,65],e2:[47,54],w2:[47,65],p:[46,66],k:[60,70],a:[60,88],k2:[36,84],a2:[22,88]}},
 clam:{t:2,bd:['k','k2'],A:{h:[14,72],n:[24,76],e:[22,86],w:[34,86],p:[48,80],k:[62,82],a:[50,88],k2:[62,79],a2:[50,86]},B:{h:[14,72],n:[24,76],e:[22,86],w:[34,86],p:[48,80],k:[62,82],a:[50,88],k2:[58,62],a2:[50,86]}},
 kick:{t:2,bd:['w','a2'],A:{...QUAD,k2:[42,86],a2:[26,86]},B:{...QUAD,k2:[30,44],a2:[30,26]}},
 hinge:{t:3.2,db:1,A:{...S,e:[50,38],w:[50,51],e2:[50,38],w2:[50,51]},B:{h:[82,46],n:[72,48],e:[72,60],w:[72,72],e2:[72,60],w2:[72,72],p:[46,54],k:[48,72],a:[48,88],k2:[30,56],a2:[14,56]}},
 row:{t:2.4,bd:['w','a'],A:{...SIT,e:[44,64],w:[58,70]},B:{...SIT,e:[20,64],w:[32,68]}},
 pullapart:{t:2.2,bd:['w','w2'],A:{...F,e:[45,33],w:[47,34],e2:[55,33],w2:[53,34]},B:{...F,e:[36,26],w:[22,26],e2:[64,26],w2:[78,26]}},
 pushup:{t:2.6,A:{h:[82,50],n:[74,56],e:[74,72],w:[74,88],p:[46,68],k:[30,88],a:[16,78]},B:{h:[82,72],n:[74,78],e:[62,80],w:[74,88],p:[46,82],k:[30,88],a:[16,78]}},
 press:{t:2.6,db:1,A:{...F,e:[38,36],w:[38,24],e2:[62,36],w2:[62,24]},B:{...F,e:[40,14],w:[42,2],e2:[60,14],w2:[58,2]}},
 pass:{t:3,bd:['w','w2'],A:{...F,e:[36,32],w:[24,40],e2:[64,32],w2:[76,40]},B:{...F,e:[38,12],w:[30,2],e2:[62,12],w2:[70,2]}},
 raise:{t:2.4,db:1,A:{...F,e:[44,38],w:[42,50],e2:[56,38],w2:[58,50]},B:{...F,e:[38,26],w:[24,26],e2:[62,26],w2:[76,26]}},
 curl:{t:2.2,bd:['w','a'],A:{...S,e:[52,39],w:[54,52]},B:{...S,e:[52,39],w:[60,28]}},
 kickback:{t:2.2,db:1,A:{...BENT,e:[56,48],w:[60,60],e2:[56,48],w2:[60,60]},B:{...BENT,e:[56,48],w:[40,50],e2:[56,48],w2:[40,50]}},
 bentrow:{t:2,bd:['w','a'],A:{...BENT,e:[66,54],w:[66,68],e2:[66,54],w2:[66,68]},B:{...BENT,e:[54,42],w:[62,54],e2:[54,42],w2:[62,54]}},
 ytw:{t:3,db:1,A:{h:[12,80],n:[22,84],p:[54,86],k:[70,86],a:[86,86],e:[14,86],w:[4,86]},B:{h:[12,78],n:[22,82],p:[54,86],k:[70,86],a:[86,86],e:[18,74],w:[8,68]}},
 deadbug:{t:2.6,A:{...SUP,e:[24,72],w:[26,60],k:[52,70],a:[66,70]},B:{...SUP,e:[24,72],w:[26,60],k:[52,70],a:[66,70],e2:[14,76],w2:[4,82],k2:[68,82],a2:[86,84]}},
 hundred:{t:.6,A:{h:[18,72],n:[26,78],p:[50,86],e:[38,80],w:[48,79],k:[60,68],a:[76,60]},B:{h:[18,72],n:[26,78],p:[50,86],e:[38,79],w:[48,73],k:[60,68],a:[76,60]}},
 rollup:{t:4,bd:['w','a'],A:{h:[12,84],n:[22,86],p:[50,86],e:[10,84],w:[0,84],k:[68,86],a:[86,86]},B:{h:[70,60],n:[62,66],p:[50,86],e:[72,74],w:[82,80],k:[68,86],a:[86,86]}},
 sideplank:{t:3,A:{a:[86,88],k:[70,85],p:[54,82],n:[28,72],h:[20,66],e:[28,88],w:[38,88],e2:[30,60],w2:[30,48]},B:{a:[86,88],k:[70,80],p:[54,70],n:[28,70],h:[20,64],e:[28,88],w:[38,88],e2:[30,56],w2:[30,42]}},
 birddog:{t:3,A:{h:[20,46],n:[28,52],e:[28,70],w:[28,88],p:[60,52],k:[60,88],a:[76,88]},B:{h:[20,46],n:[28,52],e:[28,70],w:[28,88],p:[60,52],k:[60,88],a:[76,88],e2:[16,50],w2:[4,48],k2:[76,51],a2:[92,50]}},
 swim:{t:.9,A:{h:[14,80],n:[24,84],p:[56,86],k:[72,86],a:[88,80],e:[12,82],w:[2,76],e2:[12,86],w2:[2,86],k2:[72,86],a2:[88,87]},B:{h:[14,80],n:[24,84],p:[56,86],k:[72,86],a:[88,87],e:[12,86],w:[2,86],e2:[12,82],w2:[2,76],k2:[72,86],a2:[88,80]}},
 twist:{t:1.8,db:1,A:{h:[28,50],n:[32,60],p:[42,84],k:[58,70],a:[72,74],e:[42,66],w:[54,62]},B:{h:[27,50],n:[31,60],p:[42,84],k:[58,70],a:[72,74],e:[28,70],w:[20,76]}},
 climber:{t:.7,A:{...PLANK,k2:[60,78],a2:[50,88]},B:{...PLANK}},
 taps:{t:1.4,A:{...PLANK,k:[30,80],a:[12,88]},B:{...PLANK,k:[30,80],a:[12,88],e2:[68,64],w2:[72,58]}},
 jacks:{t:1.2,db:1,A:{...F,e:[44,38],w:[42,50],e2:[56,38],w2:[58,50],k:[47,70],a:[46,88],k2:[53,70],a2:[54,88]},B:{...F,e:[38,20],w:[34,8],e2:[62,20],w2:[66,8],k:[40,70],a:[32,88],k2:[60,70],a2:[68,88]}},
 squatpress:{t:2.6,db:1,A:{...S,h:[44,36],n:[46,46],e:[54,56],w:[52,46],e2:[54,56],w2:[52,46],p:[36,64],k:[57,68],a:[50,88],k2:[55,68],a2:[50,88]},B:{...S,e:[52,14],w:[53,2],e2:[52,14],w2:[53,2]}},
 catcow:{t:4,A:{...QUAD,n:[72,50],h:[82,42],p:[42,52]},B:{...QUAD,n:[70,58],h:[76,66],p:[42,58]}},
 child:{t:5,A:{a:[78,88],k:[56,88],p:[72,76],n:[42,82],h:[32,84],e:[24,86],w:[10,86]},B:{a:[78,88],k:[56,88],p:[72,72],n:[44,79],h:[33,82],e:[24,86],w:[10,86]}},
 hipstretch:{t:4,A:{h:[48,28],n:[48,38],e:[50,50],w:[52,62],p:[48,64],k:[64,68],a:[66,88],k2:[36,88],a2:[20,88]},B:{h:[53,30],n:[53,40],e:[55,52],w:[57,64],p:[54,68],k:[66,70],a:[66,88],k2:[36,88],a2:[20,88]}},
 wgs:{t:3.4,A:{h:[68,48],n:[60,54],e:[66,70],w:[66,88],e2:[62,70],w2:[64,86],p:[40,66],k:[62,70],a:[64,88],k2:[28,84],a2:[14,88]},B:{h:[62,42],n:[58,52],e:[66,70],w:[66,88],e2:[56,38],w2:[54,22],p:[40,66],k:[62,70],a:[64,88],k2:[28,84],a2:[14,88]}},
 hamstring:{t:4,bd:['w','a'],A:{...SUP,k2:[68,86],a2:[86,87],k:[60,74],a:[64,58],e:[34,72],w:[48,64]},B:{...SUP,k2:[68,86],a2:[86,87],k:[56,68],a:[54,48],e:[34,70],w:[46,58]}},
 rotation:{t:3.6,A:{h:[14,74],n:[24,78],p:[50,80],k:[62,72],a:[56,88],e:[38,78],w:[52,76],e2:[38,73],w2:[52,71]},B:{h:[14,74],n:[24,78],p:[50,80],k:[62,72],a:[56,88],e:[38,78],w:[52,76],e2:[22,62],w2:[8,74]}},
 jog:{t:.75,A:{h:[56,24],n:[54,35],e:[46,44],w:[52,52],e2:[62,44],w2:[68,36],p:[50,60],k:[64,68],a:[58,84],k2:[42,76],a2:[32,88]},B:{h:[56,23],n:[54,34],e:[62,43],w:[68,35],e2:[46,43],w2:[52,51],p:[50,59],k:[42,75],a:[32,87],k2:[64,67],a2:[58,83]}},
 walk:{t:1.2,A:{...S,k:[56,70],a:[60,88],k2:[44,70],a2:[38,88],e:[54,38],w:[60,48],e2:[46,38],w2:[40,48]},B:{...S,k:[44,70],a:[38,88],k2:[56,70],a2:[60,88],e:[46,38],w:[40,48],e2:[54,38],w2:[60,48]}}
};
const gk=(o,k)=>o[k]||o[k.replace('2','')];
function pose(m,u){const o={};for(const k of ['h','n','e','w','e2','w2','p','k','a','k2','a2']){const a=gk(m.A,k),b=gk(m.B,k);o[k]=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}return o}
const figHTML=(mk,cls)=>`<svg class="fg ${cls||''}" data-m="${mk}" viewBox="-6 -6 112 102" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><line class="fl" x1="-40" y1="91.5" x2="150" y2="91.5"/><polyline class="back" data-s="a2"/><polyline class="back" data-s="l2"/><line class="bd" data-s="bd"/><polyline data-s="t"/><polyline data-s="l"/><polyline data-s="a1"/><circle class="hd" r="6.5" data-s="h"/><circle class="db" r="0" data-s="d1"/><circle class="db" r="0" data-s="d2"/></svg>`;
const pts=(o,...ks)=>ks.map(k=>o[k][0].toFixed(1)+','+o[k][1].toFixed(1)).join(' ');
function drawFig(svg,u){
  const m=M[svg.dataset.m]||M.walk,o=pose(m,u);
  if(!svg._c){const q=s=>svg.querySelector(`[data-s="${s}"]`);svg._c={a2:q('a2'),l2:q('l2'),bd:q('bd'),t:q('t'),l:q('l'),a1:q('a1'),h:q('h'),d1:q('d1'),d2:q('d2')}}
  const c=svg._c;
  c.a2.setAttribute('points',pts(o,'n','e2','w2'));c.l2.setAttribute('points',pts(o,'p','k2','a2'));
  c.t.setAttribute('points',pts(o,'n','p'));c.l.setAttribute('points',pts(o,'p','k','a'));c.a1.setAttribute('points',pts(o,'n','e','w'));
  c.h.setAttribute('cx',o.h[0]);c.h.setAttribute('cy',o.h[1]);
  if(m.bd){const x=o[m.bd[0]],y=o[m.bd[1]];c.bd.setAttribute('x1',x[0]);c.bd.setAttribute('y1',x[1]);c.bd.setAttribute('x2',y[0]);c.bd.setAttribute('y2',y[1]);c.bd.style.display=''}else c.bd.style.display='none';
  for(const[el,k]of[[c.d1,'w'],[c.d2,'w2']]){el.setAttribute('r',m.db?4:0);el.setAttribute('cx',o[k][0]);el.setAttribute('cy',o[k][1])}
}
const ease=(t,per)=>(1-Math.cos(2*Math.PI*t/per))/2;
let playerT=0,looping=false;
function loop(ts){
  const svgs=document.querySelectorAll('svg.fg');
  if(!svgs.length){looping=false;return}
  const t=ts/1000;
  for(const svg of svgs){if(svg.getClientRects().length===0)continue;const m=M[svg.dataset.m]||M.walk,pf=svg.classList.contains('pf');drawFig(svg,RM&&!pf?.6:ease(pf?playerT:t,m.t))}
  requestAnimationFrame(loop);
}
function animate(){if(!looping&&document.querySelector('svg.fg')){looping=true;requestAnimationFrame(loop)}}

/* ---------- Ansicht ---------- */
/* Angezeigter Abschnitt: der 6-Wochen-Urlaubsplan oder der 4-Wochen-Block des gewählten Tages */
function range(sel){const b=BASEW()*7;if(sel<b)return[0,b];const blk=Math.floor((sel-b)/28);return[b+blk*28,Math.min(N(),b+blk*28+28)]}
function stats(r){
  let dd=0,tot=0,mm=0;for(let i=Math.max(FIRST(),r[0]);i<r[1];i++){const t=teile(i);tot+=t.tot;dd+=t.dd;mm+=tagMin(i)+wMin(i)}
  const ti=tIdx();let big,lab;
  if(isVac()&&ti<21){big=21-ti;lab=big===1?'Tag bis Urlaub':'Tage bis Urlaub'}
  else if(ti<0){big=-ti;lab=big===1?'Tag bis Start':'Tage bis Start'}
  else if(isVac()&&ti<42){big='Tag '+(ti-20);lab='von 21 im Urlaub'}
  else{const w=WEEKT(Math.floor(ti/7));big='Block '+(w.c+1);lab='Woche '+((Math.floor(ti/7)-BASEW())%4+1)+' von 4'}
  return{dd,tot,mm,big,lab};
}
function gridHtml(sel,r){
  const ti=tIdx();let h=['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>`<div class="s-wd">${d}</div>`).join('');
  for(let i=r[0];i<r[1];i++){
    if(i%7===0)h+=`<div class="s-wk">${esc(WEEKT(i/7).t)}</div>`;
    const d=dOf(i);
    if(P(i)==='X'){h+=`<div class="s-day past" aria-hidden="true"><span class="d">${d.getDate()}.</span></div>`;continue}
    const k=P(i),z=zw(i),n=(W[k].x.length||(z?0:1))+(z?W[z].x.length:0),c=doneArr(i).length+(z?doneArr(i+.5).length:0),full=tagDone(i),miss=i<ti&&!full&&isTr(i)&&k!=='R',fr=k==='F';
    const mon=d.getDate()===1||i===r[0]?`<small>${MN[d.getMonth()].slice(0,3)}</small>`:isVac()&&i===21?'<small>Urlaub</small>':'';
    const flag=i===ti?'<span class="flag today">Heute</span>':full?'<span class="flag ok">✓</span>':miss?'<span class="flag mi">offen</span>':'';
    h+=`<button class="s-day${i===sel?' sel':''}${full?' done':''}${miss?' miss':''}${fr?' free':''}" data-sp="sel" data-i="${i}" aria-pressed="${i===sel}" aria-label="${DN[d.getDay()]} ${d.getDate()}.${d.getMonth()+1}.: ${nm(k)}${z?' und '+nm(z):''}${full?', erledigt':''}">${flag}<span class="d">${d.getDate()}.${mon}</span><span class="ic2">${SHORT[k]}</span><span class="t">${nm(k)}</span>${z?`<span class="wl">+${SHORT[z]}</span>`:''}${wk(i)?`<span class="wl">+${wMin(i)}′</span>`:lauf(i)?'<span class="wl">+Lauf</span>':''}${fr?'':`<span class="rib"><i style="width:${Math.min(100,c/n*100)}%"></i></span>`}</button>`;
  }
  return `<div class="s-grid" aria-label="Trainingskalender">${h}</div>`;
}
/* Wann wurde eine Übung zuletzt abgehakt (vor Tag i)? */
function lastEx(name,i){for(let y=Math.min(Math.ceil(i),N())-1;y>=0;y--)for(const x of teilTage(y)){const k=P(x);if(k==='X'||k==='F'||x>=i)continue;const j=exList(k,x).findIndex(e=>e[0]===name);if(j>=0&&doneArr(x).includes(j))return x}return -1}
function walkCard(i){const w=wk(i);if(!w)return '';return `<div class="s-walk"><div><b>${aKind(w)[0]}: ${w.min} Min.${w.km?' · '+fmtKm(w.km)+' km':''}</b>${w.note?`<br><span class="muted">${esc(w.note)}</span>`:''}</div><div class="row"><button class="btn sm" data-sp="walk">Bearbeiten</button><button class="btn sm" data-sp="wdel">Löschen</button></div></div>`}
function uebungen(i){const k=P(i),sets=setsFor(k,i),on=doneArr(i);
  return `<ul class="s-ex">${exList(k,i).map((e,j)=>{const r=reps(e,i),isOn=on.includes(j);
    return `<li class="${isOn?'on':''}">${figHTML(e[5],'mini')}<div class="num">${k==='D'||k==='M'||k==='R'||k==='J'?'':sets+' × '}${r}<small>${e[2]}</small></div><div><h3>${e[0]}</h3><p>${e[4]}</p>${(()=>{const x=lastEx(e[0],i);return x>=0?`<span class="small muted">zuletzt ${DN[dOf(x).getDay()]} ${dOf(x).getDate()}.${dOf(x).getMonth()+1}.</span> `:''})()}${e[3]?`<span class="s-eq">${EQ[e[3]]}</span>`:''}</div><button class="s-chk" data-sp="chk" data-i="${i}" data-j="${j}" aria-pressed="${isOn}" aria-label="${e[0]} ${isOn?'erledigt':'abhaken'}">✓</button></li>`}).join('')}</ul>`;}
/* Zweites Training: eigener Abschnitt, oder die Auswahl dafür */
function zweiHtml(i){
  const z=zw(i);if(!z)return `<p style="font-weight:600;margin:14px 0 6px">Noch ein Training am selben Tag:</p><div class="filters">${[...KOMBI].filter(x=>x!==P(i)).map(x=>`<button class="fchip" data-sp="zwei" data-k="${x}">${nm(x)}</button>`).join('')}</div>`;
  const y=i+.5,on=doneArr(y),done=isDone(y),lg=sp.log[y],n=setsFor(z,y);
  return `<div class="s-dayhead s-zwei"><h2>${nm(z)}</h2><span class="s-num">ca. ${minsFor(z,y)} Min.</span></div>
  <p class="muted">Zweites Training an diesem Tag · ${z==='D'?n+' Runden durch alle Übungen':z==='M'?'Ein ruhiger Durchgang':n+' Sätze pro Übung'}</p>
  ${done?`<div class="note ok small"><span><b>Erledigt:</b> ${minsDone(y)} Min.${lg&&lg.f!=null?' · '+FEEL[lg.f]:''}${lg&&lg.note?' · '+esc(lg.note):''}</span></div>`:''}
  ${uebungen(y)}
  <div class="row" style="margin-top:14px"><button class="btn primary" data-sp="play" data-i="${y}">▶ ${done?'Nochmal trainieren':'Training starten'}</button><button class="btn" data-sp="all" data-i="${y}">${on.length>=W[z].x.length?'Zurücksetzen':'Ohne Modus abhaken'}</button>${on.length?'':'<button class="btn ghost" data-sp="zweg">Zweites Training streichen</button>'}</div>`}
function dayHtml(i){
  const d=dOf(i),k=P(i),nt=NOTE[iso(d)];
  if(k==='F'){const nx=nextTr(i+1);
    return `<div class="spread"><h2>Freier Tag</h2></div><p class="muted">${DLN[d.getDay()]}, ${d.getDate()}. ${MN[d.getMonth()]}${nt?' · '+nt:''}<br>Erholung gehört dazu. Ein Spaziergang oder eine lockere Runde Joggen tut trotzdem gut.</p>${walkCard(i)}
    ${wk(i)?'':'<div class="row"><button class="btn primary" data-sp="walk">Joggen/Spazieren eintragen</button></div>'}
    <p style="font-weight:600;margin:14px 0 6px">Doch Lust auf Training? Hier einplanen:</p><div class="filters">${['K','A','B','C','D','J','M'].map(x=>`<button class="fchip" data-sp="add" data-k="${x}">${nm(x)}</button>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn" data-sp="move">Verschieben</button><button class="btn" data-sp="next">Nächster Tag →</button>${nx>=0?`<button class="btn ghost" data-sp="sel" data-i="${nx}">Zum nächsten Training</button>`:''}</div>`}
  if(k==='K'){const w_=wk(i);
    return `<div class="s-dayhead"><h2>${esc(nm(k))}</h2><span class="s-num">ca. ${minsFor(k,i)} Min.</span></div>
    <p class="muted">${DLN[d.getDay()]}, ${d.getDate()}. ${MN[d.getMonth()]}${nt?' · '+nt:''}<br>Fester Termin außer Haus. Danach eintragen, was du gemacht hast – dann zählt er im Verlauf mit.</p>
    ${i<tIdx()&&!w_?`<div class="note warn small"><span>Noch nicht eingetragen. Ausgefallen? Dann „Zum freien Tag machen“.</span></div>`:''}${walkCard(i)}
    <div class="row">${w_?'':'<button class="btn primary" data-sp="walk">Eintragen</button>'}<button class="btn" data-sp="move">Verschieben</button>${w_?'':'<button class="btn ghost" data-sp="free">Zum freien Tag machen</button>'}<button class="btn ghost" data-sp="next">Nächster Tag →</button></div>${zweiHtml(i)}`}
  const w=W[k],sets=setsFor(k,i),on=doneArr(i);
  const how=k==='J'?`Flexibler Bewegungstag draußen: ca. ${jogOf(i)} Min. locker am Stück joggen oder 45 Min. zügig spazieren. Eintragen, dann ist der Tag erledigt.`:k==='D'?`${sets} Runden durch alle Übungen, 40 s Arbeit / 20 s Pause, 60 s Pause nach jeder Runde`:k==='M'?'Ein ruhiger Durchgang, tief atmen':k==='R'?'Erholung ist Teil des Plans':`${sets} Sätze pro Übung, 40 s Pause dazwischen`;
  const done=isDone(i),lg=sp.log[i];
  let h=`<div class="s-dayhead"><h2>${w.n}</h2><span class="s-num">ca. ${minsFor(k,i)} Min.</span></div>
  <p class="muted">${DLN[d.getDay()]}, ${d.getDate()}. ${MN[d.getMonth()]} · ${isVac()&&i<42?(i<21?'Vorbereitung':'Urlaubstag '+(i-20)+' von 21'):esc(WEEKT(Math.floor(i/7)).t)}${nt?' · '+nt:''}<br>${how}</p>`;
  if(i<tIdx()&&!done&&k!=='R')h+=`<div class="note warn small"><span>Nicht geschafft? Kein Problem: Tausche diesen Tag über „Verschieben“ mit einem späteren Pausen- oder Mobilitätstag.</span></div>`;
  h+=walkCard(i);
  if(lauf(i)&&!wk(i))h+=`<div class="s-walk"><div><b>Außerdem: Joggen oder Spazieren</b><br><span class="muted">ca. ${jogOf(i)} Min., vor oder nach dem Training</span></div><div class="row"><button class="btn sm primary" data-sp="walk">Eintragen</button><button class="btn sm" data-sp="lweg">Streichen</button></div></div>`;
  if(done)h+=`<div class="note ok small"><span><b>Erledigt:</b> ${minsDone(i)} Min.${lg&&lg.f!=null?' · '+FEEL[lg.f]:''}${lg&&lg.note?' · '+esc(lg.note):''}</span></div>`;
  if(w.eq.length)h+=`<div class="row" style="gap:6px">${w.eq.map(e=>`<span class="chip">${EQ[e]}</span>`).join('')}</div>`;
  if(k!=='R'&&k!=='M'&&k!=='J')h+=`<div class="s-warm"><b>Aufwärmen, 5 Min. (im Trainingsmodus geführt)</b>${WARM.map(e=>`${e[0]} ${e[1]}${e[2]==='Sek.'?' s':'×'}`).join(' · ')}</div>`;
  h+=uebungen(i);
  h+=`<div class="row" style="margin-top:14px">${k==='J'&&!wk(i)?'<button class="btn primary" data-sp="walk">Joggen/Spazieren eintragen</button>':''}<button class="btn ${k==='J'?'':'primary'}" data-sp="play">▶ ${k==='J'?'Lauf-Timer':done?'Nochmal trainieren':'Training starten'}</button><button class="btn" data-sp="move">Verschieben</button>${k==='J'?'':`<button class="btn" data-sp="all">${on.length>=w.x.length?'Zurücksetzen':'Ohne Modus abhaken'}</button>`}${KOMBI.has(k)&&!wk(i)&&!lauf(i)?'<button class="btn" data-sp="ldazu">Laufen dazu planen</button>':''}${wk(i)||k==='J'||lauf(i)?'':`<button class="btn" data-sp="walk">${!on.length&&k!=='R'?'Stattdessen joggen/spazieren':'Joggen/Spazieren eintragen'}</button>`}${!on.length?`<button class="btn ghost" data-sp="free">${zw(i)?'Dieses Training streichen':lauf(i)?'Nur laufen':'Zum freien Tag machen'}</button>`:''}<button class="btn ghost" data-sp="next">Nächster Tag →</button></div>`;
  if(k==='J')h+=`<p style="font-weight:600;margin:14px 0 6px">Auch noch trainieren? Einheit am selben Tag:</p><div class="filters">${['A','B','C','D','M'].map(x=>`<button class="fchip" data-sp="dazu" data-k="${x}">${nm(x)}</button>`).join('')}</div>`;
  if(KOMBI.has(k))h+=zweiHtml(i);
  if(k==='J')h+=`<p class="small muted">Bei Glätte oder Sturm: Kraft- oder Mobilitätseinheit hierher verschieben.</p>`;
  if(k==='C'||k==='B'||k==='A')h+=`<p class="small muted">Nach dem Training: 3–5 Min. Dehnen (Kindhaltung, Beinrückseite mit Band, Hüftbeuger).</p>`;
  return h;
}
function histHtml(r){
  const ds=[...Array(r[1]-r[0]).keys()].map(x=>x+r[0]).filter(i=>i>=FIRST()),ti=tIdx();
  const tr=ds.reduce((a,i)=>a+teile(i).tot,0),trDone=ds.reduce((a,i)=>a+teile(i).dd,0);
  const mins=ds.reduce((a,i)=>a+tagMin(i),0),wDays=ds.filter(i=>wk(i)),wTot=wDays.reduce((a,i)=>a+wMin(i),0),kmTot=wDays.reduce((a,i)=>a+(wk(i).km||0),0);
  const fs=ds.flatMap(teilTage).map(i=>(sp.log[i]||{}).f).filter(f=>f!=null);
  const mx=Math.max(45,...ds.map(i=>tagMin(i)+wMin(i)),...ds.map(planMin));
  const L=[...ds.flatMap(teilTage).filter(i=>(sp.log[i]||isDone(i))&&!((P(i)==='R'||P(i)==='J')&&wk(i)&&!doneArr(i).length)).map(i=>({i,t:'t',at:(sp.log[i]||{}).at||0})),...wDays.map(i=>({i,t:'w',at:wk(i).at||0}))].sort((a,b)=>b.at-a.at);
  return `<div class="s-tiles">
   <div class="s-tile"><b>${trDone}/${tr}</b><span>Trainingseinheiten</span></div>
   <div class="s-tile"><b>${mins}</b><span>Minuten Training</span></div>
   <div class="s-tile"><b>${wTot} Min.</b><span>draußen &amp; Kurs${wDays.length?' · '+wDays.length+'×':': noch nichts'}${kmTot?' · '+fmtKm(kmTot)+' km':''}</span></div>
   <div class="s-tile"><b>${fs.length?FEEL[Math.round(fs.reduce((a,b)=>a+b,0)/fs.length)]:'–'}</b><span>Ø Gefühl</span></div></div>
   <div class="s-bars" style="grid-template-columns:repeat(${ds.length},minmax(0,1fr))" aria-label="Minuten pro Tag">${ds.map(i=>{const pl=planMin(i),dn=tagMin(i),wm=wMin(i),hp=pl/mx*100,hd=dn/mx*100,hw=wm/mx*100;
     return `<div title="${dOf(i).getDate()}.${dOf(i).getMonth()+1}.: ${dn} von ${pl} Min.${wm?', '+wm+' Min. draußen':''}"${i===ti?' class="now"':''}><i style="height:${hp}%"></i>${dn?`<i class="f" style="height:${hd}%"></i>`:''}${wm?`<i class="w" style="bottom:${hd}%;height:${hw}%"></i>`:''}</div>`}).join('')}</div>
   <div class="s-blab" style="grid-template-columns:repeat(${ds.length},minmax(0,1fr))">${ds.map(i=>`<span>${dOf(i).getDate()}.</span>`).join('')}</div>
   <div class="s-legend small muted"><span><i class="f"></i>trainiert</span><span><i class="w"></i>draußen / Kurs</span><span><i></i>geplant</span></div>
   <ul class="s-log">${L.length?L.slice(0,30).map(({i,t})=>{const l=sp.log[i]||{},d=dOf(i),w=wk(i);if(t==='w')return `<li><span class="when">${DN[d.getDay()]} ${d.getDate()}.${d.getMonth()+1}.</span><div><b>${aKind(w)[0]} · ${w.min} Min.${w.km?' · '+fmtKm(w.km)+' km':''}</b>${w.note?`<br><span class="muted">${esc(w.note)}</span>`:''}</div><button class="ibtn" data-sp="delw" data-i="${i}" aria-label="Eintrag löschen">${ic('x')}</button></li>`;
     return `<li><span class="when">${DN[d.getDay()]} ${d.getDate()}.${d.getMonth()+1}.</span><div><b>${nm(P(i))} · ${minsDone(i)} Min.</b>${l.f!=null?` <span class="chip ok">${FEEL[l.f]}</span>`:''}${l.note?`<br><span class="muted">${esc(l.note)}</span>`:''}</div><button class="ibtn" data-sp="dell" data-i="${i}" aria-label="Eintrag löschen">${ic('x')}</button></li>`}).join(''):'<li class="muted">Noch nichts eingetragen. Jedes Training und jeder Spaziergang erscheint hier mit Dauer und Notiz.</li>'}</ul>`;
}
function kursPanel(){const k=sp.kurs||KURS0;
  return `<section class="s-card stack" style="gap:8px"><h3>${ic('users')}Fester Termin: Kurs oder Tanzen</h3>
   <label class="opt"><input type="checkbox" id="spkOn" ${k.on?'checked':''}><span><b>Jede Woche einplanen</b><small>Steht automatisch im Plan, ein Krafttraining an dem Tag rutscht auf den nächsten freien Tag.</small></span></label>
   <div class="row"><label class="stack small" style="gap:4px;flex:1 1 9rem">Was?<input id="spkName" maxlength="40" value="${esc(k.name)}"></label>
   <label class="stack small" style="gap:4px">Tag<select id="spkWd">${[1,2,3,4,5,6,0].map(d=>`<option value="${d}"${k.wd===d?' selected':''}>${DLN[d]}</option>`).join('')}</select></label>
   <label class="stack small" style="gap:4px;width:6rem">Minuten<input id="spkMin" type="number" min="10" max="240" value="${k.min}"></label>
   <label class="stack small" style="gap:4px">Art<select id="spkT"><option value="tanz"${k.t==='tanz'?' selected':''}>Tanzen</option><option value="kurs"${k.t!=='tanz'?' selected':''}>Sportkurs</option></select></label></div>
   ${isVac()&&tIdx()<42?`<label class="opt"><input type="checkbox" id="spkUrl" ${k.urlaub?'checked':''}><span><b>Auch im restlichen Urlaubsplan</b><small>Sonst beginnt der Termin erst nach dem Urlaub (viele Kurse pausieren über die Feiertage).</small></span></label>`:''}
   <button class="btn" data-sp="kurs">${ic('check')}Übernehmen</button></section>`}
/* Kurs-Termin auf alle künftigen, noch offenen Tage anwenden */
function applyKurs(oldWd){const k=sp.kurs,from=tIdx()+1,b=k.urlaub?0:BASEW()*7;let moved=0;
  for(let i=Math.max(from,0);i<N();i++){if(P(i)==='K'&&!wk(i)&&dOf(i).getDay()===oldWd)streichen(i)}
  if(!k.on)return 0;
  for(let i=Math.max(from,b,FIRST());i<N();i++){if(dOf(i).getDay()!==k.wd||P(i)==='X'||wk(i)||doneArr(i).length)continue;
    const old=P(i);sp.plan[i]='K';if(sp.extra)delete sp.extra[i];if(old==='F'||old==='R'||old==='M')continue;
    const ws=i-((dOf(i).getDay()+6)%7);const t=[...Array(7).keys()].map(o=>ws+o).find(x=>x>i&&x<N()&&(P(x)==='F'||P(x)==='R')&&!wk(x)&&!doneArr(x).length);
    if(t!=null){sp.plan[t]=old;moved++}}
  return moved}
function curSel(){const ti=tIdx();if(ui.ssel!=null&&ui.ssel>=0&&ui.ssel<N()&&P(Math.floor(ui.ssel))!=='X')return Math.floor(ui.ssel);return ti>=FIRST()&&ti<N()?ti:FIRST()}
/* ---------- Block planen (Rückblick auf 4 Wochen, Ziel, Trainingstage) ---------- */
/* Letzte 28 Tage bis heute; heute zählt nur mit, wenn das Training schon erledigt ist */
function rueckblick(ti=tIdx()){
  const o={tot:0,dd:0,min:0,f:null,q:0,woche:0},fs=[],von=Math.max(FIRST(),ti-27),bis=Math.min(ti,N()-1);
  for(let i=von;i<=bis;i++){o.min+=tagMin(i)+wMin(i);teilTage(i).forEach(x=>{const l=sp.log[x];if(l&&l.f!=null)fs.push(l.f)});
    const t=teile(i);o.dd+=t.dd;o.tot+=i<ti?t.tot:t.dd}
  if(fs.length)o.f=fs.reduce((a,b)=>a+b,0)/fs.length;
  if(o.tot)o.q=o.dd/o.tot;o.woche=o.dd/Math.max(1,(bis-von+1)/7);return o}
/* Wie viele Stufen drauf? 0 = halten, 1 = normal, 2 = es war bisher zu leicht */
const schritt=r=>!r.dd||r.q<.6||(r.f!=null&&r.f>=2.5)?0:r.q>=.85&&r.f!=null&&r.f<=.5?2:1;
function empfehlung(r,start){
  if(isVac()&&start===42)return{z:'alltag',t:'Der Block beginnt direkt nach dem Urlaub.'};
  if(!r.dd)return{z:'alltag',t:'In den letzten 4 Wochen ist noch kein Training eingetragen.'};
  if(r.q<.5)return{z:'alltag',t:'Zuletzt ist über die Hälfte der Trainings ausgefallen. Weniger Termine sind leichter durchzuhalten.'};
  if(r.f!=null&&r.f>=2.5)return{z:'alltag',t:'Die Trainings haben sich zuletzt sehr hart angefühlt.'};
  return{z:'steigern',t:schritt(r)===2?'Fast alles geschafft und es war locker: Da geht mehr.':schritt(r)===1?'Du bist gut drangeblieben.':'Du hast gut die Hälfte geschafft. Der Block bleibt auf der bisherigen Stufe.'}}
/* Planbar: Rest des laufenden Blocks, alle kommenden Blöcke und der nächste neue */
function bloecke(ti=tIdx()){
  const b=BASEW()*7,L=[],nr=s=>(s-b)/28+1;let s=b;
  if(ti>=b){s=b+Math.floor((ti-b)/28)*28;const frei=ti%7===0&&!doneArr(ti).length&&!wk(ti),von=frei?ti:(Math.floor(ti/7)+1)*7;
    if(von===s)L.push({von,bis:s+28,nr:nr(s)});else if(von<s+28)L.push({von,bis:s+28,nr:nr(s),rest:1});s+=28}
  for(;s<=N()&&s<=ti+140;s+=28)L.push({von:s,bis:s+28,nr:nr(s)});
  return L}
function tageVorschlag(z,r){
  const k=sp.kurs||{},kd=k.on?(k.wd+6)%7:-1,x=Math.round(r.woche)-(k.on?1:0);
  const n=z==='alltag'?Math.max(2,Math.min(3,x)):Math.max(3,Math.min(5,x+(schritt(r)?1:0)));
  return[0,3,5,2,4,1,6].filter(d=>d!==kd).slice(0,n).sort((a,b)=>a-b)}
function blockEntwurf(bl,z,tage,r){
  const w0=bl.von/7,basis=w0>0?stufe(w0-1):0,st=z==='alltag'?0:schritt(r),l=z==='alltag'?Math.max(0,basis-1):Math.min(6,basis+st),out=[];
  for(let w=w0;w<bl.bis/7;w++){const pos=(w-BASEW())%4,Z=ZIEL[z];
    out.push({w,pos,tage:wochenMuster(z,tage,pos,sp.kurs),e:{z,l,s:z==='steigern'&&!st&&pos===0?2:Z.s[pos],r:st||z==='alltag'?Z.r[pos]:0}})}
  return out}
/* Übernehmen: Tage mit Einträgen bleiben unverändert */
function blockAnwenden(E){sp.wochen=sp.wochen||{};
  for(const x of E){sp.wochen[x.w]=x.e;x.tage.forEach((k,j)=>{const i=x.w*7+j;if(!(i<N()&&(teilTage(i).some(y=>doneArr(y).length||sp.log[y])||wk(i)))){zweiWeg(i);sp.plan[i]=k;if(sp.extra)delete sp.extra[i]}})}}
let bp=null;
function openBlock(){
  const L=bloecke(),r=rueckblick(),voll=L.filter(x=>!x.rest),bl=voll.find(x=>!geplant(x.von/7))||voll[voll.length-1]||L[0];if(!bl)return;
  bp={L,r,von:bl.von};bp.z=empfehlung(r,bl.von).z;bp.tage=tageVorschlag(bp.z,r);openDlg(blockHtml())}
function blockNeu(fokus){const y=$('spDlg').querySelector('.body').scrollTop;$('spDlg').innerHTML=blockHtml();$('spDlg').querySelector('.body').scrollTop=y;const f=$('spDlg').querySelector(fokus);if(f)f.focus({preventScroll:true})}
function blockHtml(){
  const{L,r,von,z,tage}=bp,bl=L.find(x=>x.von===von),em=empfehlung(r,von),k=sp.kurs||{},kd=k.on?(k.wd+6)%7:-1,ok=tage.some(x=>x!==kd),E=ok?blockEntwurf(bl,z,tage,r):[];
  const dm=i=>dOf(i).getDate()+'.'+(dOf(i).getMonth()+1)+'.',WT=['Mo','Di','Mi','Do','Fr','Sa','So'];
  return `<header><div><div class="eyebrow">Trainingsplan</div><h3>Block planen</h3></div><button class="btn ghost" data-spclose aria-label="Schließen">${ic('x')}</button></header>
  <div class="body"><div class="stack" style="padding:8px;gap:16px">
  <div class="stack" style="gap:6px"><b class="small">Deine letzten 4 Wochen</b><div class="s-tiles s-rueck"><div class="s-tile"><b>${r.dd}/${r.tot}</b><span>Einheiten geschafft</span></div><div class="s-tile"><b>${r.min}</b><span>Minuten bewegt</span></div><div class="s-tile"><b>${r.f!=null?FEEL[Math.round(r.f)]:'–'}</b><span>Ø Gefühl</span></div></div></div>
  <label class="stack small" style="gap:4px"><b>Welcher Zeitraum?</b><select id="spbVon">${L.map(x=>`<option value="${x.von}"${x.von===von?' selected':''}>${x.rest?'Rest von ':''}Block ${x.nr}: ${dm(x.von)} bis ${dm(x.bis-1)}${geplant(x.von/7)?' (schon geplant)':''}</option>`).join('')}</select></label>
  <div class="stack" style="gap:8px" role="radiogroup" aria-label="Ziel"><b class="small">Was ist dein Ziel?</b>${Object.entries(ZIEL).map(([v,a])=>`<label class="opt"><input type="radio" name="spbz" value="${v}" ${z===v?'checked':''}><span><b>${a.n}${em.z===v?' <span class="chip ok" style="display:inline-block">Vorschlag</span>':''}</b><small>${a.d}${em.z===v?' '+em.t:''}</small></span></label>`).join('')}</div>
  <div class="stack" style="gap:6px"><b class="small">An welchen Tagen hast du Zeit?</b><div class="filters">${WT.map((t,j)=>`<button class="fchip" data-sp="btag" data-j="${j}" aria-pressed="${j===kd||tage.includes(j)}" aria-label="${DLN[(j+1)%7]}"${j===kd?' disabled':''}>${t}</button>`).join('')}</div>${kd>=0?`<span class="small muted">${DLN[k.wd]} ist fest für „${esc(nm('K'))}“.</span>`:''}</div>
  ${ok?`<div class="stack" style="gap:6px"><b class="small">So sieht es aus</b><div class="s-vor"><span></span>${WT.map(t=>`<span class="h">${t}</span>`).join('')}${E.map(x=>`<span class="w">${dm(x.w*7)}</span>${x.tage.map(t=>`<span class="${t==='F'?'':'t'}">${t==='F'?'–':SHORT[t]}</span>`).join('')}<span class="i">${ZIEL[z].pos[x.pos]}: ${x.e.s} Sätze${x.e.r?', mehr Wdh.':''}</span>`).join('')}</div>
  <span class="small muted">${E[0].e.l?`Stufe ${E[0].e.l}: ${E[0].e.l} Wdh. bzw. ${E[0].e.l*5} s mehr als am Anfang. `:''}Einzelne Tage kannst du danach weiter verschieben.</span></div>`:'<p class="small" style="color:var(--bad);margin:0">Bitte mindestens einen Tag auswählen.</p>'}
  </div></div>
  <footer><button class="btn" data-spclose>Abbrechen</button><button class="btn primary" data-sp="bok"${ok?'':' disabled'}>Plan übernehmen</button></footer>`}
/* Startkarte rechts: große Figur, Status, großer Start-Knopf (wie im Urlaubstraining) */
function startCard(i){
  if(zw(i)&&!isDone(i+.5)&&(isDone(i)||P(i)==='K'&&wk(i)))i+=.5;
  const k=P(i);
  if(k==='F'||k==='K'){const nx=nextTr(i+1);
    return `${figHTML(k==='K'?'jacks':'walk','big')}<h3>${k==='K'?esc(nm(k)):nx>=0?'Nächstes Training':'Alles geschafft'}</h3><p>${k==='K'?'Fester Termin. Nach dem Kurs eintragen, dann zählt er im Verlauf mit.':nx>=0?`${DLN[dOf(nx).getDay()]}, ${dOf(nx).getDate()}.${dOf(nx).getMonth()+1}.: ${esc(nm(P(nx)))}, ca. ${minsFor(P(nx),nx)} Min.`:'Keine offenen Trainings mehr.'}</p>${k==='K'?(wk(i)?'':'<button class="btn go" data-sp="walk">Eintragen</button>'):nx>=0?`<button class="btn go" data-sp="sel" data-i="${nx}">Zum nächsten Training</button>`:''}`}
  const done=isDone(i),lg=sp.log[i];
  return `${figHTML(exList(k,i)[0][5],'big')}<h3>${done?'Erledigt':'Bereit?'}</h3><p>${done?`${minsDone(i)} Min.${lg&&lg.f!=null?' · '+FEEL[lg.f]:''}. Du kannst die Einheit jederzeit wiederholen.`:(k==='J'?'Einfach loslaufen oder spazieren und danach eintragen. Der Lauf-Timer piept, wenn die Zeit um ist.':'Der Trainingsmodus führt dich Schritt für Schritt: Aufwärmen, jede Übung als Animation, Wiederholungszähler im richtigen Tempo und automatische Pausen.')}</p>${k==='J'&&!done?'<button class="btn go" data-sp="walk">Joggen/Spazieren eintragen</button>':`<button class="btn go" data-sp="play" data-i="${i}">▶ ${done?'Nochmal trainieren':'Training starten'}</button>`}`;
}
function view(){
  const sel=curSel(),r=range(sel),s=stats(r),b=BASEW()*7;
  return `<div class="sport">
   <section class="s-top"><div class="s-head"><div><h2>${isVac()&&tIdx()<42?'Urlaubs-Training zuhause':'Training zuhause'}</h2><p class="s-sub">${isVac()&&tIdx()<42?'2–3 Trainings pro Woche, ab 21.12. der 3-Wochen-Urlaubsplan bis 10.01. Danach geht es in 4-Wochen-Blöcken weiter.':'4-Wochen-Blöcke: Einstieg, Aufbau, Steigerung, Entlastung. Jeder Block legt etwas drauf.'} Nur Matte, 2 × 1-kg-Hanteln, Mini-Bänder und lange Loop-Bänder.</p></div>
    <div class="s-stats"><div><b>${s.dd}/${s.tot}</b><span>Einheiten erledigt</span></div><div><b>${s.mm}</b><span>Minuten trainiert</span></div><div><b>${s.big}</b><span>${s.lab}</span></div></div></div>
    <div class="s-calbar"><span>Tag antippen zum Ansehen. Tage tauschen über „Verschieben“.</span><span class="row" style="gap:4px"><button class="btn sm" data-sp="sel" data-i="${Math.max(FIRST(),r[0]<=b?0:r[0]-28)}"${r[0]===0?' disabled':''}>← Früher</button><b class="small">${r[0]<b?'Urlaubsplan':'Block '+(WEEKT(r[0]/7).c+1)}</b><button class="btn sm" data-sp="sel" data-i="${r[1]}"${r[1]>=N()?' disabled':''}>Später →</button>${tIdx()<r[0]||tIdx()>=r[1]?`<button class="btn sm" data-sp="sel" data-i="${tIdx()}">Heute</button>`:''}</span></div>
    ${gridHtml(sel,r)}
    <div class="row s-plan"><button class="btn primary" data-sp="bplan">${ic('calendar')}Block planen</button><span class="small">Weiter vorausplanen, passend zu deinen letzten 4 Wochen.</span></div></section>
   <div class="s-main"><section id="spDay" class="stack" style="gap:10px">${dayHtml(sel)}</section>
    <aside class="stack"><div class="s-card s-start">${startCard(sel)}</div>
     <div class="s-card"><h3>Tipps für 1-kg-Hanteln</h3><ul class="small" style="margin:0;padding-left:18px"><li>Langsam arbeiten: 3 s runter, 1 s hoch. Leichtes Gewicht wird so schnell schwer.</li><li>Zu leicht? Band kürzer greifen oder ein festeres Band nehmen.</li><li>Am Ende jeder Übung 10 kleine Pulse in der schwersten Position.</li></ul></div>
     ${kursPanel()}
     <div class="s-card stack" style="gap:8px"><h3>${ic('calendar')}In meinen Kalender</h3><p class="small muted" style="margin:0">Alle kommenden Trainings als Termine (.ics) für Google, Apple oder Outlook.</p><div class="row"><label class="row small" for="spTime">Uhrzeit<input type="time" id="spTime" value="${esc(sp.time||'09:00')}"></label><label class="row small"><input type="checkbox" id="spRem" ${sp.rem?'checked':''}>Erinnerung 15 Min. vorher</label></div><button class="btn" data-sp="ics">${ic('download')}Kalenderdatei speichern</button></div></aside></div>
   <section class="s-hist"><h2>Dein Verlauf</h2>${histHtml(r)}<div class="row" style="margin-top:14px"><button class="btn" data-sp="reset">Plan &amp; Verlauf zurücksetzen</button></div>
    <p class="small muted">Fortschritt wird in diesem Browser gespeichert. Bei Schmerzen oder Schwindel abbrechen; bei Vorerkrankungen vorher ärztlich abklären.</p></section></div>`;
}

/* ---------- Dialoge ---------- */
const ov=document.createElement('div');ov.className='modal s-ov';ov.hidden=true;ov.innerHTML='<div class="sheet" role="dialog" aria-modal="true" id="spDlg"></div>';document.body.appendChild(ov);
let lastFocus=null,dlgI=0;
function openDlg(h){lastFocus=document.activeElement;$('spDlg').innerHTML=h;ov.hidden=false;const f=$('spDlg').querySelector('input,button');if(f)f.focus()}
function closeDlg(){ov.hidden=true;if(lastFocus&&lastFocus.focus)lastFocus.focus()}
ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-spclose]'))closeDlg()});
const lbl=x=>{const d=dOf(x);return `${DN[d.getDay()]} ${d.getDate()}.${d.getMonth()+1}.`};
function walkTargets(i){const o=[];for(let x=Math.max(i+1,tIdx(),FIRST());x<N();x++){const k=P(x);if((k==='F'||k==='R'||k==='M')&&!doneArr(x).length&&!sp.log[x])o.push(x)}return o}
function openWalk(i){
  dlgI=i;const w=wk(i)||{},k=P(i),ask=!wk(i)&&!lauf(i)&&isTr(i)&&!FLEX.has(k)&&!doneArr(i).length,tg=ask?walkTargets(i):[],t0=w.t||(k==='J'||lauf(i)?'jog':k==='K'?((sp.kurs||{}).t==='kurs'?'kurs':'tanz'):'walk');
  openDlg(`<header><div><div class="eyebrow">${DLN[dOf(i).getDay()]}, ${dOf(i).getDate()}. ${MN[dOf(i).getMonth()]}</div><h3>${P(i)==='K'?esc(nm('K'))+' eintragen':'Bewegung eintragen'}</h3></div><button class="btn ghost" data-spclose aria-label="Schließen">${ic('x')}</button></header>
  <div class="body"><div class="stack" style="padding:8px">
  <div class="stack" style="gap:6px" role="radiogroup" aria-label="Art"><b class="small">Was hast du gemacht?</b>${Object.entries(ACT).map(([v,a])=>`<label class="opt"><input type="radio" name="spwt" value="${v}" ${t0===v?'checked':''}><span>${a[0]}</span></label>`).join('')}</div>
  <div class="row"><label class="stack small" style="gap:4px;flex:1" for="spwMin"><b>Dauer (Minuten)</b><input id="spwMin" type="number" inputmode="numeric" min="5" max="480" value="${w.min||(k==='K'?minsFor(k,i):t0==='jog'?30:45)}"></label><label class="stack small" style="gap:4px;flex:1" for="spwKm"><b>Strecke in km (optional)</b><input id="spwKm" type="text" inputmode="decimal" autocomplete="off" value="${w.km?fmtKm(w.km):''}"></label></div>
  <label class="stack small" style="gap:4px" for="spwNote"><b>Notiz (optional)</b><input id="spwNote" maxlength="200" value="${esc(w.note||'')}" placeholder="z. B. mit der Familie am See"></label>
  ${ask?`<div class="stack" style="gap:6px"><b class="small">Und das Training „${nm(k)}“?</b>
   ${tg.length?`<label class="opt"><input type="radio" name="spwq" value="move" checked><span>Umplanen auf</span></label><select id="spwTo" aria-label="Neuer Tag">${tg.map(x=>`<option value="${x}">${lbl(x)} ${P(x)==='F'?'(freier Tag)':'(ersetzt '+nm(P(x))+')'}</option>`).join('')}</select>`:''}
   <label class="opt"><input type="radio" name="spwq" value="drop" ${tg.length?'':'checked'}><span>Heute ausfallen lassen</span></label>
   <label class="opt"><input type="radio" name="spwq" value="keep"><span>Trotzdem heute trainieren (Bewegung extra)</span></label></div>`:''}
  <p class="small" id="spwErr" style="color:var(--bad);margin:0"></p></div></div>
  <footer><button class="btn" data-spclose>Abbrechen</button><button class="btn primary" data-sp="wsave">Speichern</button></footer>`);
  $('spwMin').focus();
}
function saveWalk(){
  const i=dlgI,m=Math.round(+$('spwMin').value),km=parseFloat(String($('spwKm').value).replace(',','.'));
  if(!(m>=5&&m<=480)){$('spwErr').textContent='Bitte eine Dauer zwischen 5 und 480 Minuten eingeben.';return}
  const k=P(i),q=(document.querySelector('input[name=spwq]:checked')||{}).value;
  sp.walks=sp.walks||{};const tv=(document.querySelector('input[name=spwt]:checked')||{}).value;const w={min:m,at:Date.now(),t:ACT[tv]?tv:'walk'};
  if(km>0&&km<=60)w.km=Math.round(km*10)/10;const nt=$('spwNote').value.trim().slice(0,200);if(nt)w.note=nt;sp.walks[i]=w;
  if(q==='move'){const t=+$('spwTo').value;sp.plan[t]=k;streichen(i)}
  else if(q==='drop')streichen(i)
  closeDlg();put();toast(aKind(w)[0]+' eingetragen');
}
function swap(a,b){if(a===b||P(a)==='X'||P(b)==='X')return;[sp.plan[a],sp.plan[b]]=[sp.plan[b],sp.plan[a]];
  sp.extra=sp.extra||{};sp.zwei=sp.zwei||{};for(const o of[sp.done,sp.log,sp.extra,sp.zwei]){for(const h of o===sp.done||o===sp.log?[0,.5]:[0]){const x=o[a+h],y=o[b+h];delete o[a+h];delete o[b+h];if(y!==undefined)o[a+h]=y;if(x!==undefined)o[b+h]=x}}ui.ssel=b;put()}
function openMove(i){const d=dOf(i);dlgI=i;
  openDlg(`<header><div><div class="eyebrow">Verschieben</div><h3>„${P(i)==='F'?'Freier Tag':nm(P(i))}“ vom ${DN[d.getDay()]} ${d.getDate()}.${d.getMonth()+1}. tauschen mit:</h3></div><button class="btn ghost" data-spclose aria-label="Schließen">${ic('x')}</button></header>
  <div class="body"><div class="s-pick">${[...Array(N()).keys()].filter(x=>x!==i&&x>=FIRST()&&P(x)!=='X'&&!(P(x)==='F'&&P(i)==='F')).map(x=>`<button data-sp="to" data-i="${x}" class="${P(x)==='F'?'fr':''}"><b>${lbl(x)}</b>${P(x)==='F'?'frei':nm(P(x))}${isDone(x)?' ✓':''}</button>`).join('')}</div></div>
  <footer><button class="btn" data-spclose>Abbrechen</button></footer>`)}
function ics(){
  const [hh_,mi]=(sp.time||'09:00').split(':').map(Number),n=new Date();
  const stamp=`${n.getUTCFullYear()}${p2(n.getUTCMonth()+1)}${p2(n.getUTCDate())}T${p2(n.getUTCHours())}${p2(n.getUTCMinutes())}00Z`;
  const f=x=>`${x.getFullYear()}${p2(x.getMonth()+1)}${p2(x.getDate())}T${p2(x.getHours())}${p2(x.getMinutes())}00`;
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Wochenplaner Sport//DE','CALSCALE:GREGORIAN'];
  for(let i=Math.max(FIRST(),tIdx());i<N();i++){if(!isTr(i))continue;const k=P(i),d=dOf(i),m=planMin(i),s=new Date(d.getFullYear(),d.getMonth(),d.getDate(),hh_,mi),e=new Date(s.getTime()+m*6e4);
    const desc=teilTage(i).flatMap(y=>exList(P(y),y).map(x=>`- ${x[0]}: ${'DMRJ'.includes(P(y))?'':setsFor(P(y),y)+' x '}${reps(x,y)} ${x[2]}`)).join('\n').replace(/[,;]/g,c=>'\\'+c).replace(/\n/g,'\\n');
    L.push('BEGIN:VEVENT',`UID:wochenplaner-sport-${iso(d)}`,`DTSTAMP:${stamp}`,`DTSTART:${f(s)}`,`DTEND:${f(e)}`,`SUMMARY:${k==='R'?'Aktive Pause: Spaziergang':k==='J'?'Joggen oder Spazieren ('+m+' Min.)':'Training: '+nm(k)+(zw(i)?' + '+nm(zw(i)):'')+(lauf(i)?' + Laufen':'')+' ('+m+' Min.)'}`,`DESCRIPTION:${desc}`);
    if(sp.rem)L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Training','TRIGGER:-PT15M','END:VALARM');
    L.push('END:VEVENT')}
  L.push('END:VCALENDAR');return L.join('\r\n');
}

/* ---------- Geführtes Training ---------- */
const pl=document.createElement('div');pl.className='s-pl';pl.hidden=true;pl.setAttribute('role','dialog');pl.setAttribute('aria-modal','true');pl.setAttribute('aria-label','Training');
pl.innerHTML='<div class="pbar2"><i id="spBar"></i></div><div class="ptop"><span id="spStep"></span><span id="spTime">0:00</span><button class="ibtn" id="spClose" aria-label="Training beenden">'+ic('x')+'</button></div><div class="conf" id="spConf" hidden><b>Training beenden?</b><p class="small muted">Komplett fertige Übungen werden abgehakt.</p><div class="row"><button class="btn" id="spcNo">Weitermachen</button><button class="btn primary" id="spcYes">Beenden</button></div></div><div class="pbody" id="spBody"></div><div class="pctl" id="spCtl"></div>';
document.body.appendChild(pl);
let ac=null,R=null,iv=null,wl=null;
const beep=(fq=880,d=.15)=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),gn=ac.createGain();o.frequency.value=fq;gn.gain.setValueAtTime(.2,ac.currentTime);gn.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(gn).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}};
function buildSteps(i){
  const k=P(i),w=W[k],sets=setsFor(k,i),St=[];
  const step=(e,j,label,last)=>{const timed=/Sek|Min/.test(e[2]),side=/je Seite/.test(e[2]),r=j<0?e[1]:reps(e,i),sec=e[2]==='Min.'?r*60:r;
    if(timed&&side){for(const sd of['links','rechts'])St.push({ty:'ex',e,j,label:label+' · '+sd,sec,timed:1,last:last&&sd==='rechts'})}
    else St.push({ty:'ex',e,j,label,timed,sec,reps:timed?0:r*(side?2:1),side,last})};
  const rest=s=>{if(s>0)St.push({ty:'rest',sec:s})};
  if(k==='J'){const X=jogX(i);step(X[0],0,'Lauf-Timer',true);step(X[1],1,'Dehnen',true);return St}
  if(k!=='R'&&k!=='M'&&!(i%1&&isDone(i-.5)))WARM.forEach((e,j)=>{step(e,-1,`Aufwärmen ${j+1} von ${WARM.length}`,false);rest(j===WARM.length-1?20:8)});
  if(k==='D'){for(let r=0;r<sets;r++)w.x.forEach((e,j)=>{step([e[0],40,'Sek.',e[3],e[4],e[5]],j,`Runde ${r+1} von ${sets}`,r===sets-1);rest(j===w.x.length-1?60:20)})}
  else if(k==='M'||k==='R')w.x.forEach((e,j)=>{step(e,j,`Übung ${j+1} von ${w.x.length}`,true);rest(10)});
  else w.x.forEach((e,j)=>{for(let s=0;s<sets;s++){step(e,j,`Satz ${s+1} von ${sets}`,s===sets-1);rest(s<sets-1?40:25)}});
  while(St.length&&St[St.length-1].ty==='rest')St.pop();
  St.forEach((s,x)=>{if(s.ty==='rest')s.nx=St.slice(x+1).find(y=>y.ty==='ex')});
  return St;
}
function startPlayer(i){
  R={i,steps:buildSteps(i),idx:0,left:0,act:0,run:true,total:0,done:new Set(),f:null,cnt:0};
  pl.hidden=false;document.body.style.overflow='hidden';enter(0);
  clearInterval(iv);R.last=performance.now();iv=setInterval(tick,250);beep(880,.25);
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(x=>{wl=x}).catch(()=>{})}catch(_){}
}
function enter(x){if(x>=R.steps.length){finish();return}R.idx=x;const s=R.steps[x];R.left=s.ty==='rest'||s.timed?s.sec:0;R.act=0;R.cnt=0;playerT=0;R.run=true;renderP(true)}
/* Zeit nach der echten Uhr, nicht nach Takten: Browser drosseln Timer im Hintergrund
   (z. B. Safari-Web-App im Dock), dann würde der Countdown stehen bleiben. */
function tick(){
  const now=performance.now(),dt=R&&R.last?Math.min((now-R.last)/1000,600):0;if(R)R.last=now;
  if(!R||!R.run||R.fin||dt<=0)return;const s=R.steps[R.idx];if(!s)return;
  R.total+=dt;R.act+=dt;playerT=R.act;
  if(s.ty==='rest'||s.timed){const b=Math.ceil(R.left);R.left-=dt;const a=Math.ceil(R.left);if(a!==b&&a<=3&&a>0)beep(660,.08);if(R.left<=0){beep(s.ty==='rest'?880:440,.3);next();return}}
  else{const c=Math.min(s.reps,Math.floor(R.act/(M[s.e[5]]||M.walk).t));if(c!==R.cnt){R.cnt=c;beep(c>=s.reps?990:520,c>=s.reps?.3:.05)}}
  updP();
}
function next(){const s=R.steps[R.idx];if(s&&s.ty==='ex'&&s.last&&s.j>=0)R.done.add(s.j);enter(R.idx+1)}
function prev(){let x=R.idx-1;while(x>0&&R.steps[x].ty==='rest')x--;enter(Math.max(0,x))}
function renderP(fresh){
  const s=R.steps[R.idx];pl.classList.toggle('rest',s.ty==='rest');const an=fresh&&!RM?' anim':'';
  if(s.ty==='rest'){const n=s.nx;
    $('spBody').innerHTML=`${n?figHTML(n.e[5],'pfig pf'):''}<div class="pinfo${an}"><div class="pset">Pause</div><h2>Durchatmen</h2><div class="pnum" id="spN"></div>${n?`<div class="small">Als Nächstes: <b>${n.e[0]}</b> · ${n.label}</div><p class="pcue">${n.e[4]}</p>`:''}</div>`;
    $('spCtl').innerHTML=`<button class="btn" id="spPrev">◀ Zurück</button><button class="btn" id="spAdd">+15 s</button><button class="btn primary" id="spNext">Weiter ▶</button>`;
  }else{
    $('spBody').innerHTML=`${figHTML(s.e[5],'pfig pf')}<div class="pinfo${an}"><div class="pset">${s.label}</div><h2>${s.e[0]}</h2><div class="pnum" id="spN"></div><p class="pcue">${s.e[4]}</p>${s.e[3]?`<span class="s-eq">${EQ[s.e[3]]}</span>`:''}${s.side&&!s.timed?`<p class="small">${s.reps/2} pro Seite. Folge dem Tempo der Figur.</p>`:''}</div>`;
    $('spCtl').innerHTML=`<button class="btn" id="spPrev">◀ Zurück</button><button class="btn" id="spPause">Pause</button><button class="btn primary" id="spNext">${s.timed?'Überspringen ▶':'Satz geschafft ✓'}</button>`;
  }
  animate();updP();
}
function updP(){
  const s=R.steps[R.idx];if(!s)return;const n=$('spN');
  if(n){if(s.ty==='rest'||s.timed)n.textContent=fmt(Math.max(0,Math.ceil(R.left)));else n.innerHTML=`${R.cnt}<small> / ${s.reps} Wdh.</small>`}
  $('spBar').style.width=(R.idx/R.steps.length*100)+'%';
  $('spStep').textContent=`${nm(P(R.i))} · ${R.idx+1}/${R.steps.length}`;
  $('spTime').textContent=fmt(R.total);
  const pb=$('spPause');if(pb)pb.textContent=R.run?'Pause':'Weiter';
}
$('spCtl').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!R)return;const id=b.id;
  if(id==='spNext')next();else if(id==='spPrev')prev();else if(id==='spAdd'){R.left+=15;updP()}else if(id==='spPause'){R.run=!R.run;updP()}else if(id==='spSave')saveRun()});
function finish(){
  R.run=false;R.fin=true;pl.classList.remove('rest');
  W[P(R.i)].x.forEach((_,j)=>R.done.add(j));
  $('spBar').style.width='100%';$('spStep').textContent=nm(P(R.i));
  $('spBody').innerHTML=`<div class="pend pinfo${RM?'':' anim'}"><div class="pset">Geschafft</div><h2>Stark, Training erledigt!</h2><p class="pcue">${nm(P(R.i))} · ${Math.max(1,Math.round(R.total/60))} Min.</p><p style="font-weight:600;margin:16px 0 0">Wie hat es sich angefühlt?</p><div class="feelb" id="spFeel">${FEEL.map((f,x)=>`<button aria-pressed="false" data-f="${x}">${f}</button>`).join('')}</div><label for="spNote" class="small" style="font-weight:600">Notiz (optional)</label><textarea id="spNote" maxlength="300" rows="3" style="width:100%" placeholder="z. B. nächstes Mal festeres Band nehmen"></textarea></div>`;
  $('spCtl').innerHTML=`<button class="btn primary" id="spSave">Speichern</button>`;
  $('spFeel').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;R.f=+b.dataset.f;document.querySelectorAll('#spFeel button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
  beep(990,.5);
}
function saveRun(){
  const i=R.i,cur=new Set(doneArr(i));R.done.forEach(j=>cur.add(j));sp.done[i]=[...cur].sort((a,b)=>a-b);
  if(R.done.size){const note=(($('spNote')||{}).value||'').trim().slice(0,300);sp.log[i]={min:Math.max(1,Math.round(R.total/60)),at:Date.now()};if(R.f!=null)sp.log[i].f=R.f;if(note)sp.log[i].note=note}
  closeP();ui.ssel=Math.floor(i);put();
}
function closeP(){clearInterval(iv);R=null;pl.hidden=true;pl.classList.remove('rest');document.body.style.overflow='';try{wl&&wl.release()}catch(_){}wl=null;$('spConf').hidden=true}
function askClose(){if(!R)return;if(R.fin){saveRun();return}R.run=false;updP();$('spConf').hidden=false;$('spcNo').focus()}
$('spClose').addEventListener('click',askClose);
$('spcNo').addEventListener('click',()=>{$('spConf').hidden=true;R.run=true;updP()});
$('spcYes').addEventListener('click',()=>{if(R.done.size)saveRun();else closeP()});
for(const ev of['visibilitychange','focus','pageshow'])(ev==='visibilitychange'?document:window).addEventListener(ev,()=>{if(R&&!document.hidden)tick()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!ov.hidden)closeDlg();else if(!pl.hidden)askClose()});

/* ---------- Ereignisse ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sp]');if(!b)return;const a=b.dataset.sp,sel=curSel();
  if(b.dataset.confirm&&!b.classList.contains('arm')){b.classList.add('arm');const o=b.innerHTML;b.textContent=b.dataset.confirm;setTimeout(()=>{if(b.isConnected){b.classList.remove('arm');b.innerHTML=o}},3500);return}
  switch(a){
    case'sel':ui.ssel=+b.dataset.i;if(ui.tab!=='sport'){ui.tab='sport'}render();if(innerWidth<900){const d=$('spDay');if(d)d.scrollIntoView({behavior:RM?'auto':'smooth'})}break;
    case'chk':{const j=+b.dataset.j,t=+b.dataset.i,ar=doneArr(t);sp.done[t]=ar.includes(j)?ar.filter(x=>x!==j):[...ar,j];if(!sp.done[t].length)delete sp.log[t];put();break}
    case'all':{const t=b.dataset.i!=null?+b.dataset.i:sel,n=W[P(t)].x.length;if(doneArr(t).length>=n){sp.done[t]=[];delete sp.log[t]}else{sp.done[t]=[...Array(n).keys()];sp.log[t]={min:minsFor(P(t),t),at:Date.now()}}put();break}
    case'zwei':zweiWeg(sel);(sp.zwei=sp.zwei||{})[sel]=b.dataset.k;put();toast(nm(b.dataset.k)+' als zweites Training geplant');break;
    case'zweg':zweiWeg(sel);put();break;
    case'next':{let x=sel+1;while(x<N()&&P(x)==='X')x++;ui.ssel=x>=N()?FIRST():x;render();break}
    case'dazu':sp.plan[sel]=b.dataset.k;(sp.extra=sp.extra||{})[sel]=1;delete sp.done[sel];delete sp.log[sel];put();toast(nm(b.dataset.k)+' und Laufen am selben Tag geplant');break;
    case'ldazu':(sp.extra=sp.extra||{})[sel]=1;put();toast('Laufen dazu geplant');break;
    case'lweg':delete sp.extra[sel];put();break;
    case'free':streichen(sel);put();break;
    case'add':sp.plan[sel]=b.dataset.k;put();break;
    case'bplan':openBlock();break;
    case'btag':{const j=+b.dataset.j;bp.tage=bp.tage.includes(j)?bp.tage.filter(x=>x!==j):[...bp.tage,j];blockNeu(`[data-sp=btag][data-j="${j}"]`);break}
    case'bok':{const bl=bp.L.find(x=>x.von===bp.von),alt=JSON.stringify([sp.plan,sp.wochen||{},sp.extra||{},sp.zwei||{}]);blockAnwenden(blockEntwurf(bl,bp.z,bp.tage,bp.r));ui.ssel=bl.von;closeDlg();put();
      toast(`Block ${bl.nr} geplant: ${ZIEL[bp.z].n}`,()=>{[sp.plan,sp.wochen,sp.extra,sp.zwei]=JSON.parse(alt);ui.ssel=null;put()});break}
    case'walk':openWalk(sel);break;
    case'walkheute':openWalk(+b.dataset.i);break;
    case'wdel':delete sp.walks[sel];put();break;
    case'wsave':saveWalk();break;
    case'move':openMove(sel);break;
    case'to':{const t=+b.dataset.i;closeDlg();swap(dlgI,t);break}
    case'play':startPlayer(b.dataset.i!=null?+b.dataset.i:sel);break;
    case'delw':delete sp.walks[+b.dataset.i];put();break;
    case'dell':{const i=+b.dataset.i;delete sp.log[i];sp.done[i]=[];put();break}
    case'ics':sp.time=($('spTime')||{}).value||'09:00';sp.rem=!!($('spRem')||{}).checked;save();herunterladen(ics(),'training.ics','text/calendar');toast('Kalenderdatei gespeichert. Öffne sie, um die Termine zu übernehmen.');break;
    case'reset':openDlg(`<header><h3>Alles zurücksetzen?</h3><button class="btn ghost" data-spclose aria-label="Schließen">${ic('x')}</button></header><div class="body"><p style="padding:8px">Plan-Reihenfolge, Häkchen und Verlauf werden gelöscht.</p></div><footer><button class="btn" data-spclose>Abbrechen</button><button class="btn primary" data-sp="resetok">Zurücksetzen</button></footer>`);break;
    case'resetok':{const t=sp.time,r=sp.rem,st=sp.start;sp=blank(st);sp.time=t;sp.rem=r;ui.ssel=null;closeDlg();put();break}
    case'kurs':{const oldWd=(sp.kurs||KURS0).wd,k=sp.kurs={...KURS0,...(sp.kurs||{})};k.on=$('spkOn').checked;k.name=$('spkName').value.trim().slice(0,40)||KURS0.name;k.wd=+$('spkWd').value;k.min=Math.max(10,Math.min(240,parseInt($('spkMin').value)||60));k.t=$('spkT').value;if($('spkUrl'))k.urlaub=$('spkUrl').checked;
      const mv=applyKurs(oldWd);put();toast(k.on?'„'+k.name+'“ jeden '+DLN[k.wd]+' eingeplant'+(mv?', '+mv+' Training(s) verschoben':''):'Fester Termin entfernt');break}
    case'newplan':{const t=sp.time,r=sp.rem;sp=blank(iso(mondayOf(new Date(Date.now()+6*864e5))));sp.time=t;sp.rem=r;ui.ssel=null;put();toast('Neuer 6-Wochen-Plan angelegt');break}
  }
});
document.addEventListener('change',e=>{
  if(e.target.id==='spbVon'){bp.von=+e.target.value;bp.z=empfehlung(bp.r,bp.von).z;bp.tage=tageVorschlag(bp.z,bp.r);blockNeu('#spbVon')}
  if(e.target.name==='spbz'){bp.z=e.target.value;bp.tage=tageVorschlag(bp.z,bp.r);blockNeu(`input[name=spbz][value=${bp.z}]`)}
  if(e.target.id==='spTime'){sp.time=e.target.value||'09:00';save()}if(e.target.id==='spRem'){sp.rem=e.target.checked;save()}});

/* ---------- Für Heute, Woche und Essen ---------- */
function onDate(d){if(!sp)return null;grow();const i=idxOf(d);if(i<0||i>=N())return null;const k=P(i);if(k==='X')return null;
  return{i,k,name:k==='F'?'':nm(k)+(zw(i)?' + '+nm(zw(i)):'')+(lauf(i)?' + Laufen':''),lauf:lauf(i),train:TRAIN.has(k)||!!zw(i),done:tagDone(i),mins:planMin(i),walk:wk(i)}}
function heuteTeil(){
  const t=onDate(todayD());
  if(!t)return '<p class="sub">Heute ist kein Plantag. '+(tIdx()>=N()?'Der Plan ist vorbei – im Bereich Sport kannst du einen neuen starten.':'')+'</p><button class="btn sm" data-a="tab" data-t="sport">Zum Sport</button>';
  if(t.k==='F')return `<p class="sub" style="margin:0 0 8px">Freier Tag. Erholung gehört dazu.</p>${t.walk?`<p class="small"><b>${aKind(t.walk)[0]}:</b> ${t.walk.min} Min.</p>`:''}<div class="row"><button class="btn sm" data-sp="sel" data-i="${t.i}">Ansehen</button></div>`;
  const z=zw(t.i),y=t.i+.5,zweit=z?`<div class="witem${isDone(y)?' done':''}" style="margin-top:10px"><span class="ico c0">${ic('flame')}</span><span class="nm"><b>${nm(z)}</b><br><span class="small muted">zweites Training · ca. ${minsFor(z,y)} Min.${isDone(y)?' · erledigt':''}</span></span></div><div class="row"><button class="btn sm${isDone(y)?'':' primary'}" data-sp="play" data-i="${y}">▶ ${isDone(y)?'Nochmal':'Training starten'}</button></div>`:'';
  if(z)t.done=isDone(t.i),t.mins=minsFor(t.k,t.i)+(t.lauf?jogOf(t.i):0),t.name=nm(t.k)+(t.lauf?' + Laufen':'');
  if(t.k==='K')return `<div class="witem${t.done?' done':''}"><span class="ico c5">${ic('users')}</span><span class="nm"><b>${esc(t.name)}</b><br><span class="small muted">ca. ${t.mins} Min.${t.done?' · eingetragen':''}</span></span></div><div class="row">${t.done?'':`<button class="btn sm primary" data-sp="sel" data-i="${t.i}">Danach eintragen</button>`}</div>${zweit}`;
  return `<div class="witem${t.done?' done':''}"><span class="ico c0">${ic('flame')}</span><span class="nm"><b>${t.name}</b><br><span class="small muted">ca. ${t.mins} Min.${t.done?' · erledigt':''}</span></span></div>
    <div class="row">${t.k==='J'&&!t.walk?`<button class="btn sm primary" data-sp="sel" data-i="${t.i}">Eintragen</button>`:`<button class="btn sm${t.done?'':' primary'}" data-sp="play" data-i="${t.i}">▶ ${t.k==='J'?'Lauf-Timer':t.done?'Nochmal':'Training starten'}</button>`}<button class="btn sm" data-sp="sel" data-i="${t.i}">Übungen ansehen</button>${t.lauf&&!t.walk?`<button class="btn sm" data-sp="walkheute" data-i="${t.i}">Lauf eintragen</button>`:''}</div>${zweit}`;
}
function csv(){
  return csvText([['Datum','Einheit','geplante Minuten','erledigt','trainierte Minuten','Gefühl','Notiz','draußen (Min.)','draußen (km)'],
    ...[...Array(N()).keys()].filter(i=>P(i)!=='X').map(i=>{const l=sp.log[i]||{},w=wk(i)||{};return[iso(dOf(i)),P(i)==='F'?'frei':nm(P(i))+(zw(i)?' + '+nm(zw(i)):'')+(lauf(i)?' + Laufen':''),planMin(i),tagDone(i)?'ja':'',tagMin(i)||'',l.f!=null?FEEL[l.f]:'',l.note||'',w.min||'',w.km?String(w.km).replace('.',','):'']})]);
}
function fix(s,start){const r={...blank(start),...s,start};r.kurs={...KURS0,...(s.kurs||{})};r.done=r.done||{};r.log=r.log||{};r.walks=r.walks||{};r.wochen=r.wochen||{};r.extra=r.extra||{};r.zwei=Object.fromEntries(Object.entries(r.zwei||{}).filter(([,k])=>KOMBI.has(k)));extend(r);return r}
function importOld(d){const st=d&&(d.st||d);if(!valid(st))return 0;sp=fix(st,d.start||st.start||DEF_START);return 1}
function normalize(s){return valid(s)&&s.start?fix(s,s.start):blank()}
function grow(){if(!sp)return;const n=sp.plan.length;extend(sp);if(sp.plan.length!==n)save()}
return{grow,view,animate,onDate,heuteTeil,csv,importOld,normalize,blank,W,TRAIN,
  /* für tests.html */_t:{rueckblick,schritt,empfehlung,bloecke,tageVorschlag,wochenMuster,blockEntwurf,blockAnwenden,stufe,WEEKT,setsFor,reps,minsFor,jogOf,tIdx,teile,lauf,isDone,dayHtml,zw,tagDone,tagMin,planMin,streichen,swap,lastEx,startCard}};
})();

/* Liefert den Namen des Trainings an einem Datum (YYYY-MM-DD), wenn dort Kraft- oder Lauftraining geplant ist, sonst "". */
function sportNameOn(isoStr){if(!sp)return "";const t=SP.onDate(parseIso(isoStr));return t&&t.train?t.name:""}
