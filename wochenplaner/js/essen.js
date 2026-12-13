/* Essen – Logik: Verträglichkeit, Portionen, Vorrat, Einkaufsliste, Erkennen von Mengen (aus „Wochentisch“). */
function defaultLoc(name){const i=info(name);if(state&&state.customIng&&state.customIng[name]&&state.customIng[name].loc)return state.customIng[name].loc;
  if(/\(TK\)/.test(name))return"tk";if(/\(Dose\)/.test(name)||name==="Haferdrink")return"schrank";
  if(i.cat==="gem")return KUEHL_GEM.has(name)?"kuehl":"raum";
  if(i.cat==="mil"||i.cat==="fle"||i.cat==="fer")return"kuehl";
  return"schrank"}
function locOf(p){return p.loc||defaultLoc(p.name)}
function foodIcon(name,small){const f=FOOD[name],c=f?f[1]:CAT_COL[info(name).cat]||"#8A968E";
  return`<span class="fi${small?" s":""}" style="--c:${c}" aria-hidden="true"><svg class="ic"><use href="#${f?"f-"+f[0]:"i-"+(CAT_IC[info(name).cat]||"tag")}"/></svg></span>`}

/* Teller-Illustration aus den Zutaten (deterministisch je Rezept) */
function hashS(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LIQ=new Set(["Milch","Sahne","Kokosmilch","Gemüsebrühe","Haferdrink","Olivenöl","Rapsöl","Salz","Sojasauce","Balsamico","Tomatenmark","Honig","Ahornsirup","Kurkuma","Zimt","Zucker","Dinkelmehl"]);
function fcol(n){return FC[n]||(FOOD[n]?FOOD[n][1]:"#C9B48E")}
function kindOf(n){const k=FOOD[n]?FOOD[n][0]:"";return({bowl:"dots",beans:"dots",pasta:"pasta",meat:"chunk",fish:"chunk",leaf:"leaf",cuke:"slice",carrot:"coin",cheese:"cube",butter:"cube",egg:"egg",bread:"bread",jar:"dollop",can:"dollop",nut:"nut",berries:"berry"})[k]||"round"}
function weightOf(e){const u=ingUnit(e);if(u==="g"||u==="ml")return e[1];return e[1]*(W[e[0]]||60)}
function shapeSVG(kind,x,y,c,R,herb){
  const rot=Math.round(R()*360),f=n=>n.toFixed(1);
  switch(kind){
    case"dots":{let s="";for(let i=0;i<9;i++){const a=R()*6.283,d=R()*13;s+=`<ellipse cx="${f(x+Math.cos(a)*d)}" cy="${f(y+Math.sin(a)*d)}" rx="2.6" ry="1.8" transform="rotate(${Math.round(R()*180)} ${f(x+Math.cos(a)*d)} ${f(y+Math.sin(a)*d)})" fill="${c}"/>`}return s}
    case"pasta":return`<path d="M${f(x-13)} ${f(y)} q 4.5 -7 9 0 t 9 0 t 9 0" transform="rotate(${rot} ${f(x)} ${f(y)})" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`;
    case"chunk":return`<rect x="${f(x-9)}" y="${f(y-6)}" width="18" height="12" rx="5" transform="rotate(${rot} ${f(x)} ${f(y)})" fill="${c}" stroke="rgb(0 0 0 / .12)"/>`;
    case"leaf":return`<g transform="rotate(${rot} ${f(x)} ${f(y)})"><ellipse cx="${f(x)}" cy="${f(y)}" rx="${herb?5.5:10}" ry="${herb?2.6:4.8}" fill="${c}"/><path d="M${f(x-(herb?4:8))} ${f(y)}h${herb?8:16}" stroke="rgb(255 255 255 / .35)" stroke-width=".9"/></g>`;
    case"slice":return`<circle cx="${f(x)}" cy="${f(y)}" r="8" fill="${c}"/><circle cx="${f(x)}" cy="${f(y)}" r="5.6" fill="rgb(255 255 240 / .6)"/>`;
    case"coin":return`<circle cx="${f(x)}" cy="${f(y)}" r="5.6" fill="${c}"/><circle cx="${f(x)}" cy="${f(y)}" r="2" fill="rgb(255 255 255 / .3)"/>`;
    case"cube":return`<rect x="${f(x-5.5)}" y="${f(y-5.5)}" width="11" height="11" rx="2" transform="rotate(${rot} ${f(x)} ${f(y)})" fill="${c}" stroke="rgb(0 0 0 / .1)"/>`;
    case"egg":return`<circle cx="${f(x)}" cy="${f(y)}" r="11" fill="#FBF7EC" stroke="rgb(0 0 0 / .08)"/><circle cx="${f(x+1.5)}" cy="${f(y-1)}" r="4.6" fill="#F2B632"/>`;
    case"bread":return`<path d="M${f(x-9)} ${f(y+8)}v-10a5 5 0 0 1 3-8h12a5 5 0 0 1 3 8v10z" transform="rotate(${rot%40-20} ${f(x)} ${f(y)})" fill="${c}" stroke="rgb(0 0 0 / .12)"/><path d="M${f(x-6)} ${f(y+5)}v-7a3 3 0 0 1 2-5h8a3 3 0 0 1 2 5v7z" transform="rotate(${rot%40-20} ${f(x)} ${f(y)})" fill="rgb(255 245 220 / .55)"/>`;
    case"dollop":return`<circle cx="${f(x)}" cy="${f(y)}" r="12" fill="${c}"/><circle cx="${f(x-3.5)}" cy="${f(y-3.5)}" r="3.5" fill="rgb(255 255 255 / .35)"/>`;
    case"nut":return`<ellipse cx="${f(x)}" cy="${f(y)}" rx="4.6" ry="3" transform="rotate(${rot} ${f(x)} ${f(y)})" fill="${c}"/>`;
    case"berry":return`<circle cx="${f(x)}" cy="${f(y)}" r="4.6" fill="${c}"/><circle cx="${f(x-1.4)}" cy="${f(y-1.4)}" r="1.2" fill="rgb(255 255 255 / .45)"/>`;
    default:return`<circle cx="${f(x)}" cy="${f(y)}" r="7.5" fill="${c}"/><circle cx="${f(x-2.5)}" cy="${f(y-2.5)}" r="2.2" fill="rgb(255 255 255 / .3)"/>`}}
function dishSVG(r,thumb){
  const R=rng(hashS(r.id+r.name)),cx=160,cy=90;
  const solids=r.ingr.filter(e=>!LIQ.has(e[0])).sort((a,b)=>weightOf(b)-weightOf(a));
  const herbs=solids.filter(e=>["Petersilie","Basilikum","Schnittlauch"].includes(e[0]));
  const main=solids.filter(e=>!herbs.includes(e)).slice(0,5);
  const bowl=/suppe|curry|eintopf|brei|porridge|bowl|quark|risotto|smoothie/i.test(r.name);
  const vb=thumb?"72 2 176 176":"0 0 320 180";
  let s=`<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration: ${esc(r.name)}"><rect x="0" y="0" width="320" height="180" fill="var(--table)"/>`;
  if(!thumb){
    for(let i=-2;i<12;i++)s+=`<path d="M${i*34} 0 l-60 180" stroke="var(--line)" stroke-width="1" opacity=".35"/>`;
    s+=`<rect x="236" y="22" width="70" height="136" rx="6" fill="var(--plate)" opacity=".55"/><g stroke="var(--muted)" stroke-width="3" stroke-linecap="round" opacity=".55" fill="none"><path d="M262 50v100M256 36v18a6 6 0 0 0 12 0V36M262 36v14"/><path d="M286 150V40c6 4 8 20 8 34h-8"/></g>`}
  s+=`<circle cx="${cx}" cy="${cy+3}" r="84" fill="rgb(0 0 0 / .07)"/><circle cx="${cx}" cy="${cy}" r="84" fill="var(--plate)" stroke="var(--line)"/><circle cx="${cx}" cy="${cy}" r="66" fill="none" stroke="var(--line)" opacity=".7"/>`;
  if(bowl){
    const base=main[0]?fcol(main[0][0]):"#E6C27A";
    s+=`<circle cx="${cx}" cy="${cy}" r="60" fill="${base}"/><circle cx="${cx}" cy="${cy}" r="60" fill="none" stroke="rgb(0 0 0 / .1)" stroke-width="3"/><path d="M${cx-34} ${cy-30} q 20 -14 44 -4" stroke="rgb(255 255 255 / .35)" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    main.slice(1).forEach(e=>{const k=kindOf(e[0]),c=fcol(e[0]);const n=k==="dots"?2:3;
      for(let j=0;j<n;j++){const a=R()*6.283,d=8+R()*34;s+=shapeSVG(k==="dollop"?"dollop":k,cx+Math.cos(a)*d,cy+Math.sin(a)*d,c,R)}});
  }else{
    const sauce=r.ingr.find(e=>["Tomaten","Sahne","Kokosmilch","Tomatenmark"].includes(e[0]));
    if(sauce)s+=`<circle cx="${cx}" cy="${cy}" r="50" fill="${fcol(sauce[0])}" opacity=".45"/>`;
    const n=main.length||1,a0=R()*6.283;
    main.forEach((e,i)=>{const k=kindOf(e[0]),c=fcol(e[0]),mid=a0+i*6.283/n,spread=n===1?3.14:3.14/n*.85;
      const cnt={dots:4,pasta:9,chunk:5,leaf:6,slice:6,coin:7,cube:6,egg:Math.min(3,Math.round(e[1]/2)||1),bread:2,dollop:1,nut:8,berry:9,round:5}[k]||5;
      for(let j=0;j<cnt;j++){const a=mid+(R()*2-1)*spread,d=(n===1?6:18)+R()*(n===1?44:36);s+=shapeSVG(k,cx+Math.cos(a)*d,cy+Math.sin(a)*d,c,R)}})}
  herbs.forEach(e=>{for(let j=0;j<7;j++){const a=R()*6.283,d=R()*50;s+=shapeSVG("leaf",cx+Math.cos(a)*d,cy+Math.sin(a)*d,fcol(e[0]),R,true)}});
  return s+`</svg>`}
function recipeImg(r,thumb){return dishSVG(r,thumb)}

/* ---------- Wochen ---------- */
const WEEK_KEYS=["plan","cooked","leftover","away","dismissed","checked"];
function emptyPlan(){const p={};for(let d=0;d<7;d++)p[d]={f:null,m:null,a:null};return p}
function blankWeek(){return{plan:emptyPlan(),cooked:{},leftover:{},away:{},dismissed:{},checked:{}}}
function switchWeek(to,s){s=s||state;if(to===s.weekStart)return;s.weeks=s.weeks||{};
  const cur={};WEEK_KEYS.forEach(k=>cur[k]=s[k]);
  if(Object.values(cur.plan||{}).some(d=>Object.values(d).some(Boolean))||Object.keys(cur.away||{}).length)s.weeks[s.weekStart]=cur;else delete s.weeks[s.weekStart];
  const w=s.weeks[to]||blankWeek();delete s.weeks[to];WEEK_KEYS.forEach(k=>s[k]=w[k]||blankWeek()[k]);s.weekStart=to}
function weekOffset(){return Math.round((parseIso(state.weekStart)-mondayOf(new Date()))/(7*864e5))}
function weekLabel(o){o=o??weekOffset();return o===0?"Diese Woche":o===1?"Nächste Woche":o>1?"In "+o+" Wochen":"Vergangene Woche"}

function defaultState(){
  const today=new Date();
  const plus=n=>{const x=new Date(today);x.setDate(x.getDate()+n);return iso(x)};
  return{v:1,example:true,
    settings:{leftoverDefault:true},
    household:[{id:uid(),name:"Person 1",kcal:1900,meals:{f:true,m:true,a:true},hist:{on:false,max:1},avoid:{}},{id:uid(),name:"Person 2",kcal:2500,meals:{f:true,m:false,a:true},hist:{on:false,max:1},avoid:{}}],
    pantry:[["Reis",1000],["Nudeln",500],["Haferflocken",500],["Hirse",500],["Kartoffeln",2000],["Zwiebel",4],["Karotte",6],["Zucchini",2,plus(4)],
      ["Kürbis",1200,plus(9)],["Olivenöl",500],["Rapsöl",500],["Butter",250,plus(20)],["Milch",1000,plus(5)],["Ei",6,plus(12)],["Quark",250,plus(3)],
      ["Hähnchenbrust",300,plus(1)],["Gemüsebrühe",1000],["Apfel",4]]
      .map(([n,q,m])=>({id:uid(),name:n,qty:q,unit:ING_BY[n].unit,mhd:m||""})),
    extras:[],checked:{},recipes:[],leftover:{},customIng:{},dismissed:{},overrides:{},histOv:{},tolerated:{},away:{},weeks:{},
    weekStart:iso(mondayOf(today)),plan:emptyPlan(),cooked:{}};
}

/* ---------- Helfer ---------- */
function info(name){if(ING_BY[name]){const ov=state&&state.histOv&&state.histOv[name];return ov!=null&&ov!==""?{...ING_BY[name],hist:+ov,ov:true}:ING_BY[name]}
  const c=state&&state.customIng&&state.customIng[name];
  if(c)return{name,unit:c.unit||"Stk",cat:c.cat||"son",hist:c.hist==null||c.hist===""?null:+c.hist,flags:c.flags||[],al:[],kc:c.kc,custom:true,est:!!c.est};
  return{name,unit:"Stk",cat:"son",hist:null,flags:[],al:[],kc:undefined}}
function isKnown(name){return!!ING_BY[name]||!!(state.customIng&&state.customIng[name])}
function classifyHtml(name,idp){
  if(ING_BY[name])return"";
  const c=state.customIng[name]||{},id=idp+"-"+hashS(name);
  return`<span class="cls"><select data-c="cing" data-n="${esc(name)}" data-k="cat" id="cc-${id}" aria-label="Kategorie von ${esc(name)}">${Object.entries(CATS).map(([k,l])=>`<option value="${k}"${(c.cat||"son")===k?" selected":""}>${l}</option>`).join("")}</select>
   <select data-c="cing" data-n="${esc(name)}" data-k="hist" id="ch-${id}" aria-label="Histamin von ${esc(name)}"><option value=""${c.hist==null||c.hist===""?" selected":""}>Histamin ?</option>${HIST_TXT.map((t,i)=>`<option value="${i}"${c.hist!==""&&c.hist!=null&&+c.hist===i?" selected":""}>${t}</option>`).join("")}</select><input class="subin" list="ingnames" data-c="cing" data-n="${esc(name)}" data-k="sub" id="cs-${id}" value="${esc(c.sub||"")}" placeholder="zählt als …" aria-label="${esc(name)} zählt als Ersatz für" title="Als Ersatz für ein bekanntes Lebensmittel zählen, z. B. Bergkäse → Gouda">${c.est?`<span class="chip">geschätzt</span>`:""}</span>`}
function allRecipes(){const o=state.overrides||{};return R.map(r=>o[r.id]?{...r,...o[r.id],edited:true}:r).concat(state.recipes||[])}
function recipe(id){return allRecipes().find(r=>r.id===id)}
function ingUnit(e){return e[2]||info(e[0]).unit}
function recipeHist(r){let m=-1,unk=false;r.ingr.forEach(e=>{const h=info(e[0]).hist;if(h==null)unk=true;else m=Math.max(m,h)});return{max:m<0?null:m,unk}}
function recipeFlags(r){const f=new Set();r.ingr.forEach(e=>info(e[0]).flags.forEach(x=>f.add(x)));return[...f]}
function histPeople(){return state.household.filter(p=>p.hist&&p.hist.on)}
function histOn(){return histPeople().length>0}
function anyAvoid(f){return state.household.some(p=>p.avoid&&p.avoid[f])}
function badFor(name,p,noHist){const i=info(name),h=p.hist||{};
  if(!noHist&&h.on&&h.max<2&&i.hist!=null&&i.hist>h.max)return true;
  return i.flags.some(f=>p.avoid&&p.avoid[f])}
function whoCant(name,people){return(people||state.household).filter(p=>badFor(name,p))}
function badIng(name,people){return whoCant(name,people).length>0}
function isTol(r){return!!(state.tolerated&&state.tolerated[r.id])}
function allowedFor(r,people){const t=isTol(r);return!r.ingr.some(e=>(people||state.household).some(p=>badFor(e[0],p,t)))}
function recipeBadge(r){if(isTol(r))return`<span class="hb h0" title="Von euch als gut verträglich markiert">vertragen</span>`;const hi=recipeHist(r);return histBadge(hi.max,hi.unk,true)}
function allowed(r){return allowedFor(r)}
function reasons(r,people){const out=[];
  (people||state.household).forEach(p=>{const bad=r.ingr.filter(e=>badFor(e[0],p,isTol(r))).map(e=>e[0]);if(bad.length)out.push(p.name+": "+bad.join(", "))});
  return out}
function cantChip(name,people){const w=whoCant(name,people);return w.length?`<span class="chip bad">nicht für ${esc(w.map(p=>p.name).join(", "))}</span>`:""}
function slotPeople(d,m){const s=new Set(planEaters(m,d));if(m==="a"&&d<6&&state.leftover[d+1])planEaters("m",d+1).forEach(p=>s.add(p));return[...s]}
/* 1 Normalportion = 2.000-kcal-Tagesbedarf */
const fac=p=>(+p.kcal||2000)/2000;
function eaters(m){return state.household.filter(p=>p.meals[m])}
function activeMeals(){return Object.keys(MEALS).filter(m=>eaters(m).length)}
function fixedFor(p,m,d){const f=p.fixed&&p.fixed[m];if(!f||!f.id)return null;const r=recipe(f.id);if(!r)return null;if(f.days!=="all"&&(d??0)>=5)return null;return r}
function awayFor(p,m,d){const a=state.away&&state.away[d+"-"+m];return!!(a&&a.ids.includes(p.id))}
function planEaters(m,d){return eaters(m).filter(p=>!fixedFor(p,m,d)&&!awayFor(p,m,d))}
function mealFactor(m,d){return planEaters(m,d).reduce((a,p)=>a+fac(p),0)}
function mealScale(d,m){
  if(m==="m"&&state.leftover[d])return 0;
  let s=mealFactor(m,d)/2;
  if(m==="a"&&d<6&&state.leftover[d+1])s+=mealFactor("m",d+1)/2;
  return s}
function stdScale(){return(state.household.reduce((a,p)=>a+fac(p),0)||1)/2}
function ingKcal(e){const i=info(e[0]),u=ingUnit(e);if(i.kc==null||u!==i.unit)return null;return(u==="g"||u==="ml")?e[1]*i.kc/100:e[1]*i.kc}
function rKcal(r){let s=0,unk=false;r.ingr.forEach(e=>{const k=ingKcal(e);if(k==null)unk=true;else s+=k});return{k:Math.round(s/2/10)*10,unk}}
function convQty(name,q,from,to){if(from===to)return q;const w=W[name],pk=PACK[name],b=BUND[name];let g=null;
  if(from==="g"||from==="ml")g=q;else if(from==="Stk"&&w)g=q*w;else if(from==="Bund"&&b&&w)g=q*b*w;else if(pk&&/^(Pck|Becher|Dose|Glas|Stk)$/.test(from))g=q*pk;
  if(g==null)return null;
  if(to==="g"||to==="ml")return g;if(to==="Stk"&&w)return g/w;if(to==="Bund"&&b&&w)return g/(b*w);if(pk&&/^(Pck|Becher|Dose|Glas|Stk)$/.test(to))return g/pk;return null}
function pantryQty(name,unit){return state.pantry.filter(p=>p.name===name).reduce((a,p)=>a+(convQty(name,+p.qty||0,p.unit,unit)||0),0)}
function famOf(name){return FAMILIES.filter(f=>f.re.test(name)&&!(f.not&&f.not.test(name)))}
function subsOf(name){if(!state||state.settings.subs===false)return[];const out=new Set();
  SUB_GROUPS.forEach(g=>{if(g.includes(name))g.forEach(x=>{if(x!==name)out.add(x)})});
  Object.entries(state.customIng||{}).forEach(([k,o])=>{if(o&&o.sub===name)out.add(k)});
  const own=state.customIng&&state.customIng[name];if(own&&own.sub)out.add(own.sub);
  const fams=famOf(name);if(fams.length)new Set(state.pantry.map(p=>p.name)).forEach(n=>{if(fams.some(f=>f.re.test(n)&&!(f.not&&f.not.test(n))))out.add(n)});
  out.delete(name);return[...out]}
function needQ(q,u){return COUNT.has(u)?Math.max(.5,Math.round(q*2)/2):q}
function availQty(name,unit){
  if(PRESENCE.has(name)&&(state.pantry.some(p=>p.qty>0&&(p.name===name||famOf(name).some(f=>f.re.test(p.name)&&!(f.not&&f.not.test(p.name)))))))return Infinity;
  return pantryQty(name,unit)+subsOf(name).reduce((a,x)=>a+pantryQty(x,unit),0)}
const tolOf=u=>u==="g"||u==="ml"?0.9:0.999;
function enough(name,unit,q){return availQty(name,unit)>=needQ(q,unit)*tolOf(unit)}
function subsUsed(name,unit,need){if(pantryQty(name,unit)>=need*.999)return[];return subsOf(name).filter(x=>pantryQty(x,unit)>0)}
function isSeasoning(e){const c=state&&state.customIng&&state.customIng[e[0]];
  return GRUND.has(e[0])||SPICES.has(e[0])||ingUnit(e)==="Prise"||!!(c&&c.cat==="vor"&&/^(TL|Prise)$/.test(ingUnit(e)))}
function coverage(r,sc){sc=sc??stdScale();const main=r.ingr.filter(e=>!isSeasoning(e));let have=0;main.forEach(e=>{if(enough(e[0],ingUnit(e),e[1]*sc))have++});return{have,total:Math.max(1,main.length)}}
function daysLeft(mhd){if(!mhd)return null;const t=new Date();t.setHours(0,0,0,0);return Math.round((parseIso(mhd)-t)/864e5)}
function trim(n){return(Math.round(n*100)/100).toLocaleString("de-DE")}
function fmtQ(q,unit){
  if(unit==="g"&&q>=1000)return trim(q/1000)+" kg";
  if(unit==="ml"&&q>=1000)return trim(q/1000)+" l";
  return trim(q)+" "+unit}
function fmtK(n){return Math.round(n).toLocaleString("de-DE")}
function roundUp(q,unit){if(unit==="g")return Math.ceil(q/10)*10;if(unit==="ml")return Math.ceil(q/50)*50;if(unit==="Stk"||unit==="Bund"||unit==="Scheibe"||unit==="Zehe")return Math.ceil(q*2)/2;if(unit==="Prise")return Math.max(1,Math.round(q));if(unit==="TL"||unit==="EL")return Math.max(.5,Math.round(q*2)/2);return Math.ceil(q*10)/10}
function histBadge(h,unk,short){if(h==null)return`<span class="hb hu" title="Keine Histamin-Einstufung">${short?"?":"unbekannt"}</span>`;
  return`<span class="hb h${h}" title="Histamin: ${HIST_TXT[h]}">${short?["gut","mäßig","meiden","meiden"][h]:HIST_TXT[h]}${unk?" ?":""}</span>`}
function lunchSource(d){return d>0&&state.leftover[d]&&state.plan[d-1].a?recipe(state.plan[d-1].a):null}

/* ---------- Mengen erkennen ---------- */
const UNIT_RE="kg|g|gr|gramm|ml|l|liter|stk|stück|el|tl|bund|zehen?|scheiben?|prisen?|dosen?|pck|packung(?:en)?|becher|glas|gläser";
function normUnit(u){if(!u)return null;u=String(u).toLowerCase().replace(/\.$/,"");
  return({kg:"kg",g:"g",gr:"g",gramm:"g",ml:"ml",l:"l",liter:"l",stk:"Stk","stück":"Stk",st:"Stk",el:"EL",tl:"TL",bund:"Bund",zehe:"Zehe",zehen:"Zehe",scheibe:"Scheibe",scheiben:"Scheibe",prise:"Prise",prisen:"Prise",dose:"Dose",dosen:"Dose",pck:"Pck",packung:"Pck",packungen:"Pck",becher:"Becher",glas:"Glas","gläser":"Glas"})[u]||u}
function umlaut(s){return s.replace(/ae/g,"ä").replace(/oe/g,"ö").replace(/ue/g,"ü")}
function normKey(t){return String(t||"").toLowerCase().replace(/ß/g,"ss").replace(/[^a-zäöü\s()-]/g," ").replace(/\(.*?\)/g," ").replace(/-/g," ").replace(/\s+/g," ").trim()}
function editDist(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;
  let p2=null,p=Array.from({length:b.length+1},(_,j)=>j);
  for(let i=1;i<=a.length;i++){const c=[i];let lo=i;
    for(let j=1;j<=b.length;j++){let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
      if(p2&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);c[j]=v;if(v<lo)lo=v}
    if(lo>max)return max+1;p2=p;p=c}
  return p[b.length]}
const typoMax=n=>n<5?0:n<7?1:2;
const MODS=new Set(["light","leicht","fettarm","mager","magerstufe","halbfett","vollfett","bio","frisch","frische","frischer","frisches","natur","naturell","classic","klassisch","original","mini","extra","fein","grob","gehackt","gerieben","geriebener","geraspelt","gewürfelt","würfel","scheiben","stücke","stückig","stückige","passiert","passierte","geschält","geschälte","ganz","ganze","gemahlen","gemahlener","jung","junger","mittelalt","schwarz","schwarzer","weiß","weißer","tk","tiefgekühlt","tiefgefroren","gefroren","dose","glas","packung","pck","becher","griechisch","griechischer","cremig","zart","knackig","mild","würzig","große","großer","kleine","kleiner","rot","rote","roter","gelb","gelbe","gelber","grün","grüne","grüner","lila","weiße","braun","braune","pulver","instant","granulat","streukäse","lose","stück","stueck","stk","heißes","heisses","kaltes","warmes","lauwarmes","kochendes","mittelgroße","reife","reifer","g&g","ja"]);
function matchName(raw,list){
  const base=normKey(raw);if(!base)return null;
  const forms=s=>{const w=s.split(" ");return[...new Set([s,s.replace(/ /g,""),w[w.length-1]])].filter(x=>x.length>=3)};
  const strip=b=>{const w=b.split(" ").filter(x=>!MODS.has(x));return w.length&&w.length<b.split(" ").length?w.join(" "):null};
  const variants=[...new Set([base,umlaut(base),strip(base),strip(umlaut(base))].filter(Boolean))];
  const keys=list.map(([obj,names])=>[obj,names.map(n=>normKey(n)).flatMap(n=>[n,n.replace(/ /g,"")])]);
  for(const v of variants)for(const s of forms(v))for(const [o,ns] of keys)for(const n of ns){
    if(s===n||n.length>=4&&(s===n+"n"||s===n+"s"||s===n+"e"||s===n+"en"||s===n+"er"||n===s+"n"||n===s+"e"))return o}
  const fz=fuzzy();if(fz)return fz;
  for(const v of variants){const s=v.replace(/ /g,"");let best=null,bl=0;
    for(const [o,ns] of keys)for(const n of ns){if(n.length<4||n.includes(" "))continue;
      const hit=(s.endsWith(n)&&s.length-n.length<=12)||(s.length>=6&&n.startsWith(s));
      if(hit&&n.length>bl){best=o;bl=n.length}}
    if(best)return best}
  return null;
  function fuzzy(){let best=null,bd=9,bl=0;
  for(const v of variants)for(const s of forms(v)){if(s.length<5)continue;
    for(const [o,ns] of keys)for(const n of ns){if(n.includes(" "))continue;
      for(const t of[n,n+"n",n+"en",n+"e"]){const mx=typoMax(Math.min(s.length,t.length)),d=editDist(s,t,mx);
        if(d<=mx&&(d<bd||d===bd&&n.length>bl)){best=o;bd=d;bl=n.length}}}}
  return best}}
const ING_KEYS=ING.map(i=>[i,[i.name,i.name.replace(/\s*\(.*\)/,""),...i.al]]);
const NOT_ING=/buttermilch|kondensmilch|milchreis|kakaopulver|milchschokolade|kartoffelpüree|kartoffelpuffer|tomatensoße|tomatensauce|zuckerschoten|reisnudeln|reismilch|reiswein/i;
function findIng(raw){const t=String(raw).toLowerCase();if(NOT_ING.test(t)&&!ING_BY[String(raw)])return null;const r=matchName(raw,ING_KEYS);if(!r)return null;
  if(/la[ck]tosefrei/.test(t)&&r.flags.includes("l")||/glutenfrei/.test(t)&&r.flags.includes("g"))return null;
  return r}
function niceName(n){n=String(n).replace(/\s+/g," ").trim();
  if(n===n.toUpperCase()&&/[A-ZÄÖÜ]{2}/.test(n))return umlaut(n.toLowerCase()).replace(/(^|[\s-])(\S)/g,(m,a,b)=>a+b.toUpperCase());
  return n.charAt(0).toUpperCase()+n.slice(1)}
function existingName(n){if(!state)return null;const s=String(n).toLowerCase().trim(),u=umlaut(s);
  const all=[...state.pantry.map(p=>p.name),...state.extras.map(x=>x.name),...state.recipes.flatMap(r=>r.ingr.map(e=>e[0]))];
  return all.find(x=>{const l=x.toLowerCase();return l===s||l===u})||null}
function renameFood(old,raw){
  let n=niceName(String(raw||"").trim());if(!n||n===old)return false;
  const ing=findIng(n),cu=!ing&&findCustom(n);
  const target=ing?ing.name:(cu&&cu!==old?cu:n);
  if(state.customIng[old]){if(!ing&&!state.customIng[target])state.customIng[target]=state.customIng[old];delete state.customIng[old]}
  state.pantry.forEach(p=>{if(p.name===old)p.name=target});
  const merged=[];state.pantry.forEach(p=>{const m=merged.find(x=>x.name===p.name&&x.unit===p.unit);
    if(m){m.qty=Math.round((+m.qty+ +p.qty)*100)/100;if(p.mhd&&(!m.mhd||p.mhd<m.mhd)){m.mhd=p.mhd;m.mhdAuto=p.mhdAuto}}else merged.push(p)});
  state.pantry=merged;
  state.extras.forEach(x=>{if(x.name===old)x.name=target});
  state.recipes.forEach(r=>r.ingr.forEach(e=>{if(e[0]===old)e[0]=target}));
  Object.values(state.overrides||{}).forEach(o=>(o.ingr||[]).forEach(e=>{if(e[0]===old)e[0]=target}));
  Object.values(state.customIng).forEach(o=>{if(o&&o.sub===old)o.sub=target});
  ["checked","dismissed"].forEach(k=>{const o=state[k];Object.keys(o).forEach(key=>{if(key.startsWith(old+"|")){o[target+key.slice(old.length)]=o[key];delete o[key]}})});
  return target}
function findCustom(raw){const c=state&&state.customIng||{};const ks=Object.keys(c);if(!ks.length)return null;return matchName(raw,ks.map(k=>[k,[k]]))}
function normalizeItem(name,qty,unit){
  name=String(name||"").replace(/\(.*?\)/g,"").trim();if(!name)return null;
  const ing=findIng(name);let u=normUnit(unit),q=qty==null||qty===""?null:+qty;
  if(u==="kg"){q*=1000;u="g"} if(u==="l"){q*=1000;u="ml"}
  if(ing){
    const w=W[ing.name];
    if(!u&&q==null&&/bund/i.test(name)&&BUND[ing.name]&&ing.unit==="Stk"){q=BUND[ing.name];u="Stk"}
    if(u==="Bund"&&ing.unit==="Stk"&&BUND[ing.name]){q=(q??1)*BUND[ing.name];u="Stk"}
    if(!u)u=ing.unit;
    if((u==="EL"||u==="TL")&&(ing.unit==="ml"||ing.unit==="g")){q=(q??1)*(u==="EL"?15:5);u=ing.unit}
    if((u==="Stk"||u==="Pck"||u==="Becher"||u==="Dose"||u==="Glas")&&ing.unit==="g"&&w){q=(q??1)*w;u="g"}
    if((u==="Pck"||u==="Becher")&&ing.unit==="ml"){q=(q??1)*(u==="Becher"?200:1000);u="ml"}
    if(u==="g"&&ing.unit==="Stk"&&w&&q!=null){q=Math.max(0.5,Math.round(q/w*2)/2);u="Stk"}
    if((u==="Pck"||u==="Dose")&&ing.unit==="Stk")u="Stk";
  }
  const cu=!ing&&findCustom(name);
  if(!u)u=cu&&state.customIng[cu].unit||"Stk";
  if(q==null||!(q>0))q=ing?(PACK[ing.name]||{g:500,ml:1000}[ing.unit]||1):1;
  const nm=ing?ing.name:cu||existingName(name)||niceName(name);
  return{name:nm,qty:Math.round(q*100)/100,unit:u,known:!!ing||!!cu}}
function parseLine(line){
  line=String(line).replace(/^\s*(?:[-*•·–□☐✓✔]|\[[ x]?\])\s*/i,"").trim();
  if(!line||line.length>120)return null;
  let q=null,u=null,name=line,m;
  const re1=new RegExp("^(\\d+(?:[.,]\\d+)?|½|¼|¾)\\s*(?:-\\s*\\d+(?:[.,]\\d+)?)?\\s*x?\\s*(?:("+UNIT_RE+")\\.?\\s+)?(.+)$","i");
  const re2=new RegExp("^(.+?)[\\s,:]+(\\d+(?:[.,]\\d+)?)\\s*("+UNIT_RE+")?\\.?$","i");
  const fr={"½":.5,"¼":.25,"¾":.75};
  if((m=line.match(re1))){q=fr[m[1]]??parseFloat(m[1].replace(",","."));u=m[2];name=m[3]}
  else if((m=line.match(re2))){name=m[1];q=parseFloat(m[2].replace(",","."));u=m[3]}
  name=name.replace(/^(große?n?|kleine?n?|mittelgroße?n?|frische?n?|etwas)\s+/i,"").replace(/,.*$/,"");
  return normalizeItem(name,q,u)}
/* Kassenbon-Text */
const RECEIPT_SKIP=/summe|zu zahlen|zwischensumme|mwst|steuer|netto|brutto|gesamt|\bbar\b|rückgeld|wechselgeld|ec[- ]?karte|kartenzahlung|visa|mastercard|girocard|kontaktlos|datum|uhrzeit|bon[- ]?nr|beleg|kasse|filiale|markt|tel[.:]|www\.|danke|pfand|leergut|tüte|tragetasche|rabatt|coupon|payback|punkte|ust-?id|^\s*eur\s*$|^\s*\*+\s*$|terminal|trace|genehmigung/i;
function looksLikeReceipt(t){return(t.match(/\d+[,.]\d{2}\s*[A-Z€]?\s*$/gm)||[]).length>=2}
function receiptDate(text){
  const m=text.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})\b/);if(!m)return null;
  let y=+m[3];if(y<100)y+=2000;const d=new Date(y,+m[2]-1,+m[1]);
  if(isNaN(d)||d>new Date()||(new Date()-d)>60*864e5)return null;return iso(d)}
function parseReceipt(text){
  const out=[];
  for(let l of text.split(/\r?\n/)){
    l=l.trim();if(!l||RECEIPT_SKIP.test(l)||/\b\d{1,2}\.\d{1,2}\.\d{2,4}\b/.test(l))continue;
    let m;
    if((m=l.match(/^(\d+)\s*(?:stk\.?)?\s*[x×*]\s*\d+[,.]\d{2}/i))){if(out.length)out[out.length-1].mult=+m[1];continue}
    if((m=l.match(/^(\d+[,.]\d+)\s*kg\s*[x×*]/i))){if(out.length)out[out.length-1].weight=parseFloat(m[1].replace(",","."))*1000;continue}
    l=l.replace(/\s+-?\d+[,.]\d{2}\s*[A-Z]?\s*\*?\s*$/,"").replace(/^\d{4,}\s+/,"").replace(/\b(bio|ja!|g&g|gut&günstig|k-classic|rewe|edeka|aldi|lidl|penny|netto|beste wahl|milsani|gutbio|enerbio)\b/gi,"").trim();
    if(!/[a-zäöü]{3}/i.test(l))continue;
    out.push({raw:l})}
  return out.map(o=>{
    let q=null,u=null,name=o.raw,m;
    if((m=name.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l)\b\.?/i))){q=parseFloat(m[1].replace(",","."));u=m[2];name=name.replace(m[0]," ")}
    if(o.weight){q=o.weight;u="g"}
    name=name.replace(/\s+/g," ").replace(/[.]+$/,"").trim();
    if(name===name.toUpperCase())name=umlaut(name.toLowerCase()).replace(/(^|[\s-])\S/g,c=>c.toUpperCase());
    const it=normalizeItem(name,q,u);if(!it)return null;
    if(o.mult&&!o.weight)it.qty=Math.round(it.qty*o.mult*100)/100;
    return it}).filter(Boolean)}

/* ---------- Sporttage: schnelle und eiweißreiche Gerichte ---------- */
const QUICK_IDS=new Set(["r1","r2","r3","r4","r5","r6","r7","r8","r11","r14","r17","r19","r20","r27"]);
/* Eiweißquellen: ab dieser Menge (für 2 Normalportionen) gilt ein Gericht als eiweißreich */
const PROT_MIN={"Hähnchenbrust":200,Putenbrust:200,Rinderhack:200,"Lachs (TK)":200,"Kabeljau (TK)":200,"Thunfisch (Dose)":120,Kochschinken:150,"Räucherlachs":120,
  Quark:250,Ei:3,Kichererbsen:200,"Rote Linsen":150,Feta:150,Mozzarella:125,Naturjoghurt:400};
function isQuick(r){if(r.quick!=null)return!!r.quick;if(QUICK_IDS.has(r.id))return true;
  const ms=[...String(r.steps||"").matchAll(/(\d+)\s*Min/g)].map(x=>+x[1]);return ms.length?Math.max(...ms)<=20:r.ingr.length<=4}
function isProtein(r){if(r.protein!=null)return!!r.protein;return r.ingr.some(e=>PROT_MIN[e[0]]!=null&&e[1]>=PROT_MIN[e[0]])}
function sportBadges(r){return(isQuick(r)?`<span class="chip">schnell</span>`:"")+(isProtein(r)?`<span class="chip ok">eiweißreich</span>`:"")}
/* Tag d (0–6) der angezeigten Essenswoche: Sporttag? Liefert den Namen des Trainings oder "" */
function sportTag(d){if(typeof sportNameOn!=="function"||!bereichAn("sport"))return"";return sportNameOn(slotDate(d))}

/* ---------- Plan-Logik ---------- */
function autoFill(all){
  if(all){state.plan=emptyPlan();state.cooked={};state.leftover={}}
  const ms=activeMeals();
  const used={};Object.values(state.plan).forEach(d=>Object.values(d).forEach(id=>{if(id)used[id]=(used[id]||0)+1}));
  const soon=new Set(state.pantry.filter(p=>{const d=daysLeft(p.mhd);return d!=null&&d<=4}).map(p=>p.name));
  for(let d=0;d<7;d++)for(const m of["f","a","m"]){
    if(!ms.includes(m)||state.plan[d][m]||!planEaters(m,d).length)continue;
    if(m==="m"){
      if(state.leftover[d])continue;
      if(state.settings.leftoverDefault&&d>0&&state.plan[d-1].a&&ms.includes("a")&&planEaters("a",d-1).length){state.leftover[d]=true;continue}
    }
    const ppl=m==="a"&&d<6&&state.settings.leftoverDefault&&ms.includes("m")&&!state.plan[d+1].m?[...new Set([...eaters("a"),...eaters("m")])]:slotPeople(d,m);
    const cands=allRecipes().filter(r=>r.meals.includes(m)&&allowedFor(r,ppl));
    if(!cands.length)continue;
    let best=null,bs=-1e9;const sc=mealScale(d,m)||stdScale();
    for(const r of cands){
      const c=coverage(r,sc);
      let s=(c.have/c.total)*6+r.ingr.filter(e=>soon.has(e[0])).length*2*(d<3?1.5:0.5)-(used[r.id]||0)*(m==="f"?1.5:4)+Math.random()*2.2;
      if(sportTag(d)){if(isProtein(r))s+=3;if(isQuick(r))s+=2.5}
      if(Object.values(state.plan[d]).includes(r.id))s-=6;
      if(d>0&&state.plan[d-1].a===r.id)s-=5;
      if(s>bs){bs=s;best=r}}
    state.plan[d][m]=best.id;used[best.id]=(used[best.id]||0)+1;
  }
}
function needs(){
  const map={};
  for(let d=0;d<7;d++)for(const m of activeMeals()){
    const id=state.plan[d][m];if(!id||state.cooked[d+"-"+m])continue;
    const r=recipe(id);if(!r)continue;const sc=mealScale(d,m);if(!sc)continue;
    r.ingr.forEach(e=>{if(isSeasoning(e))return;const u=ingUnit(e),k=e[0]+"|"+u;
      (map[k]=map[k]||{key:k,name:e[0],unit:u,q:0,from:new Set()});map[k].q+=e[1]*sc;map[k].from.add(r.name)})}
  state.household.forEach(p=>{for(const m of Object.keys(MEALS)){if(!p.meals[m])continue;
    for(let d=0;d<7;d++){const r=fixedFor(p,m,d);if(!r||state.cooked[d+"-"+m+"-"+p.id])continue;const sc=fac(p)/2;
      r.ingr.forEach(e=>{if(isSeasoning(e))return;const u=ingUnit(e),k=e[0]+"|"+u;
        (map[k]=map[k]||{key:k,name:e[0],unit:u,q:0,from:new Set()});map[k].q+=e[1]*sc;map[k].from.add(r.name+" ("+p.name+")")})}}});
  return map}
function slotDate(d){const x=new Date(parseIso(state.weekStart));x.setDate(x.getDate()+d);return iso(x)}
function usesName(e,name){return e[0]===name||subsOf(e[0]).includes(name)}
function usesOf(name){const out=[];
  for(let d=0;d<7;d++)for(const m of activeMeals()){const id=state.plan[d][m];if(!id||state.cooked[d+"-"+m])continue;const r=recipe(id);if(!r)continue;const sc=mealScale(d,m);if(!sc)continue;
    r.ingr.forEach(e=>{if(usesName(e,name))out.push({d,m,r,q:e[1]*sc,u:ingUnit(e),date:slotDate(d)})})}
  state.household.forEach(p=>{for(const m of Object.keys(MEALS)){if(!p.meals[m])continue;for(let d=0;d<7;d++){const r=fixedFor(p,m,d);if(!r||state.cooked[d+"-"+m+"-"+p.id]||awayFor(p,m,d))continue;
    r.ingr.forEach(e=>{if(usesName(e,name))out.push({d,m,r,q:e[1]*fac(p)/2,u:ingUnit(e),date:slotDate(d)})})}}});
  return out.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:"fma".indexOf(a.m)-"fma".indexOf(b.m))}
function useUpList(){const today=iso(new Date()),groups={};
  state.pantry.forEach(p=>{if(!p.mhd||!(+p.qty>0)||GRUND.has(p.name)||SPICES.has(p.name))return;const dl=daysLeft(p.mhd);if(dl==null||dl>7)return;(groups[p.name]=groups[p.name]||[]).push(p)});
  return Object.entries(groups).map(([name,ps])=>{const mhd=ps.map(p=>p.mhd).sort()[0],dl=daysLeft(mhd),unit=ps[0].unit;
    const qty=ps.reduce((a,p)=>a+(convQty(name,+p.qty,p.unit,unit)||0),0);
    const uses=usesOf(name).filter(u=>u.date<=mhd&&u.date>=today);
    const used=uses.reduce((a,u)=>a+(convQty(name,u.q,u.u,unit)??0),0),rest=Math.max(0,qty-used);
    return{name,mhd,dl,unit,qty,uses,rest,ok:uses.length>0&&(rest<=qty*0.15||(COUNT.has(unit)&&rest<0.5))}}).sort((a,b)=>a.ok-b.ok||a.dl-b.dl)}
function expiredBy(r,d){const date=slotDate(d);return r.ingr.filter(e=>{if(isSeasoning(e))return false;const ps=state.pantry.filter(p=>p.name===e[0]&&+p.qty>0);
  return ps.length&&ps.every(p=>p.mhd&&p.mhd<date)}).map(e=>e[0])}
function shopWeeks(){if(state.settings.shopScope!=="both")return[state.weekStart];const m=mondayOf(new Date()),n=new Date(m);n.setDate(n.getDate()+7);return[iso(m),iso(n)]}
function needsOfWeek(k){if(k===state.weekStart)return needs();const w=state.weeks&&state.weeks[k];if(!w)return{};
  const keep={};WEEK_KEYS.forEach(x=>{keep[x]=state[x];state[x]=w[x]||blankWeek()[x]});try{return needs()}finally{WEEK_KEYS.forEach(x=>state[x]=keep[x])}}
function shopNeeds(){const ks=shopWeeks();if(ks.length===1)return needs();const map={};
  ks.forEach(k=>Object.values(needsOfWeek(k)).forEach(n=>{const t=map[n.key]||(map[n.key]={key:n.key,name:n.name,unit:n.unit,q:0,from:new Set()});t.q+=n.q;n.from.forEach(x=>t.from.add(x))}));return map}
function shoppingList(all){
  const out=[];
  const dis=state.dismissed||{};
  Object.values(shopNeeds()).forEach(n=>{const av=availQty(n.name,n.unit),miss=needQ(n.q,n.unit)-av;if(miss>0.001&&!enough(n.name,n.unit,n.q)){
    const pres=PRESENCE.has(n.name),q=pres?1:roundUp(miss,n.unit),unit=pres?"Glas":n.unit;
    if(!all&&dis[n.key]!=null&&q<=dis[n.key]+0.001)return;out.push({...n,q,unit,auto:true})}});
  state.extras.forEach(x=>out.push({key:"x:"+x.id,id:x.id,name:x.name,unit:x.unit,q:x.qty,from:new Set([x.why||"eigener Eintrag"]),auto:false}));
  return out}
function suggestions(list){
  const onList=new Set(list.map(i=>i.name)),have=n=>state.pantry.some(p=>p.name===n);
  const seen=new Set(),out=[];
  const push=(name,q,u,why,icn)=>{if(seen.has(name)||onList.has(name)||badIng(name))return;seen.add(name);out.push({name,q,u,why,icn})};
  STAPLES.forEach(n=>{const i=info(n);
    const dq={g:500,ml:1000}[i.unit]||DEFQ[n]||2;
    if(!have(n))push(n,dq,i.unit,"Grundvorrat fehlt","jar");
    else{const q=state.pantry.filter(p=>p.name===n).reduce((a,p)=>a+ +p.qty,0);
      if((i.unit==="g"&&q<150)||(i.unit==="ml"&&q<150)||(i.unit==="Stk"&&q<=1)||(i.unit==="Zehe"&&q<=2))push(n,dq,i.unit,"fast leer","jar")}});
  const planned=new Set(Object.values(state.plan).flatMap(d=>Object.values(d)).filter(Boolean));
  const sc=stdScale();
  allRecipes().filter(r=>allowed(r)&&!planned.has(r.id)).forEach(r=>{
    const miss=r.ingr.filter(e=>!isSeasoning(e)&&!enough(e[0],ingUnit(e),e[1]*sc)&&!onList.has(e[0]));
    if(miss.length===1){const e=miss[0],u=ingUnit(e);push(e[0],PRESENCE.has(e[0])?1:roundUp(needQ(e[1]*sc,u)-availQty(e[0],u),u),PRESENCE.has(e[0])?"Glas":u,"dann reicht es für "+r.name,"book")}});
  const mo=new Date().getMonth()+1;
  ING.filter(i=>SEASON[i.name]&&SEASON[i.name].includes(mo)&&i.name!=="Karotte").forEach(i=>{if(!have(i.name))push(i.name,{g:500,ml:1000}[i.unit]||1,i.unit,"Saison im "+MONTHS[mo-1],"leaf")});
  return out.slice(0,14)}
function shelfDays(name){const i=info(name);if(i.cat!=="gem")return null;return SHELF[name]??7}
function autoMhd(name,bought){const d=shelfDays(name);if(d==null)return"";const x=parseIso(bought||iso(new Date()));x.setDate(x.getDate()+d);return iso(x)}
function fmtD(s){if(!s)return"";const d=parseIso(s);return d.getDate()+"."+(d.getMonth()+1)+"."}
function addPantry(name,qty,unit,mhd,bought){
  const auto=!mhd&&shelfDays(name)!=null;
  if(auto)mhd=autoMhd(name,bought);
  bought=bought||iso(new Date());
  const p=state.pantry.find(p=>p.name.toLowerCase()===name.toLowerCase()&&p.unit===unit);
  if(p){p.qty=Math.round((+p.qty+qty)*100)/100;if(mhd&&(!p.mhd||mhd<p.mhd)){p.mhd=mhd;p.mhdAuto=auto}if(bought&&(!p.bought||bought>p.bought))p.bought=bought;return}
  state.pantry.push({id:uid(),name,qty:Math.round(qty*100)/100,unit,mhd:mhd||"",mhdAuto:auto,bought})}
function deduct(r,sc){
  r.ingr.forEach(e=>{const u=ingUnit(e);let need=needQ(e[1]*sc,u);if(PRESENCE.has(e[0])||isSeasoning(e))return;
    const take=nm=>state.pantry.filter(p=>p.name===nm).forEach(p=>{if(need<=0.001)return;const a=convQty(nm,+p.qty,p.unit,u);if(!a)return;
      const t=Math.min(need,a),back=convQty(nm,t,u,p.unit);p.qty=Math.round((p.qty-back)*100)/100;need-=t});
    take(e[0]);if(need>0.001)subsOf(e[0]).forEach(take)});
  state.pantry=state.pantry.filter(p=>p.qty>0.001)}
function dayKcal(d,p){let s=0,n=0;
  for(const m of Object.keys(MEALS)){if(!p.meals[m]||awayFor(p,m,d))continue;
    const r=fixedFor(p,m,d)||(m==="m"&&state.leftover[d]?lunchSource(d):(state.plan[d][m]&&recipe(state.plan[d][m])));
    if(r){s+=rKcal(r).k*fac(p);n++}}
  return{s,n}}

/* ---------- Laden, Bereinigen ---------- */
function normalize(s){const d=defaultState();
  s.settings=Object.assign({},d.settings,s.settings);
  if(!Array.isArray(s.household)||!s.household.length)s.household=d.household;
  s.household.forEach(p=>{p.fixed=p.fixed||{};p.meals=p.meals||{f:true,m:false,a:true};if(!p.hist)p.hist={on:false,max:1};if(!p.avoid)p.avoid={}});
  delete s.photos;
  ["persons","meals","histamine","histMax","avoid"].forEach(k=>delete s.settings[k]);
  ["pantry","extras","recipes"].forEach(k=>s[k]=s[k]||[]);
  ["checked","cooked","leftover","customIng","dismissed","overrides","histOv","tolerated","away","weeks"].forEach(k=>s[k]=s[k]||{});
  s.plan=s.plan||emptyPlan();s.weekStart=s.weekStart||d.weekStart;
  const prev=state;state=s;const today=iso(new Date());
  s.pantry.forEach(p=>{if(p.bought)return;p.bought=today;if(!p.mhd&&shelfDays(p.name)!=null){p.mhd=autoMhd(p.name,today);p.mhdAuto=true}});
  cleanupNames();
  /* Alte Woche: automatisch auf die aktuelle Woche wechseln, Plan bleibt als Vorschlag */
  const curMon=iso(mondayOf(new Date()));
  s.weeks=s.weeks||{};Object.keys(s.weeks).forEach(k=>{if(k<curMon)delete s.weeks[k]});
  if(s.weekStart<curMon){
    if(s.weeks[curMon]){const w=s.weeks[curMon];delete s.weeks[curMon];WEEK_KEYS.forEach(k=>s[k]=w[k]||blankWeek()[k]);s.weekStart=curMon;ui.rolled={pre:true}}
    else{ui.rolled={from:s.weekStart,had:Object.values(s.plan).some(d=>Object.values(d).some(Boolean))};s.weekStart=curMon;s.cooked={};s.checked={};s.away={};s.dismissed={};s.leftover=s.leftover||{}}}
  else if(s.weekStart>curMon)switchWeek(curMon,s);
  state=prev;return s}
function cleanupNames(){let n=0;
  const names=new Set([...state.pantry.map(p=>p.name),...state.extras.map(x=>x.name),...state.recipes.flatMap(r=>r.ingr.map(e=>e[0])),
    ...Object.values(state.overrides||{}).flatMap(o=>(o.ingr||[]).map(e=>e[0])),...Object.keys(state.customIng||{})]);
  const typo=(a,b)=>{const x=normKey(a).replace(/ /g,""),y=normKey(b).replace(/ /g,"");return editDist(x,y,2)<=2};
  names.forEach(nm=>{if(ING_BY[nm])return;const i=findIng(nm);if(!i)return;
    const own=state.customIng[nm];if(own&&!own.est&&!typo(nm,i.name))return;
    if(renameFood(nm,i.name))n++});
  return n}
