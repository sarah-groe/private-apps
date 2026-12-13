/* Haushalt – Aufgaben mit Rhythmus, Routine je Wochentag, Wochenrückblick (aus „Haushaltsplan“).
   Daten in hh = {tasks, routines, meta}; gespeichert über save() aus basis.js. */
const HH = (() => {
const WD=['So','Mo','Di','Mi','Do','Fr','Sa'];
const DLN=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const MN=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const UN={d:['Tag','Tage'],w:['Woche','Wochen'],m:['Monat','Monate']};
const ORDER=[1,2,3,4,5,6,0];
const PRE_T=[
 ['Bad putzen (WC & Waschbecken)','Bad',1,'w','p'],['Dusche putzen','Bad',1,'w','p'],['Handtücher wechseln','Wäsche',1,'w','p'],['Badematten & Duschvorhang waschen','Wäsche',1,'m','p'],['Abflüsse reinigen','Bad',1,'m','p'],
 ['Kühlschrank auswischen','Küche',1,'m','p'],['Mikrowelle reinigen','Küche',1,'m','p'],['Kaffeemaschine entkalken','Küche',1,'m','d'],['Backofen reinigen','Küche',3,'m','d'],
 ['Böden saugen','Wohnung',1,'w','p'],['Böden wischen','Wohnung',2,'w','d'],['Staub wischen','Wohnung',2,'w','d'],['Müll & Altpapier rausbringen','Wohnung',1,'w','p'],['Fenster putzen','Wohnung',3,'m','d'],
 ['Bettwäsche wechseln','Wäsche',2,'w','d'],['Matratze lüften & drehen','Schlafzimmer',6,'m','d'],['Kleiderschrank aussortieren','Schlafzimmer',6,'m','d'],['Waschmaschine reinigen (Flusensieb, Dichtung, Kochwäsche leer)','Wäsche',1,'m','p'],['Bügeln & Flicken','Wäsche',2,'w','d']];
const IDEAS=['Bett direkt nach dem Aufstehen machen','5 Minuten Stoßlüften','Spülmaschine morgens ausräumen','Spüle leer & trocken (Küche „schließen“)','Tisch abräumen & abwischen','Couch & Kissen richten','Schuhe & Jacken an ihren Platz','Post sortieren, Werbung weg','Wäschekorb prüfen – voll? Maschine an','Waschbecken & Spiegel kurz abwischen','Müll voll? Gleich rausbringen','Taschen ausräumen','Essen für morgen planen','2-Minuten-Regel: Kleines sofort erledigen','Eine Schublade ausmisten','Pflanzen kurz checken','Eine Ladung Wäsche zusammenlegen','Boden in der Küche kurz fegen'];
const TIPS=[
[/dusche/,'Direkt nach dem Duschen mit einem Abzieher die Wände abziehen – das spart die Hälfte der Putzarbeit. Gegen Kalk Essig- oder Zitronensäurereiniger einwirken lassen (nicht auf Naturstein). Fugen mit einer alten Zahnbürste.'],
[/wc|toilette|bad putzen/,'WC-Reiniger zuerst unter den Rand geben und einwirken lassen, währenddessen das Waschbecken putzen. Von sauber nach schmutzig: Spülkasten, Deckel, Brille, zuletzt die Schüssel. Ein eigenes Tuch nur fürs WC.'],
[/abfluss/,'Haare mit Abflussspirale oder Haarfänger herausziehen, vorbeugend ein Sieb einlegen. Hausmittel: 2 EL Natron und etwas Essig, 15 Minuten wirken lassen, mit heißem Wasser nachspülen. Nie verschiedene Abflussreiniger mischen.'],
[/handt/,'Bei 60 °C waschen und ohne Weichspüler – sonst saugen sie schlechter. Erst ganz trocken in den Schrank legen, dann riechen sie nicht muffig.'],
[/bettwäsche/,'Bei 60 °C waschen, das hilft gegen Milben. Beim Abziehen die Matratze 1–2 Stunden offen lüften lassen. Mit einem zweiten Set geht der Wechsel in 5 Minuten.'],
[/badematte|duschvorhang/,'Duschvorhang mit 2–3 Handtüchern bei 40 °C waschen – die Handtücher schrubben mit. Badematten auf links waschen, Gummirücken nicht in den Trockner.'],
[/waschmaschine/,'Flusensieb unten an der Front öffnen (flache Schale und Handtuch drunter). Gummidichtung auswischen, Waschmittelfach ausspülen. Einmal leer bei 60–90 °C laufen lassen und danach die Tür offen lassen.'],
[/bügel|flick/,'Leicht feucht bügelt es sich schneller. Mit niedriger Temperatur (Synthetik) anfangen, Baumwolle zum Schluss. Lose Knöpfe gleich mit annähen.'],
[/ladung wäsche|wäsche/,'Morgens die Maschine starten, abends aufhängen, am nächsten Tag falten und direkt wegräumen. Wäsche nie auf dem Stuhl zwischenlagern – das ist der Anfang vom Wäscheberg.'],
[/kühlschrank/,'Zuerst alles Abgelaufene aussortieren. Mit warmem Wasser und etwas Spülmittel oder Essig auswischen, die Gummidichtungen nicht vergessen, gut trocknen. Beim Einräumen Älteres nach vorn.'],
[/mikrowelle/,'Eine Schüssel Wasser mit Zitronensaft oder Essig 3–5 Minuten erhitzen und 2 Minuten zu lassen – der Dampf löst alles, danach nur noch auswischen.'],
[/kaffee|entkalk/,'Entkalker oder Zitronensäure nach Herstellerangabe verwenden, keinen Essig (greift Dichtungen an). Danach zweimal klares Wasser durchlaufen lassen.'],
[/backofen/,'Paste aus Natron und etwas Wasser auftragen, über Nacht einwirken lassen, dann feucht abwischen. Bleche und Gitter in heißem Wasser mit Spülmittel einweichen.'],
[/spülmaschine/,'Grobe Reste abkratzen, nicht vorspülen. Das Sieb unten regelmäßig ausspülen. Beim Ausräumen unten anfangen – dann tropft nichts von oben auf trockenes Geschirr.'],
[/fronten|herd/,'Fettige Fronten mit warmem Wasser und Spülmittel, hartnäckig mit etwas Natron. Ceranfeld: Eingebranntes mit dem Glasschaber lösen, dann feucht nachwischen.'],
[/arbeitsfläche|fläche/,'Erst alles wegräumen, was nicht dorthin gehört, dann einmal komplett abwischen. Eine Sprühflasche mit Wasser und einem Spritzer Spüli griffbereit hinstellen.'],
[/saug/,'Erst Kleinkram vom Boden räumen und Stühle hochstellen. Vom hinteren Ende des Raums zur Tür arbeiten. Beutel oder Behälter leeren, wenn er halb voll ist – dann saugt er besser.'],
[/wisch|böden/,'Erst saugen, dann wischen. Nebelfeucht wischen, vor allem bei Holz und Laminat. Wasser wechseln, sobald es grau wird.'],
[/staub/,'Von oben nach unten arbeiten, der Staub fällt nach unten. Ein leicht feuchtes Mikrofasertuch nimmt Staub auf, statt ihn zu verteilen. Danach saugen.'],
[/müll|papier/,'Ein paar neue Beutel unten in den Eimer legen, dann ist immer einer da. Den Eimer einmal im Monat auswaschen, etwas Natron am Boden bindet Gerüche.'],
[/fenster/,'Nicht in praller Sonne putzen, sonst gibt es Schlieren. Rahmen zuerst. Warmes Wasser mit einem Spritzer Spüli, mit dem Abzieher in S-Bahnen abziehen, Ränder mit Mikrofasertuch trocknen.'],
[/matratze/,'Kopf- und Fußende tauschen und wenden. Mit der Polsterdüse absaugen, Flecken mit wenig Wasser und Gallseife tupfen statt reiben. Gut trocknen lassen.'],
[/kleiderschrank|aussort/,'Drei Stapel: behalten, spenden oder verkaufen, weg. Was du ein Jahr nicht getragen hast, darf meist gehen. Die Spendentüte gleich an die Tür stellen.'],
[/lüft/,'Fenster 5–10 Minuten ganz öffnen statt kippen. Im Winter spart das Heizenergie und beugt Schimmel vor.'],
[/schuhe|jacken/,'Ein fester Platz direkt an der Tür: Haken, Schuhregal, eine Schale für Schlüssel. Was keinen Platz hat, bleibt liegen.'],
[/räum|dinge/,'Timer auf 5 Minuten, mit einem Korb durch die Wohnung: alles einsammeln, was nicht an seinem Platz ist, dann zimmerweise verteilen.'],
[/waschbecken|spiegel/,'Spiegel mit Mikrofasertuch und klarem Wasser, danach trocken polieren. Die Armatur zum Schluss trocken reiben, dann bleibt kein Kalk.'],
[/tisch/,'Direkt nach dem Essen: abräumen, Krümel in die Hand wischen, feucht abwischen. Dauert eine Minute.'],
[/einkauf|vorrat/,'Erst Kühlschrank und Vorräte checken, Reste zuerst verbrauchen. Die Liste nach den Gängen im Supermarkt sortieren.'],
[/post/,'Direkt neben dem Altpapier öffnen: Werbung weg, Rechnungen in ein festes Fach, alles andere sofort erledigen.'],
[/2-minuten/,'Alles, was weniger als 2 Minuten dauert, sofort machen statt aufschreiben – Jacke aufhängen, Tasse in die Spülmaschine.'],
[/couch|kissen/,'Kissen aufschütteln, Decke falten, Fernbedienungen an einen festen Platz. Fertig ist das Wohnzimmer.'],
[/planen|rückblick/,'Wochenrückblick öffnen: Was ist offen, was kommt nächste Woche? Einen Punkt fest einplanen, den Rest bewusst liegen lassen.'],
[/morgen|tasche/,'Kleidung für morgen rauslegen, Tasche packen, Schlüssel an den festen Platz. Der Morgen wird deutlich entspannter.'],
[/pflanze/,'Finger 2 cm tief in die Erde: trocken heißt gießen. Lieber seltener und gründlich als täglich ein bisschen.']];
const GENERAL=[['arrow-down','Von oben nach unten: erst Regale und Flächen, zuletzt der Boden.'],['timer','Reiniger einwirken lassen und in der Zeit etwas anderes putzen – das spart Schrubben.'],['droplets','Erst trocken (Staub, Krümel), dann nass.'],['sparkles','Mikrofasertücher in Farben: eins fürs WC, eins fürs Bad, eins für die Küche.'],['triangle-alert','Nie Reiniger mischen, vor allem keine chlorhaltigen mit säurehaltigen (Essig, Entkalker).'],['shopping-basket','Ein Putzkorb mit dem Wichtigsten: Allzweckreiniger, Tücher, Schwamm, Handschuhe – dann fängst du schneller an.'],['timer-reset','Timer stellen: 10 Minuten sind leichter anzufangen als „Bad putzen“.']];
const WEEK_PRESET=[['WC & Waschbecken kurz putzen',[1]],['Einen Raum staubsaugen',[2]],['Eine Ladung Wäsche komplett (waschen bis wegräumen)',[3,6]],['Küchenfronten & Herd abwischen',[4]],['Kühlschrank checken & Einkaufsliste',[5]],['Müll & Altpapier rausbringen',[1,4]],['Staub wischen in einem Raum',[2,5]],['Wocheneinkauf',[6]],['Woche planen & Rückblick',[0]]];
const PRE_R=['Spülmaschine ein- oder ausräumen','Arbeitsflächen frei & abgewischt','10 Dinge an ihren Platz räumen','Morgen vorbereiten (Kleidung, Tasche)'];
const ICONS=['house','bath','utensils','refrigerator','microwave','coffee','sofa','bed-double','shirt','sparkles','droplets','feather','trash-2','app-window','sprout','shopping-cart','package','backpack','car','briefcase','archive','door-open','dog','baby','wrench','lightbulb','moon'];
const ICSET=new Set(ICONS);
const NAME_IC=[[/müll|papier|tonne|abfall/,'trash-2'],[/fenster|spiegel|glas/,'app-window'],[/bett|matratze|kissen/,'bed-double'],[/wäsche|handt|kleid|matte|vorhang|bügel/,'shirt'],[/kühlschrank|gefrier/,'refrigerator'],[/ofen|mikrowelle|herd/,'microwave'],[/kaffee|wasserkocher|entkalk/,'coffee'],[/abfluss/,'droplets'],[/dusche|wc|toilette|bad/,'bath'],[/spül|geschirr|besteck/,'utensils'],[/staub/,'feather'],[/pflanze|blume|gieß|garten|balkon/,'sprout'],[/einkauf|vorrat/,'shopping-cart'],[/tasche|morgen/,'backpack'],[/räum|ordn|aussort|dinge/,'package'],[/boden|böden|saug|wisch|fläche|putz/,'sparkles'],[/auto/,'car'],[/hund|katze|tier/,'dog'],[/lampe|licht|birne/,'lightbulb'],[/reparatur|werkzeug/,'wrench']];
const AREA_IC=[[/bad|wc/,'bath'],[/küche/,'utensils'],[/wohn/,'sofa'],[/schlaf/,'bed-double'],[/kind|baby/,'baby'],[/garten|balkon|pflanz/,'sprout'],[/wäsche/,'shirt'],[/auto|garage/,'car'],[/büro|arbeit/,'briefcase'],[/keller|lager|abstell/,'archive'],[/flur|eingang/,'door-open'],[/tier/,'dog']];
const AREA_C=[[/bad|wc/,0],[/küche/,1],[/wohn/,2],[/schlaf/,3],[/garten|balkon|pflanz/,4],[/wäsche/,5],[/kind|baby/,7],[/flur|eingang/,6]];
/* Lucide-Namen aus dem alten Haushaltsplan → Symbole im eigenen Sprite (offline, kein CDN) */
const LMAP={house:'l-house',bath:'l-bath',utensils:'l-chef','chef-hat':'l-chef',refrigerator:'i-fridge',microwave:'l-microwave',coffee:'i-cup',sofa:'l-sofa','bed-double':'l-bed',shirt:'l-shirt',
  sparkles:'i-sparkle',droplets:'l-bath',feather:'l-feather','trash-2':'i-trash','app-window':'l-window',sprout:'l-sprout','shopping-cart':'i-cart','shopping-basket':'i-cart',package:'i-box',
  backpack:'l-backpack',car:'l-car',briefcase:'l-briefcase',archive:'l-archive','door-open':'l-door',dog:'l-dog',baby:'l-baby',wrench:'l-wrench',lightbulb:'l-bulb',moon:'i-moon',
  'list-checks':'l-listcheck','list-todo':'l-listcheck','calendar-check':'l-calcheck','undo-2':'l-undo','arrow-down':'l-down',timer:'l-timer','timer-reset':'l-timer','triangle-alert':'l-alert',
  'circle-alert':'l-circalert',pencil:'l-pencil','calendar-clock':'l-calclock',history:'l-history','fast-forward':'l-ff','arrow-right':'l-right',clock:'l-clock',target:'l-target',
  check:'i-check',plus:'i-plus',repeat:'i-repeat',users:'i-users',download:'i-download',sun:'i-sun',calendar:'i-calendar','calendar-days':'i-calendar','wand-sparkles':'i-sparkle'};
const hic=n=>`<svg class="ic" aria-hidden="true"><use href="#${LMAP[n]||'l-house'}"/></svg>`;
const match=(list,txt,def)=>{const t=String(txt||'').toLowerCase();for(const[re,n]of list)if(re.test(t))return n;return def};
const areaCol=a=>{const t=String(a||'').toLowerCase();for(const[re,n]of AREA_C)if(re.test(t))return n;let h=0;for(const ch of t)h=(h*31+ch.charCodeAt(0))>>>0;return h%8};
const areaIcon=a=>match(AREA_IC,a,'house');
const iconFor=t=>ICSET.has(t.icon)?t.icon:match(NAME_IC,t.name,areaIcon(t.area));
const tipFor=name=>{const t=String(name||'').toLowerCase();for(const[re,x]of TIPS)if(re.test(t))return x;return ''};
const forDay=(r,d)=>!Array.isArray(r.wd)||!r.wd.length||r.wd.includes(d);
const wdText=r=>!Array.isArray(r.wd)||!r.wd.length?'täglich':ORDER.filter(d=>r.wd.includes(d)).map(d=>WD[d]).join(', ');
const openTips=new Set();
let rday='',editId=null,snzId=null;

const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const addM=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth()+n,1);const last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(d.getDate(),last));return x};
const monday=d=>addD(d,-((d.getDay()+6)%7));
const days=(a,b)=>Math.round((b-a)/864e5);
const fmt=d=>WD[d.getDay()]+', '+d.getDate()+'. '+MN[d.getMonth()].slice(0,3)+'.';
const tday=()=>ymd(today());

/* Personen kommen aus dem gemeinsamen Haushalt (Einstellungen → Personen) */
const people=()=>(state&&state.household)||[];
const pName=id=>{const p=people().find(x=>x.id===id);return p?p.name:''};
const who=()=>hh.meta.who&&(hh.meta.who==='all'||people().some(p=>p.id===hh.meta.who))?hh.meta.who:'all';
const mine=t=>who()==='all'||!t.who||t.who===who();

function baseDue(t){
  if(!t.last)return today();
  const l=parse(t.last),n=Math.max(1,+t.n||1);
  if(t.rule==='d')return t.unit==='m'?addM(l,n):addD(l,t.unit==='w'?7*n:n);
  if(t.unit==='m')return new Date(l.getFullYear(),l.getMonth()+n,1);
  if(t.unit==='w')return addD(monday(l),7*n);
  return addD(l,n);
}
function due(t){const b=baseDue(t);if(t.snooze&&/^\d{4}-\d\d-\d\d$/.test(t.snooze)){const z=parse(t.snooze);if(z>b)return z}return b}
function periodEnd(t,d){if(t.rule!=='p')return d;if(t.unit==='m')return new Date(d.getFullYear(),d.getMonth()+1,0);if(t.unit==='w')return addD(d,6);return d}
function every(t){const n=+t.n||1;return n===1?({d:'täglich',w:'wöchentlich',m:'monatlich'})[t.unit]:'alle '+n+' '+UN[t.unit][1]}
function nextText(t,d){
  const td=today();
  if(t.snooze&&parse(t.snooze).getTime()===d.getTime()&&d>td)return 'vertagt auf '+(days(td,d)===1?'morgen':fmt(d));
  if(t.rule==='p'&&t.unit==='m')return d.getFullYear()===td.getFullYear()?'im '+MN[d.getMonth()]:'im '+MN[d.getMonth()]+' '+d.getFullYear();
  if(t.rule==='p'&&t.unit==='w'){const w=days(monday(td),d)/7;return w===1?'nächste Woche':'in '+w+' Wochen (ab '+fmt(d)+')'}
  const x=days(td,d);return x===1?'morgen':'am '+fmt(d);
}
function whenText(t){
  const d=due(t),td=today(),diff=days(td,d);
  if(!t.last)return['noch nie erledigt',false];
  if(diff<=0){const end=periodEnd(t,d);
    if(t.rule==='p'&&end>=td)return[t.unit==='m'?'diesen Monat':t.unit==='w'?'diese Woche':'heute',false];
    const over=days(t.rule==='p'?end:d,td);
    return[over===0?'heute':'seit '+over+(over===1?' Tag':' Tagen')+' fällig',over>0]}
  return[nextText(t,d),false];
}
const isDue=t=>due(t)<=today();
const setLocal=(arr,id,patch)=>{const i=arr.findIndex(x=>x.id===id);if(i>=0)arr[i]={...arr[i],...patch}};
const put=()=>{save();render()};

/* ---------- Aktionen ---------- */
function tick(id){
  const t=hh.tasks.find(x=>x.id===id);if(!t)return;const td=tday();
  if(t.last===td&&('prev' in t)){setLocal(hh.tasks,id,{last:t.prev??null,prev:null,by:null});put();return}
  const old={last:t.last??null,prev:t.prev??null,by:t.by??null,snooze:t.snooze??null};
  setLocal(hh.tasks,id,{last:td,prev:t.last??null,by:who()==='all'?(t.who||''):who(),snooze:null});put();
  const nt=hh.tasks.find(x=>x.id===id);
  toast('Erledigt · kommt wieder '+nextText(nt,due(nt)),()=>{setLocal(hh.tasks,id,old);put()});
}
function rtick(id,date){
  const r=hh.routines.find(x=>x.id===id);if(!r)return;
  if(!date){const k=wk(r);if(!k.today&&rDone(r,k)){toast('Schon am '+k.otherDays.join(', ')+' erledigt – im Wochenrückblick änderbar');return}}
  const td=date||tday(),cut=ymd(addD(today(),-60));
  let d=(r.days||[]).filter(x=>x>=cut);d=d.includes(td)?d.filter(x=>x!==td):[...d,td];
  setLocal(hh.routines,id,{days:d});put();
}
function seed(){
  PRE_T.forEach(([name,area,n,unit,rule])=>hh.tasks.push({id:uid(),name,area,n,unit,rule,who:'',last:null,prev:null}));
  if(!hh.routines.length)PRE_R.forEach((name,i)=>hh.routines.push({id:uid(),name,order:i,days:[]}));
  put();toast('Vorschläge übernommen – passe sie unter „Alle Aufgaben“ an');
}
const maxOrder=()=>hh.routines.reduce((m,r)=>Math.max(m,r.order||0),0);
function addRoutine(name){
  const inp=document.getElementById('rNew');name=(name||(inp&&inp.value)||'').trim();if(!name)return;
  if(inp&&!arguments.length)inp.value='';
  hh.routines.push({id:uid(),name:name.slice(0,80),order:maxOrder()+1,days:[],wd:rday===''?[]:[+rday]});put();
}
function delRoutine(id){const i=hh.routines.findIndex(x=>x.id===id);if(i<0)return;const r=hh.routines[i];
  hh.routines.splice(i,1);put();toast('„'+r.name+'“ entfernt',()=>{hh.routines.splice(i,0,r);put()})}
function rSnooze(id,undo){const r=hh.routines.find(x=>x.id===id);if(!r)return;setLocal(hh.routines,id,{snooze:undo?null:tday()});put();
  if(!undo)toast('„'+r.name+'“ auf morgen vertagt',()=>rSnooze(id,true))}

/* ---------- Dialoge ---------- */
const $=id=>document.getElementById(id);
function snzOpts(){const td=today();return[['Morgen',addD(td,1)],['In 3 Tagen',addD(td,3)],['Nächste Woche',addD(monday(td),7)],['Nächsten Monat',new Date(td.getFullYear(),td.getMonth()+1,1)]]}
function openSnooze(id){const t=hh.tasks.find(x=>x.id===id);if(!t)return;snzId=id;
  $('snzS').textContent=t.name;$('snzDate').value='';$('snzDate').min=ymd(addD(today(),1));
  $('snzO').innerHTML=snzOpts().map(([l,d])=>'<button type="button" data-sz="'+ymd(d)+'">'+l+'<small>'+fmt(d)+'</small></button>').join('');
  $('snzD').showModal()}
function doSnooze(date){const id=snzId,t=hh.tasks.find(x=>x.id===id);$('snzD').close();if(!t||!date)return;
  const old={snooze:t.snooze??null};setLocal(hh.tasks,id,{snooze:date});put();
  toast('Vertagt auf '+fmt(parse(date)),()=>{setLocal(hh.tasks,id,old);put()})}
$('snzO').addEventListener('click',e=>{const b=e.target.closest('[data-sz]');if(b)doSnooze(b.dataset.sz)});
$('snzX').onclick=()=>$('snzD').close();
/* Erledigung nachtragen: gestern oder ein Tag der letzten Wochen */
let nachId=null;
function openNach(id){const t=hh.tasks.find(x=>x.id===id);if(!t)return;nachId=id;
  $('nachS').textContent=t.name+(t.last?' · zuletzt erledigt am '+fmt(parse(t.last)):'');
  $('nachDate').value='';$('nachDate').max=tday();$('nachDate').min=ymd(addD(today(),-60));
  $('nachO').innerHTML=[0,1,2,3,4,5,6,7].map(n=>{const d=addD(today(),-n);return '<button type="button" data-nd="'+ymd(d)+'">'+(n===0?'Heute':n===1?'Gestern':n===2?'Vorgestern':DLN[d.getDay()])+'<small>'+fmt(d)+'</small></button>'}).join('');
  $('nachD').showModal()}
function doNach(date){const id=nachId,t=hh.tasks.find(x=>x.id===id);$('nachD').close();if(!t||!date||date>tday())return;
  if(t.last&&t.last>=date){toast(t.last===date?'Ist für diesen Tag schon eingetragen':'Wurde danach schon erledigt ('+fmt(parse(t.last))+')');return}
  const old={last:t.last??null,prev:t.prev??null,by:t.by??null,snooze:t.snooze??null};
  setLocal(hh.tasks,id,{last:date,prev:t.last??null,by:who()==='all'?(t.who||''):who(),snooze:null});put();
  const nt=hh.tasks.find(x=>x.id===id);
  toast('Eingetragen für '+fmt(parse(date))+' · kommt wieder '+nextText(nt,due(nt)),()=>{setLocal(hh.tasks,id,old);put()})}
$('nachO').addEventListener('click',e=>{const b=e.target.closest('[data-nd]');if(b)doNach(b.dataset.nd)});
$('nachX').onclick=()=>$('nachD').close();
$('nachF').addEventListener('submit',e=>{e.preventDefault();const v=$('nachDate').value;if(v&&v<=tday())doNach(v);else $('nachDate').focus()});
$('snzF').addEventListener('submit',e=>{e.preventDefault();const v=$('snzDate').value;if(v&&v>tday())doSnooze(v);else $('snzDate').focus()});
$('fIcon').innerHTML='<label title="Automatisch"><input type="radio" name="icon" value="" id="ic-auto" checked>Auto</label>'+ICONS.map(n=>'<label title="'+n+'"><input type="radio" name="icon" value="'+n+'" id="ic-'+n+'" aria-label="'+n+'">'+hic(n)+'</label>').join('');
function openForm(id){
  editId=id||null;const t=id?hh.tasks.find(x=>x.id===id):{name:'',area:'',n:1,unit:'w',rule:'p',who:'',last:''};
  $('fh').textContent=id?'Aufgabe bearbeiten':'Neue Aufgabe';
  $('fWho').innerHTML='<option value="">Egal / alle</option>'+people().map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');
  $('fName').value=t.name||'';$('fArea').value=t.area||'';$('fN').value=t.n||1;$('fU').value=t.unit||'w';
  (t.rule==='d'?$('fRd'):$('fRp')).checked=true;$('fWho').value=people().some(p=>p.id===t.who)?t.who:'';$('fLast').value=t.last||'';$('fTip').value=t.tip||'';
  ($('ic-'+(ICSET.has(t.icon)?t.icon:'auto'))||$('ic-auto')).checked=true;
  $('areas').innerHTML=[...new Set(hh.tasks.map(x=>x.area).filter(Boolean))].map(a=>'<option value="'+esc(a)+'">').join('');
  $('fDel').style.visibility=id?'visible':'hidden';$('dlg').showModal();
}
$('fCancel').onclick=()=>$('dlg').close();
$('f').addEventListener('submit',e=>{
  e.preventDefault();const name=$('fName').value.trim();if(!name)return;
  const v=(document.querySelector('#fIcon input:checked')||{}).value||'';
  const data={name:name.slice(0,80),area:$('fArea').value.trim().slice(0,30),n:Math.min(99,Math.max(1,parseInt($('fN').value)||1)),unit:$('fU').value,
    rule:$('fRd').checked?'d':'p',who:$('fWho').value,last:$('fLast').value||null,tip:$('fTip').value.trim().slice(0,300),icon:ICSET.has(v)?v:''};
  $('dlg').close();
  if(editId){if((hh.tasks.find(x=>x.id===editId)||{}).last!==data.last)data.prev=null;setLocal(hh.tasks,editId,data)}
  else hh.tasks.push({id:uid(),...data,prev:null});
  put();
});
$('fDel').onclick=()=>{const i=hh.tasks.findIndex(x=>x.id===editId);if(i<0)return;const t=hh.tasks[i];$('dlg').close();
  hh.tasks.splice(i,1);put();toast('„'+t.name+'“ gelöscht',()=>{hh.tasks.splice(i,0,t);put()})};

/* ---------- Bausteine ---------- */
const tipBtn=(key,name)=>'<button class="ibtn" data-act="tip" data-k="'+esc(key)+'" aria-expanded="'+openTips.has(key)+'" aria-label="Tipp zu '+esc(name)+'">'+hic('lightbulb')+'</button>';
function tipBox(def,own){const p=[];if(own)p.push('<b>Deine Notiz:</b> '+esc(own));if(def)p.push((own?'<br><b>Tipp:</b> ':'')+esc(def));
  return '<p class="tip">'+(p.join('')||'Noch kein Tipp. Eigene Notizen kannst du über „Bearbeiten“ hinzufügen.')+'</p>'}
function taskRow(t,opts={}){
  const doneToday=t.last===tday()&&('prev' in t)&&opts.tickable;
  const[wt,late]=doneToday?['erledigt · kommt wieder '+nextText(t,due(t)),false]:whenText(t);
  const tg=t.who&&pName(t.who)?'<span class="whotag">'+esc(pName(t.who))+'</span>':'';
  const ck=opts.tickable?'<button class="ck" role="checkbox" aria-checked="'+doneToday+'" aria-label="'+esc(t.name)+' abhaken" data-act="tick" data-id="'+esc(t.id)+'"><i></i></button>':'';
  const ed=opts.edit?'<button class="btn ghost sm" data-act="edit" data-id="'+esc(t.id)+'" aria-label="'+esc(t.name)+' bearbeiten">'+hic('pencil')+'<span class="lbl">Bearbeiten</span></button>':'';
  const snz=opts.tickable&&!doneToday?'<button class="ibtn" data-act="snz" data-id="'+esc(t.id)+'" aria-label="'+esc(t.name)+' vertagen" title="Vertagen">'+hic('calendar-clock')+'</button>':'';
  const nach=(opts.tickable&&!doneToday)||opts.edit?'<button class="ibtn" data-act="nach" data-id="'+esc(t.id)+'" aria-label="'+esc(t.name)+' nachtragen" title="Nachtragen: an einem früheren Tag erledigt">'+hic('history')+'</button>':'';
  const now=opts.edit&&!isDue(t)?'<button class="btn ghost sm" data-act="tick" data-id="'+esc(t.id)+'">'+hic('check')+'<span class="lbl">Jetzt erledigt</span></button>':'';
  return '<li class="trow'+(doneToday?' done':'')+'">'+ck+'<span class="ico c'+areaCol(t.area||'Sonstiges')+'">'+hic(iconFor(t))+'</span><span class="txt"><span class="nm">'+esc(t.name)+tg+'</span><span class="meta">'+esc(every(t))+(opts.area&&t.area?' · <span class="pill c'+areaCol(t.area)+'">'+esc(t.area)+'</span>':'')+' · <span class="'+(late?'late':'')+'">'+esc(wt)+'</span></span>'+(openTips.has('t'+t.id)?tipBox(tipFor(t.name),t.tip):'')+'</span>'+now+ed+nach+snz+(opts.notip?'':tipBtn('t'+t.id,t.name))+'</li>';
}
function weekDots(r){const m=monday(today()),set=new Set(r.days||[]),td=tday();
  return '<span class="dots" aria-hidden="true">'+[0,1,2,3,4,5,6].map(i=>{const d=ymd(addD(m,i));return '<s class="'+(set.has(d)?'on ':'')+(forDay(r,(i+1)%7)?'':'x ')+(d===td?'td':'')+'"></s>'}).join('')+'</span>'}
/* Wochenstatus eines Routine-Punkts: feste Tage dürfen innerhalb der Woche verschoben werden */
function wk(r){
  const m=monday(today()),ti=(today().getDay()+6)%7,set=new Set(r.days||[]);
  const dates=[0,1,2,3,4,5,6].map(i=>ymd(addD(m,i)));
  const fixed=Array.isArray(r.wd)&&r.wd.length>0;
  const sched=[0,1,2,3,4,5,6].filter(i=>forDay(r,(i+1)%7));
  const doneIdx=[0,1,2,3,4,5,6].filter(i=>i<=ti&&set.has(dates[i]));
  return{fixed,needed:sched.filter(i=>i<=ti).length,total:sched.length,done:doneIdx.length,today:set.has(dates[ti]),schedToday:sched.includes(ti),
    lateDays:sched.filter(i=>i<ti).map(i=>WD[(i+1)%7]),laterDays:sched.filter(i=>i>ti).map(i=>WD[(i+1)%7]),otherDays:doneIdx.filter(i=>i!==ti).map(i=>WD[(i+1)%7])};
}
const rDone=(r,k)=>k.today||(k.fixed&&k.schedToday&&k.done>=k.needed);
const rSnz=r=>r.snooze===tday();
const rCol=r=>hh.routines.indexOf(r)%8;
function rRow(r,k,mode){
  const on=mode==='main'?rDone(r,k):k.today;let meta='';
  if(mode==='late')meta='war am '+k.lateDays.join(', ')+' dran';
  else if(mode==='early')meta='geplant am '+k.laterDays.join(', ');
  else if(on&&!k.today&&k.otherDays.length)meta='schon am '+k.otherDays.join(', ')+' erledigt';
  else if(k.fixed)meta='nur '+wdText(r);
  return '<li class="trow'+(on?' done':'')+'"><button class="ck" role="checkbox" aria-checked="'+on+'" aria-label="'+esc(r.name)+'" data-act="rtick" data-id="'+esc(r.id)+'"><i></i></button><span class="ico c'+rCol(r)+'">'+hic(match(NAME_IC,r.name,'sparkles'))+'</span><span class="txt"><span class="nm">'+esc(r.name)+'</span><span class="meta rmeta">'+weekDots(r)+esc(meta)+'</span>'+(openTips.has('r'+r.id)?tipBox(tipFor(r.name),'')+(on?'':'<button class="btn ghost sm" data-act="rsnz" data-id="'+esc(r.id)+'">'+hic('calendar-clock')+'Auf morgen vertagen</button>'):'')+'</span>'+tipBtn('r'+r.id,r.name)+'</li>';
}
function tipOfDay(){const all=GENERAL.map(g=>g[1]).concat(TIPS.map(t=>t[1])),d=today(),n=Math.floor(d/864e5)+d.getFullYear();
  return '<div class="tod"><b>'+hic('lightbulb')+'Tipp des Tages</b>'+esc(all[n%all.length])+'</div>'}
function routineBlock(compact){
  const dow=today().getDay(),tm=(dow+1)%7,ks=new Map(hh.routines.map(r=>[r.id,wk(r)]));
  const main=hh.routines.filter(r=>forDay(r,dow)&&!(rSnz(r)&&!rDone(r,ks.get(r.id))));
  const late=hh.routines.filter(r=>{const k=ks.get(r.id);return k.fixed&&!k.schedToday&&k.done<k.needed&&!rSnz(r)});
  const later=hh.routines.filter(r=>rSnz(r)&&!ks.get(r.id).today);
  const early=hh.routines.filter(r=>{const k=ks.get(r.id);return k.fixed&&!k.schedToday&&k.laterDays.length&&(k.today?k.done>k.needed:k.done>=k.needed)});
  const list=main.map(r=>rRow(r,ks.get(r.id),'main')).join('');
  const tmr=hh.routines.filter(r=>r.wd&&r.wd.length&&r.wd.includes(tm)).map(r=>r.name);
  return (compact?'':'<h2>'+hic('moon')+'Routine am '+DLN[dow]+'</h2><p class="sub">Kleine Schritte, ca. 10 Minuten. Feste Tage darfst du innerhalb der Woche verschieben: Nachholen und Vorziehen zählt mit.</p>')+
    (list?'<ul class="tl">'+list+'</ul>':'<p class="sub">Heute steht keine Routine an.</p>')+
    (late.length?'<h3 class="area">'+hic('history')+'Nachholen</h3><ul class="tl">'+late.map(r=>rRow(r,ks.get(r.id),'late')).join('')+'</ul>':'')+
    (early.length?'<details class="early"><summary>'+hic('fast-forward')+'Vorziehen – noch diese Woche ('+early.length+')</summary><ul class="tl">'+early.map(r=>rRow(r,ks.get(r.id),'early')).join('')+'</ul></details>':'')+
    (later.length?'<p class="later">Auf morgen vertagt: '+later.map(r=>esc(r.name)+' <button data-act="runsnz" data-id="'+esc(r.id)+'">zurückholen</button>').join(' · ')+'</p>':'')+
    (compact?'':(tmr.length?'<p class="tmr">Morgen ('+WD[tm]+') zusätzlich: '+tmr.map(esc).join(' · ')+'</p>':'')+tipOfDay());
}
function whoChips(){
  const o=[['all','Alle'],...people().map(p=>[p.id,p.name])];
  return '<div class="filters" role="group" aria-label="Für wen">'+o.map(([k,l])=>'<button class="fchip" data-act="who" data-k="'+esc(k)+'" aria-pressed="'+(who()===k)+'">'+esc(l)+'</button>').join('')+'</div>';
}
function emptyState(){
  return '<div class="hempty"><h2>Noch keine Aufgaben</h2><p>Starte mit einem Vorschlag: 19 typische Haushaltsaufgaben mit sinnvollem Rhythmus und eine 4-Punkte-Abendroutine. Alles lässt sich danach ändern oder löschen.</p>'+
   '<div class="row" style="justify-content:center"><button class="btn primary" data-act="seed">'+hic('wand-sparkles')+'Vorschläge übernehmen</button><button class="btn" data-act="new">'+hic('plus')+'Selbst anlegen</button></div></div>';
}
function openToday(){const td=tday(),mt=hh.tasks.filter(mine);
  return{open:mt.filter(t=>isDue(t)&&t.last!==td).sort((a,b)=>due(a)-due(b)),done:mt.filter(t=>t.last===td&&('prev' in t))}}

/* ---------- Ansichten ---------- */
/* Für die Heute-Seite: fällige Aufgaben + Routine, kompakt */
function heuteTeil(){
  if(!hh.tasks.length&&!hh.routines.length)return emptyState();
  const{open,done}=openToday();
  const dow=today().getDay();
  const ban=(dow===6||dow===0)&&hh.meta.review!==ymd(monday(today()))?'<div class="note"><span>Wochenende – Zeit für den kurzen Wochenrückblick.</span><button class="btn sm" data-act="go" data-v="woche">Rückblick öffnen</button></div>':'';
  return ban+'<h3 class="area" style="margin-top:4px">'+hic('list-todo')+'Aufgaben</h3>'+
    (open.length||done.length?'<ul class="tl">'+open.map(t=>taskRow(t,{tickable:1,area:1})).join('')+done.map(t=>taskRow(t,{tickable:1,area:1})).join('')+'</ul>':'<p class="sub">Alles erledigt. Nichts fällig.</p>')+
    '<h3 class="area">'+hic('moon')+'Routine</h3>'+routineBlock(true);
}
function weekOverview(){
  const dow=today().getDay(),daily=hh.routines.filter(r=>!r.wd||!r.wd.length).length;
  return '<ul class="rweek">'+ORDER.map(d=>{const sp=hh.routines.filter(r=>r.wd&&r.wd.includes(d));
    return '<li class="'+(d===dow?'now':'')+'"><b>'+WD[d]+'</b><span class="pls">'+sp.map(r=>'<span class="pill c'+rCol(r)+'">'+esc(r.name)+'</span>').join('')+(daily?'<span class="sub" style="margin:0">'+(sp.length?'+ ':'')+daily+' tägliche</span>':'')+(!sp.length&&!daily?'<span class="sub" style="margin:0">frei</span>':'')+'</span></li>'}).join('')+'</ul>';
}
function ideas(){
  const have=new Set(hh.routines.map(r=>String(r.name).toLowerCase()));
  const l=IDEAS.map((n,i)=>[n,i]).filter(([n])=>!have.has(n.toLowerCase()));
  return l.length?'<h3 class="area">'+hic('lightbulb')+'Ideen zum Antippen</h3><p class="sub">Die Idee kommt auf den Tag, der oben neben „Hinzufügen“ gewählt ist.</p><div class="filters">'+l.map(([n,i])=>'<button class="fchip" data-act="ridea" data-i="'+i+'">+ '+esc(n)+'</button>').join('')+'</div>':'';
}
function vAufgaben(){
  const{open,done}=openToday();
  const soon=hh.tasks.filter(mine).filter(t=>!isDue(t)&&t.last!==tday()&&days(today(),due(t))<=7).sort((a,b)=>due(a)-due(b));
  const groups={};hh.tasks.filter(mine).forEach(t=>(groups[t.area||'Sonstiges']??=[]).push(t));
  const tl=Object.keys(groups).sort((a,b)=>a.localeCompare(b,'de')).map(k=>'<h3 class="area pill c'+areaCol(k)+'">'+hic(areaIcon(k))+esc(k)+'</h3><ul class="tl">'+groups[k].sort((a,b)=>due(a)-due(b)).map(t=>taskRow(t,{edit:1})).join('')+'</ul>').join('');
  const rl=hh.routines.map(r=>'<li class="trow"><span class="ico c'+rCol(r)+'">'+hic(match(NAME_IC,r.name,'sparkles'))+'</span><span class="txt"><span class="nm">'+esc(r.name)+'</span><span class="wdays c'+rCol(r)+'" role="group" aria-label="Wochentage für '+esc(r.name)+'">'+ORDER.map(d=>'<button data-act="rwd" data-id="'+esc(r.id)+'" data-d="'+d+'" aria-pressed="'+(Array.isArray(r.wd)&&r.wd.includes(d))+'" aria-label="'+DLN[d]+'">'+WD[d]+'</button>').join('')+(r.wd&&r.wd.length?'':'<small>täglich</small>')+'</span></span><button class="ibtn" aria-label="'+esc(r.name)+' entfernen" data-act="rdel" data-id="'+esc(r.id)+'">'+hic('trash-2')+'</button></li>').join('');
  if(!hh.tasks.length&&!hh.routines.length)return emptyState();
  return '<div class="spread" style="margin-bottom:14px">'+whoChips()+'<button class="btn primary" data-act="new">'+hic('plus')+'Aufgabe</button></div>'+
   '<div class="cols"><div>'+
   '<section class="hsec"><h2>'+hic('list-todo')+'Jetzt dran</h2><p class="sub">Erledigtes verschwindet bis zum nächsten Termin.</p>'+(open.length||done.length?'<ul class="tl">'+open.map(t=>taskRow(t,{tickable:1,area:1})).join('')+done.map(t=>taskRow(t,{tickable:1,area:1})).join('')+'</ul>':'<p class="sub">Alles erledigt. Nichts fällig.</p>')+'</section>'+
   (soon.length?'<section class="hsec"><h2>'+hic('clock')+'In den nächsten 7 Tagen</h2><ul class="tl">'+soon.map(t=>taskRow(t,{area:1})).join('')+'</ul></section>':'')+
   '<section class="hsec"><h2>'+hic('repeat')+'Alle wiederkehrenden Aufgaben</h2><p class="sub">Sortiert nach nächstem Termin. „Jetzt erledigt“ hakt auch vorzeitig ab.</p>'+(tl||'<p class="sub">Noch keine Aufgaben.</p>')+'</section></div>'+
   '<div><section class="hpanel">'+routineBlock(false)+'</section>'+
   '<section class="hpanel"><h2>'+hic('moon')+'Routine-Wochenplan</h2><p class="sub">Ohne markierten Tag gilt ein Punkt täglich.</p>'+weekOverview()+
   (hh.routines.some(r=>r.wd&&r.wd.length)?'':'<button class="btn" data-act="wpreset" style="margin:4px 0 8px">'+hic('wand-sparkles')+'Wochenplan-Vorschlag übernehmen</button>')+'<ul class="tl">'+rl+'</ul>'+
   '<div class="addr"><input id="rNew" maxlength="80" placeholder="Neuer Routine-Punkt" aria-label="Neuer Routine-Punkt"><select id="rDay" aria-label="Wann">'+[['','täglich']].concat(ORDER.map(d=>[String(d),DLN[d]])).map(([v,l])=>'<option value="'+v+'"'+(v===rday?' selected':'')+'>'+l+'</option>').join('')+'</select><button class="btn" data-act="radd">'+hic('plus')+'Hinzufügen</button></div>'+ideas()+'</section>'+
   '<section class="hpanel"><h2>'+hic('lightbulb')+'Putz-Grundregeln</h2><ul class="rules">'+GENERAL.map(([i,t])=>'<li>'+hic(i)+'<span>'+esc(t)+'</span></li>').join('')+'</ul></section></div></div>';
}
function vRueckblick(){
  const m=monday(today()),td=today(),sun=addD(m,6),nm=addD(m,7),ns=addD(m,13);
  const wd=[0,1,2,3,4,5,6].map(i=>addD(m,i)),elapsed=Math.min(7,days(m,td)+1);
  const doneW=hh.tasks.filter(t=>t.last&&parse(t.last)>=m&&parse(t.last)<=sun);
  let hit=0,poss=0;hh.routines.forEach(r=>{const k=wk(r);if(k.fixed){const h=Math.min(k.done,k.total);hit+=h;poss+=Math.max(k.needed,h)}else{const s=new Set(r.days||[]);wd.slice(0,elapsed).forEach(d=>{poss++;if(s.has(ymd(d)))hit++})}});
  const pct=poss?Math.round(hit/poss*100):0;
  const open=hh.tasks.filter(t=>isDue(t)&&t.last!==tday()).sort((a,b)=>due(a)-due(b));
  const next=hh.tasks.filter(t=>{const d=due(t);return d>td&&d>=nm&&d<=ns}).sort((a,b)=>due(a)-due(b));
  const eom=new Date(td.getFullYear(),td.getMonth()+1,0);
  const month=hh.tasks.filter(t=>{const d=due(t);return d>td&&d<=eom&&!(d>=nm&&d<=ns)}).sort((a,b)=>due(a)-due(b));
  const off=Math.max(0,Math.min(4,ui.hrw||0)),gm=addD(m,-7*off),gd=[0,1,2,3,4,5,6].map(i=>addD(gm,i));
  const grid=hh.routines.length?'<div class="scroll"><table class="rt"><thead><tr><th>Routine</th>'+gd.map(d=>'<th>'+WD[d.getDay()]+'<small style="display:block;font-weight:400">'+d.getDate()+'.</small></th>').join('')+'</tr></thead><tbody>'+
    hh.routines.map(r=>{const s=new Set(r.days||[]);return '<tr class="c'+rCol(r)+'"><td><span class="dot"></span>'+esc(r.name)+'</td>'+gd.map(d=>{const on=s.has(ymd(d)),sch=forDay(r,d.getDay()),mk='<span class="m'+(on?' on':sch?'':' x')+'"></span>';
      return '<td>'+(d<=td?'<button class="cellb" data-act="rcell" data-id="'+esc(r.id)+'" data-d="'+ymd(d)+'" aria-pressed="'+on+'" aria-label="'+esc(r.name)+', '+DLN[d.getDay()]+': '+(on?'erledigt':'offen')+'">'+mk+'</button>':mk)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>':'';
  const lst=(a,empty)=>a.length?'<ul class="tl">'+a.map(t=>taskRow(t,{area:1})).join('')+'</ul>':'<p class="sub">'+empty+'</p>';
  const reviewed=hh.meta.review===ymd(m);
  return '<h2>Woche vom '+m.getDate()+'. '+MN[m.getMonth()]+' bis '+sun.getDate()+'. '+MN[sun.getMonth()]+'</h2><p class="sub">Fünf Minuten: Was lief, was ist offen, was kommt.</p>'+
   '<div class="summary"><div class="stat"><span class="eyebrow">Erledigt</span><b>'+doneW.length+'</b><span class="small muted">Aufgaben diese Woche</span></div><div class="stat"><span class="eyebrow">Routine</span><b>'+pct+' %</b><div class="prog"><i style="width:'+pct+'%"></i></div></div><div class="stat'+(open.length?' bad':'')+'"><span class="eyebrow">Offen</span><b>'+open.length+'</b><span class="small muted">Aufgaben</span></div></div>'+
   '<section class="hpanel" style="margin-top:14px"><div class="spread"><h2>'+hic('moon')+'Routine '+(off?(off===1?'letzte Woche':'vor '+off+' Wochen'):'diese Woche')+'</h2><span class="row" style="gap:4px"><button class="btn sm" data-act="rwk" data-o="'+(off+1)+'"'+(off>=4?' disabled':'')+'>← Vorwoche</button>'+(off?'<button class="btn sm" data-act="rwk" data-o="'+(off-1)+'">Später →</button>':'')+'</span></div><p class="sub">Tippe auf einen Tag, um nachzutragen oder zu korrigieren. – = nicht geplant.</p>'+(grid||'<p class="sub">Keine Routine angelegt.</p>')+'</section>'+
   '<div class="cols"><div><section class="hsec"><h2>'+hic('circle-alert')+'Noch offen</h2>'+lst(open,'Nichts offen. Stark.')+'</section><section class="hsec"><h2>'+hic('calendar-days')+'Nächste Woche</h2>'+lst(next,'Nächste Woche ist nichts geplant.')+'</section>'+
   '<section class="hsec"><h2>'+hic('calendar')+'Rest des Monats</h2>'+lst(month,'Im '+MN[td.getMonth()]+' steht sonst nichts mehr an.')+'</section></div>'+
   '<div><section class="hpanel"><h2>'+hic('target')+'Vorsatz für nächste Woche</h2><p class="sub">Ein Satz reicht, z. B. „Wäsche schon Mittwoch“.</p><textarea id="wNote" maxlength="400" rows="3" style="width:100%">'+esc(hh.meta.note||'')+'</textarea>'+
   '<div class="dacts" style="margin-top:10px"><span class="sub" style="margin:0">'+(reviewed?'Rückblick für diese Woche erledigt.':'')+'</span><button class="btn primary" data-act="review">'+(reviewed?'Vorsatz speichern':'Rückblick abschließen')+'</button></div></section></div></div>';
}
function view(){
  const sub=ui.ahv==='woche'?'woche':'plan';
  return '<div class="stack"><div class="spread"><div><div class="eyebrow">'+hic('house')+'Haushalt</div><h2>'+(sub==='woche'?'Wochenrückblick':'Aufgaben & Routine')+'</h2></div>'+
    '<div class="filters" role="group" aria-label="Ansicht"><button class="fchip" data-act="go" data-v="plan" aria-pressed="'+(sub==='plan')+'">Aufgaben & Routine</button><button class="fchip" data-act="go" data-v="woche" aria-pressed="'+(sub==='woche')+'">Wochenrückblick</button></div></div>'+
    (sub==='woche'?vRueckblick():vAufgaben())+'</div>';
}
/* Für die Wochenübersicht: was ist an einem Datum dran? */
function onDate(d){
  const td=today(),isToday=d.getTime()===td.getTime();
  const tasks=hh.tasks.filter(mine).filter(t=>{const du=due(t);if(isToday)return du<=td&&t.last!==tday()||t.last===tday();return d>td&&du.getTime()===d.getTime()});
  const routines=hh.routines.filter(r=>r.wd&&r.wd.length&&r.wd.includes(d.getDay()));
  return{tasks,routines,daily:hh.routines.filter(r=>!r.wd||!r.wd.length).length};
}
function kpis(){
  const due_=hh.tasks.filter(t=>mine(t)&&isDue(t)&&t.last!==tday()).length;
  const l=hh.routines.filter(r=>forDay(r,today().getDay())&&!(rSnz(r)&&!rDone(r,wk(r))));
  return{due:due_,rt:l.length?l.filter(r=>rDone(r,wk(r))).length+'/'+l.length:'–'};
}
function csv(){
  return csvText([['Aufgabe','Bereich','Rhythmus','Regel','Wer','Zuletzt erledigt','Nächster Termin','Notiz'],
    ...hh.tasks.map(t=>[t.name,t.area||'',every(t),t.rule==='d'?'ab Erledigungstag':'nächster Zeitraum',pName(t.who),t.last||'',ymd(due(t)),t.tip||''])]);
}
/* Import aus dem alten Haushaltsplan: Personen 'a'/'b' werden den ersten beiden Haushaltspersonen zugeordnet */
function importOld(d){
  const map={a:people()[0]&&people()[0].id,b:people()[1]&&people()[1].id};
  const rename=(i,n)=>{const p=people()[i];if(p&&n&&!/^(Ich|Partner)$/.test(n)&&/^Person \d+$/.test(p.name))p.name=String(n).slice(0,30)};
  if(d.meta){rename(0,d.meta.a);rename(1,d.meta.b)}
  hh.tasks=(d.tasks||[]).filter(t=>t&&t.name).map(t=>({...t,id:t.id||uid(),who:t.who==='a'||t.who==='b'?(map[t.who]||''):''}));
  hh.routines=(d.routines||[]).filter(r=>r&&r.name).map(r=>({...r,id:r.id||uid()})).sort((a,b)=>(a.order||0)-(b.order||0));
  hh.meta={...hh.meta,review:(d.meta&&d.meta.review)||'',note:(d.meta&&d.meta.note)||''};
  return hh.tasks.length+hh.routines.length;
}

/* ---------- Ereignisse ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const id=b.dataset.id;
  switch(b.dataset.act){
    case'tick':tick(id);break;case'rtick':rtick(id);break;case'edit':openForm(id);break;case'new':openForm();break;
    case'seed':seed();break;case'radd':addRoutine();break;
    case'rcell':{const dt=b.dataset.d;if(/^\d{4}-\d\d-\d\d$/.test(dt)&&dt<=tday())rtick(id,dt);break}
    case'snz':openSnooze(id);break;case'nach':openNach(id);break;case'rwk':ui.hrw=+b.dataset.o||0;render();break;case'rsnz':rSnooze(id);break;case'runsnz':rSnooze(id,true);break;
    case'tip':{const k=b.dataset.k;openTips.has(k)?openTips.delete(k):openTips.add(k);render();break}
    case'rwd':{const r=hh.routines.find(x=>x.id===id);if(!r)break;const d=+b.dataset.d;let a=Array.isArray(r.wd)?[...r.wd]:[];a=a.includes(d)?a.filter(x=>x!==d):[...a,d];if(a.length===7)a=[];a.sort();setLocal(hh.routines,id,{wd:a});put();break}
    case'wpreset':{const have=new Set(hh.routines.map(r=>String(r.name).toLowerCase()));let o=maxOrder();
      WEEK_PRESET.forEach(([n,wd])=>{if(!have.has(n.toLowerCase()))hh.routines.push({id:uid(),name:n,order:++o,days:[],wd})});put();toast('Wochenplan übernommen – Tage kannst du je Punkt anpassen');break}
    case'ridea':{const n=IDEAS[+b.dataset.i];if(n){addRoutine(n);toast('„'+n+'“ zur Routine hinzugefügt')}break}
    case'rdel':delRoutine(id);break;
    case'go':ui.tab='haushalt';ui.ahv=b.dataset.v;render();scrollTo(0,0);break;
    case'who':hh.meta.who=b.dataset.k;put();break;
    case'review':{hh.meta.review=ymd(monday(today()));hh.meta.note=($('wNote')||{value:''}).value.slice(0,400);put();toast('Wochenrückblick gespeichert');break}
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='rNew'){e.preventDefault();addRoutine()}});
document.addEventListener('change',e=>{if(e.target.id==='rDay')rday=e.target.value});
document.addEventListener('input',e=>{if(e.target.id==='wNote'){hh.meta.note=e.target.value.slice(0,400);save()}});

return{heuteTeil,view,onDate,kpis,csv,importOld,taskRow,hic,areaCol,rCol,iconFor,match,NAME_IC,openToday,routineBlock};
})();
