/* Essen – Ansichten, Dialoge und Aktionen (aus „Wochentisch“, ohne Claude-Funktionen). */
const V={};

function slotHtml(d,m){
  const ml=`<span class="ml eyebrow">${ic(MEAL_IC[m])}${MEALS[m]}</span>`;
  const prevDinner=d>0&&state.plan[d-1].a&&recipe(state.plan[d-1].a);
  const fx=eaters(m).filter(p=>fixedFor(p,m,d)),fxH=fx.map(p=>{const fr=fixedFor(p,m,d),k2=d+"-"+m+"-"+p.id,ek=state.cooked[k2];
    return`<div class="fx${ek?" done":""}"><span class="thumb">${recipeImg(fr,true)}</span><span class="fxt"><button class="rn" data-a="view" data-id="${fr.id}" title="Rezept ansehen">${esc(fr.name)}</button><span class="small muted">${esc(p.name)} · immer</span></span><button class="btn ghost sm" data-a="fxeat" data-k="${k2}" data-id="${fr.id}" data-p="${p.id}" aria-label="${ek?"Rückgängig":"Gegessen"}" title="${ek?"Rückgängig":"Gegessen: Zutaten vom Vorrat abziehen"}">${ek?ic("refresh"):ic("check")}</button></div>`}).join("");
  const aw=state.away[d+"-"+m],awP=aw?eaters(m).filter(p=>aw.ids.includes(p.id)):[];
  const awH=awP.length?`<div class="fx awl">${ic("out")}<span class="fxt"><span>${esc(awP.map(p=>p.name).join(", "))} auswärts</span>${aw.note?`<span class="small muted">${esc(aw.note)}</span>`:""}</span><button class="btn ghost sm" data-a="awayopen" data-d="${d}" data-m="${m}" aria-label="Auswärts ändern" title="Ändern">${ic("refresh")}</button></div>`:"";
  if(!planEaters(m,d).length){
    if(awP.length&&!fx.length)return`<div class="slot away">${ml}<span class="tag">${ic("out")}Auswärts${aw.note?": "+esc(aw.note):""}</span><span class="small muted">${esc(awP.map(p=>p.name).join(", "))}</span>
      <div class="acts"><button class="btn ghost sm" data-a="awayopen" data-d="${d}" data-m="${m}">Ändern</button><button class="btn ghost sm" data-a="awayrm" data-d="${d}" data-m="${m}">${ic("x")}Entfernen</button></div></div>`;
    if(fx.length)return`<div class="slot fixedslot">${ml}${fxH}${awH}</div>`}
  const extra=fxH+awH;
  if(m==="m"&&state.leftover[d]){
    const src=lunchSource(d),ck=state.cooked[d+"-m"];
    if(src){const k=rKcal(src);
      return`<div class="slot left${ck?" cooked":""}">${ml}<span class="tag">${ic("repeat")}Reste vom Vorabend</span>
      <div class="head"><span class="thumb">${recipeImg(src,true)}</span><button class="rn" data-a="view" data-id="${src.id}" data-d="${d-1}" data-m="a" title="Rezept ansehen">${esc(src.name)}</button></div>
      <div class="meta"><span class="kc">${ic("flame")}≈ ${fmtK(k.k*mealFactor("m",d))} kcal</span><span>für ${esc(planEaters("m",d).map(p=>p.name).join(", "))}</span></div>
      <div class="acts"><button class="btn ghost sm" data-a="eat" data-d="${d}">${ck?ic("refresh")+"Rückgängig":ic("check")+"Gegessen"}</button><button class="btn ghost sm" data-a="noleft" data-d="${d}">Selbst kochen</button></div></div>`}
  }
  const id=state.plan[d][m],r=id&&recipe(id),ck=state.cooked[d+"-"+m];
  if(!r)return`<div class="slot empty">${ml}<button class="lnk" data-a="pick" data-d="${d}" data-m="${m}">${ic("plus")}Gericht wählen</button>${m==="m"&&prevDinner?`<button class="lnk rest" data-a="left" data-d="${d}">${ic("repeat")}Reste von gestern</button>`:""}<button class="lnk" data-a="awayopen" data-d="${d}" data-m="${m}">${ic("out")}Auswärts essen</button>${extra}</div>`;
  const c=coverage(r,mealScale(d,m)),ppl=slotPeople(d,m),ok=allowedFor(r,ppl),k=rKcal(r),hasRest=m==="a"&&d<6&&state.leftover[d+1];
  const ex=ck?[]:expiredBy(r,d);
  return`<div class="slot${ck?" cooked":""}${ok?"":" flag"}">${ml}
    <div class="head"><span class="thumb">${recipeImg(r,true)}</span><button class="rn" data-a="view" data-id="${r.id}" data-d="${d}" data-m="${m}" title="Rezept ansehen">${esc(r.name)}</button></div>
    ${ex.length?`<span class="chip warn" title="Im Vorrat, aber bis zu diesem Tag abgelaufen.">${ic("box")}${esc(ex.join(", "))} bis dahin abgelaufen</span>`:""}
    <div class="meta">${histOn()?recipeBadge(r):""}<span>${c.have}/${c.total} da</span><span class="kc" title="pro Normalportion">${ic("flame")}${k.unk?"~":""}${fmtK(k.k)}</span>${sportTag(d)&&m!=="f"?sportBadges(r):""}${hasRest?`<span class="chip rest">${ic("repeat")}+ Rest für morgen</span>`:""}${ok?"":`<span class="chip bad">${esc(reasons(r,ppl)[0]||"")}</span>`}</div>
    ${extra}<div class="acts"><button class="btn ghost sm" data-a="cook" data-d="${d}" data-m="${m}" title="${ck?"Doch nicht gekocht":"Als gekocht markieren: Zutaten werden von den Vorräten abgezogen"}">${ck?ic("refresh")+"Rückgängig":ic("check")+"Gekocht"}</button>
    ${m==="m"&&prevDinner&&!ck?`<button class="btn ghost sm" data-a="left" data-d="${d}" title="Stattdessen Reste vom Vorabend">${ic("repeat")}Reste</button>`:""}
    <button class="btn ghost sm" data-a="pick" data-d="${d}" data-m="${m}" aria-label="Gericht tauschen" title="Gericht tauschen">${ic("refresh")}</button><button class="btn ghost sm" data-a="awayopen" data-d="${d}" data-m="${m}" aria-label="Auswärts essen" title="Auswärts essen">${ic("out")}</button><button class="btn ghost sm" data-a="clear" data-d="${d}" data-m="${m}" aria-label="Platz leeren" title="Platz leeren">${ic("x")}</button></div></div>`}

V.essen=()=>{
  const ms=activeMeals(),ws=parseIso(state.weekStart),todayIso=iso(new Date());
  const list=shoppingList();
  let planned=0,cooked=0,flagged=0,covered=0,totalI=0,rests=0;
  for(let d=0;d<7;d++)for(const m of ms){
    if(m==="m"&&state.leftover[d]&&lunchSource(d)){planned++;rests++;continue}
    const id=state.plan[d][m];if(!id)continue;planned++;const r=recipe(id);if(!r)continue;
    if(state.cooked[d+"-"+m])cooked++;if(!allowedFor(r,slotPeople(d,m)))flagged++}
  Object.values(needs()).forEach(n=>{totalI++;if(enough(n.name,n.unit,n.q))covered++});
  const open=list.filter(i=>!state.checked[i.key]).length;
  let h=`<div class="stack">`;
  if(ui.rolled&&ui.rolled.pre)h+=`<div class="note"><span><b>Neue Woche, KW ${isoWeek(parseIso(state.weekStart))}.</b> Dein vorgeplanter Plan für diese Woche ist jetzt aktiv.</span><button class="btn sm" data-a="rollkeep">${ic("check")}Alles klar</button></div>`;
  else if(ui.rolled)h+=`<div class="note"><span><b>Neue Woche, KW ${isoWeek(parseIso(state.weekStart))}.</b> ${ui.rolled.had?`Die Gerichte aus KW ${isoWeek(parseIso(ui.rolled.from))} stehen noch drin. Gekocht-Haken und Auswärts-Einträge sind zurückgesetzt.`:"Der Plan ist noch leer."}</span><span class="row">${ui.rolled.had?`<button class="btn sm" data-a="rollkeep">${ic("check")}So behalten</button>`:""}<button class="btn sm primary" data-a="rollnew">${ic("sparkle")}Neu planen</button></span></div>`;
  if(state.example)h+=`<div class="note"><span>Das ist eine <b>Beispielwoche</b> mit Beispielvorräten und zwei Beispielpersonen. Trag unter Einstellungen deine Leute ein und füg deinen Einkaufszettel bei den Vorräten ein.</span><span class="row"><button class="btn sm" data-a="tab" data-t="einstellungen">${ic("users")}Personen</button><button class="btn sm" data-a="tab" data-t="vorrat">${ic("receipt")}Vorräte</button></span></div>`;
  h+=`<div class="spread"><div><div class="eyebrow">${ic("calendar")}${weekLabel()} · KW ${isoWeek(ws)}</div><h2>Was kommt auf den Tisch?</h2></div>
   <div class="toolbar"><button class="btn primary" data-a="fill">${ic("sparkle")}Leere Plätze füllen</button><button class="btn" data-a="reroll" data-confirm="Ganzen Plan ersetzen?">${ic("refresh")}Neu würfeln</button><button class="btn ghost" data-a="clearweek" data-confirm="Alle Gerichte dieser Woche entfernen?">${ic("trash")}Leeren</button></div></div>
   <div class="weeknav" role="group" aria-label="Woche wählen">${[0,1,2,3].map(o=>{const d=new Date(mondayOf(new Date()));d.setDate(d.getDate()+7*o);const k=iso(d),cur=weekOffset()===o,
      has=cur?Object.values(state.plan).some(x=>Object.values(x).some(Boolean)):!!(state.weeks&&state.weeks[k]);
      return`<button class="wk${cur?" on":""}" data-a="gotoweek" data-w="${k}" aria-pressed="${cur}"><b>${weekLabel(o)}</b><span>KW ${isoWeek(d)} · ${d.getDate()}.${d.getMonth()+1}.${has?" · geplant":""}</span></button>`}).join("")}</div>`;
  h+=`<div class="summary">
   <div class="stat"><span class="eyebrow">Geplant</span><b>${planned}<span class="muted small"> / ${7*ms.length}</span></b><span class="small muted">${cooked} gekocht${rests?`, ${rests}× Reste`:""}</span></div>
   <div class="stat"><span class="eyebrow">Aus Vorrat gedeckt</span><b>${covered}<span class="muted small"> / ${totalI} Zutaten</span></b><span class="small muted">für ${state.household.length} ${state.household.length==1?"Person":"Personen"}</span></div>
   <div class="stat"><span class="eyebrow">Einkaufszettel</span><b>${open}</b><button data-a="tab" data-t="einkauf">Zettel öffnen →</button></div>
   <div class="stat${flagged?" bad":""}"><span class="eyebrow">Passt nicht zum Profil</span><b>${flagged}</b><span class="small muted">${flagged?"rot umrandete Gerichte prüfen":"alles verträglich"}</span></div></div>`;
  if(!ms.length)return h+`<div class="panel">Niemand im Haushalt hat eine Mahlzeit ausgewählt. <button class="btn sm" data-a="tab" data-t="einstellungen">Personen bearbeiten</button></div></div>`;
  if(bereichAn("sport")&&[0,1,2,3,4,5,6].some(sportTag))h+=`<div class="note ok small"><span>${ic("flame")}<b>Sporttage</b> sind markiert. Beim automatischen Planen bekommen sie bevorzugt schnelle und eiweißreiche Gerichte.</span></div>`;
  const uu=useUpList();
  if(uu.length)h+=`<section class="panel stack" style="gap:4px"><div class="spread"><h3>${ic("box")}Damit nichts schlecht wird</h3><span class="small muted">Vorräte, die in den nächsten 7 Tagen ablaufen</span></div>
   ${uu.map(x=>`<div class="uu${x.ok?" ok":""}">${foodIcon(x.name,true)}<span class="uut"><span><b>${esc(x.name)}</b> <span class="small muted">${fmtQ(COUNT.has(x.unit)?needQ(x.qty,x.unit):roundUp(x.qty,x.unit),x.unit)} · ${x.dl<0?"abgelaufen":x.dl===0?"läuft heute ab":"hält bis "+fmtD(x.mhd)+(x.dl===1?" (morgen)":" ("+x.dl+" Tage)")}</span></span>
     <span class="small">${x.uses.length?"eingeplant: "+[...new Set(x.uses.map(u=>DAYS[u.d].slice(0,2)+" "+MEALS[u.m]))].join(", "):`<b class="warn-t">noch nicht eingeplant</b>`}${!x.ok&&x.uses.length?` · <b class="warn-t">${fmtQ(COUNT.has(x.unit)?needQ(x.rest,x.unit):roundUp(x.rest,x.unit),x.unit)} bleiben übrig</b>`:""}</span></span>
     ${x.ok?`<span class="ok-t" title="Wird rechtzeitig verbraucht">${ic("check")}</span>`:`<button class="btn sm" data-a="useup" data-n="${esc(x.name)}">${ic("book")}Rezept dafür</button>`}</div>`).join("")}</section>`;
  h+=`<div class="week" style="--n:${ms.length}"><div class="whead"><span></span>${ms.map(m=>`<span class="eyebrow">${ic(MEAL_IC[m])}${MEALS[m]} <span style="text-transform:none;letter-spacing:0;font-weight:500">· ${esc(eaters(m).map(p=>p.name).join(", "))}</span></span>`).join("")}</div>`;
  for(let d=0;d<7;d++){
    const dt=new Date(ws);dt.setDate(dt.getDate()+d);const today=iso(dt)===todayIso,sp=sportTag(d);
    h+=`<div class="day${today?" today":""}"><div class="dlabel"><b>${DAYS[d]}</b><span>${dt.getDate()}.${dt.getMonth()+1}.${today?" · heute":""}</span>${sp?`<span class="chip ok" title="Sporttag">${ic("flame")}${esc(sp)}</span>`:""}</div>${ms.map(m=>slotHtml(d,m)).join("")}</div>`}
  h+=`</div>`;
  h+=`<div class="stack" style="gap:8px"><div class="eyebrow">${ic("flame")}Energie pro Person, Ø je geplantem Tag</div><div class="household">`+state.household.map(p=>{
    let tot=0,days=0;for(let d=0;d<7;d++){const x=dayKcal(d,p);if(x.n){tot+=x.s;days++}}
    const avg=days?tot/days:0,pct=Math.min(100,Math.round(avg/(+p.kcal||2000)*100));
    return`<div class="pbar"><div class="top"><b>${esc(p.name)}</b><span class="kc">${fmtK(avg)} / ${fmtK(p.kcal)} kcal</span></div><div class="bar"><i style="width:${pct}%"></i></div><span class="small">${pct} % des Bedarfs aus ${Object.keys(MEALS).filter(m=>p.meals[m]).map(m=>MEALS[m]).join(", ")||"keiner Mahlzeit"}. Rest über Snacks, Obst, Getränke.</span></div>`}).join("")+`</div></div>`;
  if(rests&&histOn())h+=`<div class="note warn"><span><b>Reste und Histamin (${esc(histPeople().map(p=>p.name).join(", "))}):</b> Das Abendessen mit Rest für morgen direkt nach dem Kochen portionieren, schnell abkühlen und einfrieren, oder spätestens am nächsten Mittag essen.</span></div>`;
  else if(histOn())h+=`<div class="note warn"><span><b>Histamin-Tipp für ${esc(histPeople().map(p=>p.name).join(", "))}:</b> Histamin entsteht beim Lagern. Koch möglichst frisch, friere Reste direkt ein, und verarbeite Hackfleisch und Fisch am Einkaufstag oder tiefgekühlt.</span></div>`;
  return h+`</div>`};

function reviewHtml(){
  const rv=ui.review;if(!rv)return"";
  const on=rv.items.filter(i=>i.on).length;
  return`<div class="stack" style="gap:8px"><div class="spread"><h3>${ic("check")}${rv.items.length} Artikel erkannt</h3><span class="small muted">${esc(rv.source)}</span></div>
   <span class="small muted">Prüf Namen und Mengen und nimm raus, was nicht in die Vorräte soll.</span>
   <label class="row small" for="rv-date"><b>Einkaufsdatum</b><input type="date" id="rv-date" data-c="rvdate" value="${rv.date}" max="${iso(new Date())}"><span class="muted">${rv.dateFound?"vom Kassenbon übernommen. ":""}Obst und Gemüse bekommen davon ausgehend ein Haltbarkeitsdatum.</span></label>
   <div class="review">${rv.items.map((it,i)=>`<div class="rv${it.on?"":" off"}"><input type="checkbox" data-c="rvon" data-i="${i}" id="rv-on-${i}" ${it.on?"checked":""} aria-label="${esc(it.name)} übernehmen">
    <span class="nm">${foodIcon(it.name,true)}<input class="nmin" list="ingnames" value="${esc(it.name)}" data-c="rvname" data-i="${i}" id="rv-n-${i}" aria-label="Name">${isKnown(it.name)?(histOn()?histBadge(info(it.name).hist,false,true):""):`<span class="chip">neu</span>`}${cantChip(it.name)}${classifyHtml(it.name,"rv"+i)}</span>
    <span class="q"><input type="number" min="0" step="any" value="${it.qty}" data-c="rvq" data-i="${i}" id="rv-q-${i}" aria-label="Menge">${esc(it.unit)}${shelfDays(it.name)!=null?`<span class="chip" title="Geschätzte Haltbarkeit ab Einkauf">bis ${fmtD(autoMhd(it.name,rv.date))}</span>`:""}</span></div>`).join("")}</div>
   <div class="row"><button class="btn primary" data-a="rvok"${on?"":" disabled"}>${ic("box")}${on} in Vorräte</button><button class="btn" data-a="rvplan"${on?"":" disabled"}>${ic("sparkle")}Übernehmen und Woche planen</button><button class="btn ghost" data-a="rvcancel">Verwerfen</button></div></div>`}

V.vorrat=()=>{
  const byLoc=(state.settings.pgroup||"loc")==="loc";
  const groups={};state.pantry.forEach(p=>{const c=byLoc?locOf(p):info(p.name).cat;(groups[c]=groups[c]||[]).push(p)});
  const GK=byLoc?LOCS:CATS,GI=byLoc?LOC_IC:CAT_IC;
  let h=`<div class="stack">`;
  if(state.example)h+=`<div class="note"><span>Das sind <b>Beispielvorräte</b>. Leere sie und trag ein, was wirklich bei dir im Schrank steht.</span><button class="btn sm" data-a="clearex" data-confirm="Beispiele wirklich leeren?">${ic("trash")}Beispiele leeren</button></div>`;
  h+=`<div class="cols"><div class="stack"><div class="spread"><div><div class="eyebrow">${ic("box")}Kühlschrank, Schrank, Tiefkühler</div><h2>Vorräte</h2></div>
    <div class="row"><div class="filters" role="group" aria-label="Sortierung"><button class="fchip" aria-pressed="${byLoc}" data-a="pgroup" data-v="loc">${ic("fridge")} Nach Lagerort</button><button class="fchip" aria-pressed="${!byLoc}" data-a="pgroup" data-v="cat">${ic("tag")} Nach Kategorie</button></div>
    <button class="btn" data-a="planpantry">${ic("sparkle")}Woche aus Vorräten planen</button></div></div>
    <span class="small muted">Wenn du im Essensplan „Gekocht“ antippst, werden die Zutaten hier automatisch abgezogen.</span>
    <form class="addform" data-f="padd"><input id="padd" list="ingnames" placeholder="z. B. 500 g Reis oder 3 Zucchini" aria-label="Vorrat hinzufügen" autocomplete="off"><button class="btn primary">${ic("plus")}Hinzufügen</button></form>
    ${state.pantry.length?`<form class="row small" data-f="redate"><label for="redate-d" class="row" style="gap:6px">${ic("calendar")}Einkaufsdatum für alle ohne eigenes Datum</label><input type="date" id="redate-d" value="${iso(new Date())}" max="${iso(new Date())}"><button class="btn sm">Übernehmen</button></form>`:""}`;
  if(!state.pantry.length)h+=`<div class="panel muted">Noch keine Vorräte. Tipp oben ein, was da ist, oder füg rechts deinen Kassenbon-Text ein.</div>`;
  Object.keys(GK).forEach(c=>{if(!groups[c])return;
    h+=`<div class="group"><h3>${ic(GI[c])}${GK[c]} <span class="small muted">${groups[c].length}</span></h3>`+groups[c].sort((a,b)=>a.name.localeCompare(b.name,"de")).map(p=>{
      const i=info(p.name),dl=daysLeft(p.mhd);
      return`<div class="item pitem"><div class="nm">${foodIcon(p.name)}${ING_BY[p.name]?`<strong>${esc(p.name)}</strong>`:`<input class="nmin" value="${esc(p.name)}" data-c="rename" data-n="${esc(p.name)}" id="pr-${p.id}" aria-label="Name von ${esc(p.name)} ändern">`}${histOn()?histBadge(i.hist,false,true):""}${cantChip(p.name)}${ING_BY[p.name]?"":classifyHtml(p.name,"p")}${dl!=null&&dl<=3?`<span class="chip bad">${dl<0?"abgelaufen":dl===0?"heute verbrauchen":"noch "+dl+" Tag"+(dl>1?"e":"")}</span>`:""}${p.bought?`<span class="small muted">gekauft ${fmtD(p.bought)}${p.mhdAuto?" · Haltbarkeit geschätzt":""}</span>`:""}<select class="locsel" data-c="ploc" data-id="${p.id}" id="l-${p.id}" aria-label="Lagerort ${esc(p.name)}">${Object.entries(LOCS).map(([k,l])=>`<option value="${k}"${locOf(p)===k?" selected":""}>${k==="raum"?"Raumtemperatur":l}</option>`).join("")}</select></div>
      <div class="qty"><input type="number" min="0" step="any" value="${p.qty}" data-c="pqty" data-id="${p.id}" id="q-${p.id}" aria-label="Menge ${esc(p.name)}"><span>${esc(p.unit)}</span></div>
      <input type="date" class="mhd${dl!=null&&dl<=3?" soon":""}" value="${p.mhd||""}" data-c="pmhd" data-id="${p.id}" id="m-${p.id}" aria-label="Mindesthaltbarkeit ${esc(p.name)}" title="Mindesthaltbar bis">
      <button class="btn ghost sm del" data-a="pdel" data-id="${p.id}" aria-label="${esc(p.name)} entfernen">${ic("x")}</button></div>`}).join("")+`</div>`});
  h+=`</div><aside class="panel stack"><div><div class="eyebrow">${ic("receipt")}Einkauf übernehmen</div><h3>Kassenbon oder Einkaufszettel</h3>
    <p class="small muted" style="margin:6px 0 0">Füg den Text ein oder lad eine Textdatei hoch. Du siehst danach eine Prüfliste, bevor etwas in die Vorräte geht.</p></div>
    <div class="drop" data-drop="pantry"><div class="row"><label class="btn">${ic("upload")}Textdatei hochladen<input type="file" accept=".txt,.csv,.text" multiple data-c="fpantry" id="f-pantry"></label></div>
     <span class="small muted">Text (.txt) oder Tabelle (.csv). Fotos von Kassenbons kann diese App nicht lesen.</span></div>
    <textarea id="paste" data-i="paste" rows="7" aria-label="Einkaufszettel oder Kassenbon-Text" placeholder="Einkaufszettel oder Kassenbon-Text, z. B.&#10;1 kg Kartoffeln&#10;2 Zucchini&#10;HAEHNCHENBRUSTFIL. 400G   4,99 A&#10;Milch">${esc(ui.paste||"")}</textarea>
    <div class="row"><button class="btn primary" data-a="import">${ic("check")}Erkennen</button></div>
    ${ui.pmsg?`<div class="note ${ui.pmsg.bad?"bad":""} small"><span>${ui.pmsg.t}</span></div>`:""}
    ${reviewHtml()}</aside></div></div>`;
  return h};

V.einkauf=()=>{
  const list=shoppingList(),groups={};
  list.forEach(i=>{const c=info(i.name).cat;(groups[c]=groups[c]||[]).push(i)});
  const open=list.filter(i=>!state.checked[i.key]).length,done=list.length-open;
  const sg=suggestions(list);
  let h=`<div class="cols"><div class="stack"><div class="spread"><div><div class="eyebrow">${ic("cart")}${state.settings.shopScope==="both"?`Für diese und nächste Woche · KW ${shopWeeks().map(k=>isoWeek(parseIso(k))).join(" + ")}`:`Für ${weekLabel().toLowerCase()} · KW ${isoWeek(parseIso(state.weekStart))}`}</div><h2>Einkaufszettel</h2>
   <div class="filters" role="group" aria-label="Zeitraum" style="margin-top:8px"><button class="fchip" data-a="shopscope" data-v="week" aria-pressed="${state.settings.shopScope!=="both"}">${weekLabel()}</button><button class="fchip" data-a="shopscope" data-v="both" aria-pressed="${state.settings.shopScope==="both"}">Diese + nächste Woche</button></div></div>
   <div class="toolbar"><button class="btn" data-a="copy">${ic("copy")}Kopieren</button><button class="btn" data-a="dlshop">${ic("download")}.txt</button><button class="btn" data-a="csvshop">${ic("download")}Excel</button><button class="btn ghost" data-a="sclear" data-confirm="Alle Artikel entfernen?"${list.length?"":" disabled"}>${ic("trash")}Leeren</button><button class="btn primary" data-a="transfer"${done?"":" disabled"}>${ic("box")}${done} Gekaufte in Vorräte</button></div></div>
   <form class="addform" data-f="sadd"><input id="sadd" list="ingnames" placeholder="Extra-Artikel, z. B. 2 l Haferdrink" aria-label="Artikel hinzufügen" autocomplete="off"><button class="btn">${ic("plus")}Hinzufügen</button></form>`;
  if(sg.length)h+=`<div class="stack" style="gap:6px"><span class="eyebrow">${ic("sparkle")}Vorschläge</span><div class="sugg">${sg.map(s=>`<button class="sg" data-a="suggest" data-n="${esc(s.name)}" data-q="${s.q}" data-u="${esc(s.u)}"><b>${foodIcon(s.name,true)}${esc(s.name)} <span class="muted" style="font-weight:500">${fmtQ(s.q,s.u)}</span></b><span>${esc(s.why)}</span></button>`).join("")}</div></div>`;
  const hid=shoppingList(true).filter(i=>i.auto).length-list.filter(i=>i.auto).length;
  if(!list.length)h+=`<div class="note ok"><span>Nichts zu kaufen.${hid?"":" Alles für die geplanten Gerichte ist vorrätig."}</span></div>`;
  if(hid)h+=`<div class="note small"><span>${hid} Artikel für den Essensplan ausgeblendet. Sie kommen wieder, wenn du mehr davon brauchst.</span><button class="btn sm" data-a="sunhide">${ic("refresh")}Wieder zeigen</button></div>`;
  Object.keys(CATS).forEach(c=>{if(!groups[c])return;
    h+=`<div class="group"><h3>${ic(CAT_IC[c])}${CATS[c]}</h3>`+groups[c].map(i=>{const inf=info(i.name),ck=!!state.checked[i.key];
      return`<div class="item sitem${ck?" done":""}" data-a="stoggle" data-k="${esc(i.key)}" role="checkbox" aria-checked="${ck}" tabindex="0">
       <input type="checkbox" ${ck?"checked":""} tabindex="-1" aria-hidden="true">
       <div class="nm">${foodIcon(i.name)}<strong>${esc(i.name)}</strong>${histOn()&&inf.hist!=null&&inf.hist>=1?histBadge(inf.hist,false,true):""}${cantChip(i.name)}<span class="small muted">${esc([...i.from].slice(0,2).join(", "))}${i.from.size>2?" …":""}</span></div>
       <span class="row"><span class="q">${fmtQ(i.q,i.unit)}</span>${i.auto?`<button class="btn ghost sm" data-a="sdis" data-k="${esc(i.key)}" data-q="${i.q}" aria-label="${esc(i.name)} nicht kaufen" title="Nicht kaufen">${ic("x")}</button>`:`<button class="btn ghost sm" data-a="sdel" data-id="${i.id}" aria-label="${esc(i.name)} entfernen">${ic("x")}</button>`}</span></div>`}).join("")+`</div>`});
  h+=`<textarea id="shoptext" rows="6" hidden readonly>${esc(shopText())}</textarea></div>
   <aside class="panel stack small"><h3>So entsteht der Zettel</h3>
   <span class="muted">Der Zettel rechnet automatisch aus, was die geplanten Gerichte für alle Esser:innen brauchen, und zieht ab, was schon in den Vorräten steht. Gekochte Gerichte zählen nicht mehr mit.</span>
   <span class="muted">Die <b>Vorschläge</b> zeigen leeren Grundvorrat, Zutaten, mit denen ein weiteres Rezept komplett wäre, und was gerade Saison hat.</span>
   <span class="muted">Hak ab, was im Wagen liegt. Danach übernimmt <b>Gekaufte in Vorräte</b> alles in deinen Bestand.</span>
   ${histOn()?`<span class="muted"><b>Beim Einkauf:</b> Fisch und Fleisch tiefgekühlt oder ganz frisch kaufen und am selben Tag verarbeiten.</span>`:""}</aside></div>`;
  return h};
function shopText(){return shoppingList().filter(i=>!state.checked[i.key]).map(i=>"- "+fmtQ(i.q,i.unit)+" "+i.name).join("\n")}

V.rezepte=()=>{
  const rim=ui.rimport;
  return`<div class="stack"><div class="spread"><div><div class="eyebrow">${ic("book")}${allRecipes().length} Gerichte</div><h2>Rezepte</h2></div>
   <div class="row"><input id="rsearch" data-i="rsearch" type="search" placeholder="Suchen, z. B. Kürbis" value="${esc(ui.rq)}" aria-label="Rezepte durchsuchen">
   <button class="btn primary" data-a="newrecipe">${ic("plus")}Neues Rezept</button><button class="btn" data-a="rexport">${ic("download")}Exportieren</button></div></div>
   <div class="filters">${[["passt","Passt für alle"],...state.household.filter(p=>p.hist.on||Object.values(p.avoid).some(Boolean)).map(p=>["p:"+p.id,"Passt für "+p.name]),["alle","Alle"],["f","Frühstück"],["ma","Hauptgerichte"],...(bereichAn("sport")?[["sport","Für Sporttage"]]:[]),["vorrat","Meiste Zutaten da"],["eigene","Eigene & importierte"]].map(([k,l])=>`<button class="fchip" aria-pressed="${ui.rf===k}" data-a="rf" data-v="${k}">${l}</button>`).join("")}</div>
   <div class="rgrid" id="rlist">${recipeList()}</div>
   <section class="panel stack" id="rimp"><div><div class="eyebrow">${ic("upload")}Importieren</div><h3>Rezepte aus Dateien übernehmen</h3></div>
    <div class="drop" data-drop="recipe"><div class="row"><label class="btn primary">${ic("file")}Dateien wählen<input type="file" multiple accept=".json,.txt,.md,.csv,.html,.htm" data-c="frecipe" id="f-recipe"></label></div>
     <span class="small muted">Unterstützt: <code>.txt</code> und <code>.md</code> (Titel, Zutaten, Zubereitung), <code>.csv</code> (Spalten Rezept; Menge; Einheit; Zutat), <code>.json</code> (Wochentisch-Export oder schema.org/Recipe), <code>.html</code> (gespeicherte Rezeptseite).</span></div>
    <textarea id="rpaste" rows="6" placeholder="Oder Rezepttext einfügen:&#10;# Omas Kartoffelsuppe&#10;Für 4 Portionen&#10;Zutaten&#10;800 g Kartoffeln&#10;1 Stange Lauch&#10;Zubereitung&#10;Alles klein schneiden …" aria-label="Rezepttext" data-i="rpaste">${esc(ui.rpaste||"")}</textarea>
    <div class="row"><button class="btn primary" data-a="rparse">${ic("check")}Erkennen</button></div>
    ${rim&&rim.msg?`<div class="note ${rim.bad?"bad":""} small"><span>${rim.msg}</span></div>`:""}
    ${rim&&rim.items.length?`<div class="stack" style="gap:6px"><h3>${rim.items.length} Rezept${rim.items.length>1?"e":""} gefunden</h3><div class="review">${rim.items.map((r,i)=>{const unk=r.ingr.filter(e=>!ING_BY[e[0]]).length;
      return`<div class="rimrow${r.on?"":" off"}"><div class="rv"><input type="checkbox" data-c="rimon" data-i="${i}" id="ri-${i}" ${r.on?"checked":""} aria-label="${esc(r.name)} importieren"><span class="nm"><span class="thumb" style="width:34px;height:34px">${dishSVG(r,true)}</span><input class="nmin" value="${esc(r.name)}" data-c="rimname" data-i="${i}" id="rin-${i}" aria-label="Rezeptname"></span>
      <select data-c="rimmeal" data-i="${i}" id="rim-${i}" aria-label="Mahlzeit"><option value="ma"${r.meals==="ma"?" selected":""}>Hauptgericht</option><option value="f"${r.meals==="f"?" selected":""}>Frühstück</option><option value="fma"${r.meals==="fma"?" selected":""}>Alle</option></select></div>
      <div class="row small" style="gap:6px;padding:2px 8px 0 34px">${histOn()?recipeBadge(r):""}${allowed(r)?"":`<span class="chip bad">${esc(reasons(r).join(" · "))}</span>`}</div>
      <details class="riz"${ui.rimOpen===i?" open":""} data-i="${i}"><summary class="small">${r.ingr.length} Zutaten${unk?`, <b>${unk} unbekannt</b>`:""}: Namen prüfen und anpassen</summary>
       <div class="review" style="max-height:none">${r.ingr.map((e,j)=>`<div class="rv">${foodIcon(e[0],true)}<input class="nmin" list="ingnames" value="${esc(e[0])}" data-c="riname" data-i="${i}" data-j="${j}" id="rz-${i}-${j}" aria-label="Zutat"><span class="q">${fmtQ(e[1],ingUnit(e))}${ING_BY[e[0]]?"":` <span class="chip">neu</span>`}</span></div>`).join("")}</div></details></div>`}).join("")}</div>
      <div class="row"><button class="btn primary" data-a="rimok">${ic("plus")}${rim.items.filter(r=>r.on).length} importieren</button><button class="btn ghost" data-a="rimcancel">Verwerfen</button></div><span class="small muted">Mengen werden auf 2 Normalportionen umgerechnet.</span></div>`:""}
   </section></div>`};
function recipeList(){
  const q=ui.rq.toLowerCase().trim();
  let rs=allRecipes().filter(r=>!q||r.name.toLowerCase().includes(q)||r.ingr.some(e=>e[0].toLowerCase().includes(q)));
  if(ui.rf==="passt")rs=rs.filter(allowed);
  if(ui.rf.startsWith("p:")){const p=state.household.find(x=>"p:"+x.id===ui.rf);if(p)rs=rs.filter(r=>allowedFor(r,[p]))}
  if(ui.rf==="f")rs=rs.filter(r=>r.meals.includes("f"));
  if(ui.rf==="ma")rs=rs.filter(r=>/[ma]/.test(r.meals));
  if(ui.rf==="sport")rs=rs.filter(r=>isQuick(r)||isProtein(r)).sort((a,b)=>(isQuick(b)+isProtein(b))-(isQuick(a)+isProtein(a)));
  if(ui.rf==="eigene")rs=rs.filter(r=>r.custom);
  if(ui.rf==="vorrat")rs=rs.slice().sort((a,b)=>{const ca=coverage(a),cb=coverage(b);return cb.have/cb.total-ca.have/ca.total});
  if(!rs.length)return`<div class="panel muted">Keine Rezepte gefunden.</div>`;
  return rs.map(r=>{const c=coverage(r),ok=allowed(r),fl=recipeFlags(r),k=rKcal(r);
    return`<article class="rcard${ok?"":" no"}"><div class="rimg">${recipeImg(r)}<button class="rimgbtn" data-a="view" data-id="${r.id}" aria-label="${esc(r.name)} öffnen"></button><span class="phtag">Illustration</span></div>
     <div class="spread" style="align-items:flex-start;flex-wrap:nowrap"><h3><button class="rlink" data-a="view" data-id="${r.id}">${esc(r.name)}</button></h3>${histOn()?recipeBadge(r):""}</div>
     <div class="row" style="gap:5px">${r.meals.split("").map(m=>`<span class="chip">${ic(MEAL_IC[m])}${MEALS[m]}</span>`).join("")}<span class="chip kc">${ic("flame")}${k.unk?"~":""}${fmtK(k.k)} kcal</span>${sportBadges(r)}${fl.map(f=>`<span class="chip${anyAvoid(f)?" bad":""}">${ALLERG[f]}</span>`).join("")}${r.custom?`<span class="chip">eigenes</span>`:""}${r.edited?`<span class="chip">bearbeitet</span>`:""}</div>
     ${ok?"":`<span class="chip bad" style="align-self:flex-start">${esc(reasons(r).join(" · "))}</span>`}
     <div><div class="small muted">${c.have} von ${c.total} Zutaten vorrätig</div><div class="bar"><i style="width:${Math.round(c.have/c.total*100)}%"></i></div></div>
     <div class="portions">${state.household.map(p=>`<span>${esc(p.name)}: ${trim(fac(p))} Port. ≈ ${fmtK(k.k*fac(p))} kcal</span>`).join("")}</div>
     <div class="row" style="gap:6px;margin-top:auto"><button class="btn sm primary" data-a="view" data-id="${r.id}">${ic("book")}Rezept öffnen</button><button class="btn sm" data-a="viewplace" data-id="${r.id}">${ic("calendar")}Einplanen</button><button class="btn sm" data-a="edit" data-id="${r.id}">Bearbeiten</button></div></article>`}).join("")}

/* Personen & Verträglichkeit (im Reiter Einstellungen) */
function fixedRow(p){if(!p.meals.f)return"";const f=p.fixed&&p.fixed.f||{};
  return`<div class="meals"><label class="row" style="gap:8px" for="pf-${p.id}">${ic("cup")}<b>Frühstück</b></label><select data-c="pfixed" data-id="${p.id}" data-k="f" id="pf-${p.id}"><option value="">wechselnd, wird geplant</option>${allRecipes().filter(r=>r.meals.includes("f")).map(r=>`<option value="${r.id}"${f.id===r.id?" selected":""}>immer: ${esc(r.name)}</option>`).join("")}</select>
   ${f.id?`<select data-c="pfixdays" data-id="${p.id}" data-k="f" id="pfd-${p.id}" aria-label="An welchen Tagen"><option value="wd"${f.days!=="all"?" selected":""}>Mo–Fr, Wochenende wird geplant</option><option value="all"${f.days==="all"?" selected":""}>jeden Tag</option></select>`:""}</div>`}
function personenHtml(){
  const S=state.settings;
  return`<section class="panel stack"><h3>${ic("users")}Personen im Haushalt</h3>
    <span class="small muted">Die Personen gelten für Essen (Portionen nach Tagesbedarf, 2.000 kcal = eine Normalportion) und für die Aufgabenverteilung im Haushalt.</span>
    ${state.household.map(p=>`<div class="person">
      <label class="f">Name<input id="pn-${p.id}" value="${esc(p.name)}" data-c="pname" data-id="${p.id}" maxlength="30"></label>
      <label class="f">Tagesbedarf (kcal)<span class="kcrow"><input type="number" min="800" max="5000" step="50" id="pk-${p.id}" value="${p.kcal}" data-c="pkcal" data-id="${p.id}">
        <select data-c="ppreset" data-id="${p.id}" id="pp-${p.id}" aria-label="Richtwert wählen"><option value="">Richtwert …</option>${PRESETS.map(([k,l])=>`<option value="${k}">${l} · ${fmtK(k)}</option>`).join("")}</select></span></label>
      <button class="btn ghost sm" data-a="pdelp" data-id="${p.id}" aria-label="${esc(p.name)} entfernen"${state.household.length<2?" disabled":""}>${ic("trash")}</button>
      <div class="meals">${Object.entries(MEALS).map(([k,l])=>`<label><input type="checkbox" id="pm-${p.id}-${k}" data-c="pmeal" data-id="${p.id}" data-k="${k}" ${p.meals[k]?"checked":""}>${ic(MEAL_IC[k])}${l}</label>`).join("")}</div>
      <div class="meals"><label class="row" style="gap:8px">${ic("shield")}Histamin
        <select data-c="phist" data-id="${p.id}" id="ph-${p.id}"><option value="off"${!p.hist.on?" selected":""}>keine Intoleranz</option><option value="0"${p.hist.on&&p.hist.max==0?" selected":""}>Streng: nur gut verträglich</option><option value="1"${p.hist.on&&p.hist.max==1?" selected":""}>Normal: auch mäßig</option><option value="2"${p.hist.on&&p.hist.max>=2?" selected":""}>Nur markieren</option></select></label>
        ${Object.keys(ALLERG).map(k=>`<label><input type="checkbox" id="pa-${p.id}-${k}" data-c="pavoid" data-id="${p.id}" data-k="${k}" ${p.avoid[k]?"checked":""}>${ALLERG_LONG[k]}</label>`).join("")}</div>${fixedRow(p)}</div>`).join("")}
    <div class="row"><button class="btn" data-a="paddp">${ic("plus")}Person hinzufügen</button></div>
    <label class="opt"><input type="checkbox" id="s-subs" data-c="subs" ${S.subs!==false?"checked":""}><span><b>Ähnliche Produkte als Ersatz zählen</b><small>z. B. Putenbrust statt Hähnchenbrust, Rapsöl statt Olivenöl, Hirse statt Reis.</small></span></label>
    <label class="opt"><input type="checkbox" id="s-left" data-c="leftdef" ${S.leftoverDefault?"checked":""}><span><b>Mittagessen aus Resten vom Vorabend</b><small>Einmal kochen, zweimal essen: Das Abendessen wird größer gekocht, der Rest ist am nächsten Tag das Mittagessen.</small></span></label>
    <small class="muted">Richtwerte grob nach DGE. Die Histamin-Einstufung ist vereinfacht (SIGHI-Liste) und ersetzt keine ärztliche Beratung.</small></section>
   <section class="panel stack"><div><div class="eyebrow">Nachschlagen</div><h3>Zutaten-Ampel</h3></div>
    <input type="search" id="isearch" data-i="isearch" placeholder="Zutat suchen" value="${esc(ui.iq)}" aria-label="Zutat suchen">
    <div id="ilist" class="ilist" style="max-height:420px;overflow:auto">${ingList()}</div></section>`}
function ingList(){
  const q=ui.iq.toLowerCase().trim();
  const rows=ING.filter(i=>!q||i.name.toLowerCase().includes(q)||i.al.some(a=>a.includes(q))).sort((a,b)=>a.hist-b.hist||a.name.localeCompare(b.name,"de"));
  const cust=Object.keys(state.customIng).filter(n=>!q||n.toLowerCase().includes(q)).sort((a,b)=>a.localeCompare(b,"de"));
  let h="";
  if(cust.length)h+=`<div class="eyebrow" style="margin:4px 0">Eigene Lebensmittel</div>`+cust.map(n=>`<div class="irow"><span class="r">${foodIcon(n,true)}<input class="nmin" value="${esc(n)}" data-c="rename" data-n="${esc(n)}" id="ir-${hashS(n)}" aria-label="Name von ${esc(n)} ändern"></span><span class="r">${classifyHtml(n,"il")}<button class="btn ghost sm" data-a="cingdel" data-n="${esc(n)}" aria-label="Einstufung von ${esc(n)} löschen">${ic("x")}</button></span></div>`).join("")+`<div class="eyebrow" style="margin:12px 0 4px">Bekannte Lebensmittel</div>`;
  if(!rows.length)return h+`<span class="muted small">Nicht in der Liste.</span>`;
  return h+rows.map(i=>`<div class="irow"><span class="r">${foodIcon(i.name,true)}${esc(i.name)} ${i.flags.map(f=>`<span class="chip${anyAvoid(f)?" bad":""}">${ALLERG[f]}</span>`).join(" ")}</span><span class="r"><span class="small muted">${i.kc!=null?fmtK(i.kc)+" kcal/"+(i.unit==="g"||i.unit==="ml"?"100 "+i.unit:i.unit):""}</span>${(()=>{const cur=info(i.name).hist,ov=state.histOv[i.name]!=null;return`<select class="hsel h${cur}" data-c="histov" data-n="${esc(i.name)}" id="ho-${hashS(i.name)}" aria-label="Histamin-Stufe von ${esc(i.name)}">${HIST_TXT.map((t,k)=>`<option value="${k}"${cur===k?" selected":""}>${t}${k===i.hist&&ov?" (Standard)":""}</option>`).join("")}</select>${ov?`<button class="btn ghost sm" data-a="histreset" data-n="${esc(i.name)}" aria-label="${esc(i.name)} zurücksetzen">${ic("refresh")}</button>`:""}`})()}</span></div>`).join("")}

/* ---------- Dialoge ---------- */
function renderModal(){
  const el=document.getElementById("modal");
  if(ui.away){el.innerHTML=awayHtml();return}
  if(ui.useup){el.innerHTML=useupHtml();return}
  if(ui.edit){el.innerHTML=editHtml();return}
  if(ui.view){const h=viewHtml();el.innerHTML=h;if(h){const b=el.querySelector(".sheet header .btn");if(b)b.focus({preventScroll:true})}return}
  if(!ui.picker){el.innerHTML="";return}
  const {d,m,all}=ui.picker,sp=m!=="f"&&sportTag(d);
  let rs=allRecipes().filter(r=>r.meals.includes(m));
  const ppl=slotPeople(d,m),hidden=rs.filter(r=>!allowedFor(r,ppl)).length;
  if(!all)rs=rs.filter(r=>allowedFor(r,ppl));
  const sc=mealScale(d,m)||stdScale();
  const bonus=r=>sp?(isQuick(r)+isProtein(r))*.4:0;
  rs=rs.map(r=>({r,c:coverage(r,sc)})).sort((a,b)=>(b.c.have/b.c.total+bonus(b.r))-(a.c.have/a.c.total+bonus(a.r)));
  el.innerHTML=`<div class="modal" data-a="close"><div class="sheet" role="dialog" aria-modal="true" aria-label="Gericht wählen" data-stop>
   <header><div><div class="eyebrow">${ic(MEAL_IC[m])}${DAYS[d]} · ${MEALS[m]}</div><h3>Gericht wählen</h3></div><button class="btn ghost" data-a="close" aria-label="Schließen">${ic("x")}</button></header>
   <div class="body">${sp?`<div class="note ok small" style="margin:4px 4px 8px"><span>${ic("flame")}Sporttag (${esc(sp)}): schnelle und eiweißreiche Gerichte stehen oben.</span></div>`:""}${rs.map(({r,c})=>{const ok=allowedFor(r,ppl),k=rKcal(r);return`<button class="pick" data-a="choose" data-id="${r.id}"><span class="l2"><span class="thumb">${recipeImg(r,true)}</span><span class="l"><b>${esc(r.name)}</b><span class="small muted">${c.have} von ${c.total} Zutaten da · ${k.unk?"~":""}${fmtK(k.k)} kcal${ok?"":` · <span style="color:var(--bad)">${esc(reasons(r,ppl)[0])}</span>`}</span>${sp?`<span class="row" style="gap:4px">${sportBadges(r)}</span>`:""}</span></span>${histOn()?recipeBadge(r):""}</button>`}).join("")||`<p class="muted" style="padding:10px">Keine passenden Gerichte. Leg unter Rezepte eigene an oder importiere welche.</p>`}
   ${(()=>{const o=[0,1,2,3,4,5,6].filter(x=>x!==d&&(state.plan[x][m]||(m==="m"&&state.leftover[x])));
      return o.length?`<div class="eyebrow" style="padding:14px 10px 4px">${ic("refresh")}Mit anderem Tag tauschen</div>`+o.map(x=>{const rr=m==="m"&&state.leftover[x]?null:recipe(state.plan[x][m]);
        return`<button class="pick" data-a="swapday" data-d2="${x}"><span class="l2"><span class="thumb">${rr?recipeImg(rr,true):ic("repeat")}</span><span class="l"><b>${DAYS[x]}</b><span class="small muted">${rr?esc(rr.name):"Reste vom Vorabend"}</span></span></span></button>`}).join(""):""})()}
   ${hidden?`<div style="padding:10px"><button class="btn sm" data-a="pickall">${all?"Nur passende zeigen":hidden+" unpassende auch zeigen"}</button></div>`:""}</div></div></div>`;
  const first=el.querySelector(".pick");if(first)first.focus({preventScroll:true});
}
function stepList(t){t=String(t||"").trim();if(!t)return[];let a=t.split(/\n+/).map(s=>s.replace(/^\s*(\d+[.)]|[-*•])\s*/,"").trim()).filter(Boolean);
  if(a.length===1)a=a[0].split(/(?<=[.!])\s+(?=[A-ZÄÖÜ])/).filter(Boolean);return a}
function placeHtml(r){const ms=activeMeals(),ws=parseIso(state.weekStart);
  return`<div class="place"><div class="spread"><h3>${ic("calendar")}Wann soll es „${esc(r.name)}“ geben?</h3><button class="btn ghost sm" data-a="placeopen" aria-label="Einplanen schließen">${ic("x")}</button></div>
   <span class="small muted">Tipp auf einen Platz. Belegte Plätze werden ersetzt.</span>
   <div class="pgrid" style="--n:${ms.length}"><span></span>${ms.map(m=>`<span class="eyebrow">${ic(MEAL_IC[m])}${MEALS[m]}</span>`).join("")}
   ${[0,1,2,3,4,5,6].map(d=>{const dt=new Date(ws);dt.setDate(dt.getDate()+d);
     return`<span class="pday">${DAYS[d].slice(0,2)} <span class="muted">${dt.getDate()}.${dt.getMonth()+1}.</span></span>`+ms.map(m=>{
       const rest=m==="m"&&state.leftover[d]&&lunchSource(d),cur=rest?null:state.plan[d][m]&&recipe(state.plan[d][m]),same=cur&&cur.id===r.id;
       const ok=allowedFor(r,slotPeople(d,m));
       return`<button class="pcell${cur||rest?" taken":""}${same?" same":""}${r.meals.includes(m)?"":" off"}" data-a="place" data-d="${d}" data-m="${m}" title="${DAYS[d]} · ${MEALS[m]}${cur?": "+esc(cur.name):rest?": Reste":""}${ok?"":" (passt nicht für alle)"}">${same?ic("check")+" eingeplant":cur?esc(cur.name):rest?"Reste":"frei"}${ok?"":" !"}</button>`}).join("")}).join("")}</div></div>`}
function useupHtml(){const n=ui.useup;
  const rs=allRecipes().filter(r=>r.ingr.some(e=>usesName(e,n))).map(r=>({r,ok:allowed(r),c:coverage(r)})).sort((a,b)=>b.ok-a.ok||b.c.have/b.c.total-a.c.have/a.c.total);
  return`<div class="modal" data-a="close"><div class="sheet" role="dialog" aria-modal="true" aria-label="Rezepte mit ${esc(n)}" data-stop>
   <header><div><div class="eyebrow">${ic("box")}Verbrauchen</div><h3>Rezepte mit ${esc(n)}</h3></div><button class="btn ghost" data-a="close" aria-label="Schließen">${ic("x")}</button></header>
   <div class="body">${rs.length?rs.map(({r,ok,c})=>`<button class="pick" data-a="viewplace" data-id="${r.id}"><span class="l2"><span class="thumb">${recipeImg(r,true)}</span><span class="l"><b>${esc(r.name)}</b><span class="small muted">${c.have} von ${c.total} Zutaten da${ok?"":` · <span style="color:var(--bad)">${esc(reasons(r)[0]||"")}</span>`}</span></span></span>${histOn()?recipeBadge(r):""}</button>`).join(""):`<p class="muted" style="padding:10px">Kein Rezept mit ${esc(n)} gefunden.</p>`}
   <p class="small muted" style="padding:6px 10px">Wähl ein Rezept und dann einen Tag vor dem Ablaufdatum.</p></div></div></div>`}
function awayHtml(){const{d,m,ids,note}=ui.away,cur=state.away[d+"-"+m],ppl=eaters(m);
  return`<div class="modal" data-a="close"><div class="sheet" role="dialog" aria-modal="true" aria-label="Auswärts essen" data-stop>
   <header><div><div class="eyebrow">${ic(MEAL_IC[m])}${DAYS[d]} · ${MEALS[m]}</div><h3>${ic("out")}Auswärts essen</h3></div><button class="btn ghost" data-a="close" aria-label="Schließen">${ic("x")}</button></header>
   <div class="body"><div class="stack" style="padding:8px">
    <div class="stack" style="gap:8px"><b class="small">Wer isst auswärts?</b>${ppl.map(p=>`<label class="opt"><input type="checkbox" data-c="awayp" data-id="${p.id}" id="aw-${p.id}" ${ids.includes(p.id)?"checked":""}><span>${esc(p.name)}</span></label>`).join("")}</div>
    <label class="stack" style="gap:6px" for="aw-note"><b class="small">Wo? (optional)</b><input id="aw-note" data-c="awaynote" value="${esc(note)}" placeholder="z. B. Restaurant, Kantine, bei Oma" maxlength="40"></label>
    <div class="filters">${["Restaurant","Kantine","Einladung","Lieferdienst","Unterwegs"].map(t=>`<button class="fchip" data-a="awaypreset" data-v="${t}" aria-pressed="${note===t}">${t}</button>`).join("")}</div>
    <span class="small muted">Für die gewählten Personen wird hier nichts gekocht, geplant oder eingekauft.</span>
   </div></div>
   <footer>${cur?`<button class="btn ghost" data-a="awayrm" data-d="${d}" data-m="${m}">${ic("trash")}Entfernen</button>`:""}<button class="btn" data-a="close">Abbrechen</button><button class="btn primary" data-a="awaysave"${ids.length?"":" disabled"}>${ic("check")}Speichern</button></footer></div></div>`}
function viewHtml(){
  const v=ui.view,r=recipe(v.id);if(!r){ui.view=null;return""}
  const inSlot=v.d!=null&&v.m,sc=inSlot?(mealScale(v.d,v.m)||stdScale()):stdScale(),ppl=inSlot?slotPeople(v.d,v.m):state.household;
  const hi=recipeHist(r),k=rKcal(r),ok=allowedFor(r,ppl),steps=stepList(r.steps),fl=recipeFlags(r);
  const rest=inSlot&&v.m==="a"&&v.d<6&&state.leftover[v.d+1];
  const who=inSlot?ppl:state.household;
  return`<div class="modal" data-a="close"><div class="sheet wide" role="dialog" aria-modal="true" aria-label="${esc(r.name)}" data-stop>
   <header><div style="min-width:0"><div class="eyebrow">${inSlot?ic(MEAL_IC[v.m])+DAYS[v.d]+" · "+MEALS[v.m]:ic("book")+"Rezept"}</div><h2>${esc(r.name)}</h2></div><button class="btn ghost" data-a="close" aria-label="Schließen">${ic("x")}</button></header>
   <div class="body">${v.place?placeHtml(r):""}<div class="vimg">${recipeImg(r)}</div>
    <div class="stack" style="padding:0 8px 8px;gap:12px">
     <div class="row" style="gap:5px">${r.meals.split("").map(m=>`<span class="chip">${ic(MEAL_IC[m])}${MEALS[m]}</span>`).join("")}<span class="chip kc">${ic("flame")}${k.unk?"~":""}${fmtK(k.k)} kcal je Normalportion</span>${sportBadges(r)}${histOn()?recipeBadge(r):""}${fl.map(f=>`<span class="chip${anyAvoid(f)?" bad":""}">${ALLERG[f]}</span>`).join("")}${r.custom?`<span class="chip">eigenes</span>`:""}${r.edited?`<span class="chip">bearbeitet</span>`:""}</div>
     ${ok?"":`<div class="note bad small"><span>Passt nicht für ${esc(reasons(r,ppl).join(" · "))}</span></div>`}
     ${histOn()&&((hi.max!=null&&hi.max>=1)||isTol(r))?`<label class="opt small"><input type="checkbox" id="tol-${r.id}" data-c="tol" data-id="${r.id}" ${isTol(r)?"checked":""}><span><b>Wird bei uns gut vertragen</b><small>Die Histamin-Einstufung gilt für dieses Rezept nicht mehr. Allergien gelten weiter.</small></span></label>`:""}
     <div class="note ok small"><span>Mengen für ${trim(sc*2)} Normalportionen: ${who.map(p=>`${esc(p.name)} ${trim(fac(p))} (≈ ${fmtK(k.k*fac(p))} kcal)`).join(", ")}${rest?` <b class="rest-t">plus Rest für morgen Mittag</b>`:""}</span></div>
     <div class="vgrid">
      <section><h3 style="margin-bottom:6px">${ic("cart")}Zutaten</h3>${r.ingr.filter(e=>!isSeasoning(e)).map(e=>{const u=ingUnit(e),need=e[1]*sc,have=enough(e[0],u,need),su=have&&!PRESENCE.has(e[0])?subsUsed(e[0],u,needQ(need,u)):[];
        return`<div class="vi">${foodIcon(e[0],true)}<span>${esc(e[0])}${su.length?` <span class="chip">Ersatz: ${esc(su.join(", "))}</span>`:""}${badIng(e[0],ppl)?` <span class="chip bad">nicht für ${esc(whoCant(e[0],ppl).map(p=>p.name).join(", "))}</span>`:""}</span><span class="q">${PRESENCE.has(e[0])&&u==="ml"?fmtQ(roundUp(need,u),u)+` <span class="small muted" style="font-weight:400">≈ ${Math.max(1,Math.round(need/250))} TL Pulver</span>`:fmtQ(COUNT.has(u)?needQ(need,u):roundUp(need,u),u)}</span><span class="small ${have?"ok-t":"muted"}">${have?ic("check"):"fehlt"}</span></div>`}).join("")}${(()=>{const b=r.ingr.filter(isSeasoning);return b.length?`<div class="small muted" style="margin-top:10px">${ic("jar")} Gewürze &amp; Basics: ${b.map(e=>{const u=ingUnit(e);return esc(e[0])+(u==="Prise"?"":" "+fmtQ(roundUp(e[1]*sc,u),u))}).join(", ")}</div>`:""})()}</section>
      <section><h3 style="margin-bottom:6px">${ic("pot")}Zubereitung</h3>${steps.length?`<ol class="steps">${steps.map(s=>`<li>${esc(s)}</li>`).join("")}</ol>`:`<p class="muted small">Noch keine Zubereitung eingetragen.</p>`}
       ${rest&&histOn()?`<div class="note warn small" style="margin-top:10px"><span>Den Rest für morgen gleich nach dem Kochen portionieren und schnell abkühlen.</span></div>`:""}</section>
     </div></div></div>
   <footer>${inSlot?`<button class="btn" data-a="pick" data-d="${v.d}" data-m="${v.m}">${ic("refresh")}Tauschen</button>`:`<button class="btn" data-a="placeopen" aria-expanded="${!!v.place}">${ic("calendar")}In Essensplan</button>`}<button class="btn primary" data-a="edit" data-id="${r.id}">Bearbeiten</button></footer></div></div>`}
function editHtml(){
  const E=ui.edit;
  return`<div class="modal"><div class="sheet wide" role="dialog" aria-modal="true" aria-label="Rezept bearbeiten">
   <header><div><div class="eyebrow">${ic("book")}${E.isNew?"Neues Rezept":E.custom?"Eigenes Rezept bearbeiten":"Mitgeliefertes Rezept anpassen"}</div><h2>${esc(E.name||"Neues Rezept")}</h2></div><button class="btn ghost" data-a="${E.isNew?"close":"edback"}" aria-label="Abbrechen">${ic("x")}</button></header>
   <div class="body"><div class="stack" style="padding:8px">
    <label class="stack" style="gap:4px" for="ed-name"><b class="small">Name</b><input id="ed-name" data-e="name" value="${esc(E.name)}" maxlength="80" placeholder="z. B. Omas Kartoffelsuppe"></label>
    <div class="row small"><b>Mahlzeiten</b>${Object.entries(MEALS).map(([k,l])=>`<label class="row" style="gap:6px"><input type="checkbox" id="ed-m-${k}" data-e="meal" data-k="${k}" ${E.meals.includes(k)?"checked":""}>${ic(MEAL_IC[k])}${l}</label>`).join("")}</div>
    <div class="row small"><b>Für Sporttage</b><label class="row" style="gap:6px"><input type="checkbox" id="ed-quick" data-e="quick" ${E.quick?"checked":""}>schnell (bis 20 Min.)</label><label class="row" style="gap:6px"><input type="checkbox" id="ed-prot" data-e="protein" ${E.protein?"checked":""}>eiweißreich</label></div>
    <div class="stack" style="gap:6px"><div class="spread"><b class="small">Zutaten</b><span class="small muted">Mengen für 2 Normalportionen. Die App rechnet sie auf deinen Haushalt um.</span></div>
     ${E.ingr.map((x,j)=>`<div class="erow">${foodIcon(x[0]||"?",true)}<input class="en" list="ingnames" id="ed-n-${j}" data-e="iname" data-j="${j}" value="${esc(x[0])}" placeholder="Zutat" aria-label="Zutat ${j+1}">
      <input class="eq" type="number" min="0" step="any" id="ed-q-${j}" data-e="iqty" data-j="${j}" value="${esc(x[1])}" placeholder="Menge" aria-label="Menge ${j+1}">
      <select class="eu" id="ed-u-${j}" data-e="iunit" data-j="${j}" aria-label="Einheit ${j+1}">${[...new Set([...UNITS,x[2]||"g"])].map(u=>`<option${(x[2]||"g")===u?" selected":""}>${esc(u)}</option>`).join("")}</select>
      <button class="btn ghost sm" data-a="edrm" data-j="${j}" aria-label="Zutat ${j+1} entfernen">${ic("trash")}</button></div>`).join("")}
     <div><button class="btn sm" data-a="edadd">${ic("plus")}Zutat hinzufügen</button></div></div>
    <label class="stack" style="gap:4px" for="ed-steps"><b class="small">Zubereitung</b><span class="small muted">Ein Schritt pro Zeile.</span>
     <textarea id="ed-steps" data-e="steps" rows="7" placeholder="Kartoffeln schälen und würfeln.&#10;Lauch in Ringe schneiden …">${esc(E.steps)}</textarea></label>
   </div></div>
   <footer>${!E.isNew&&!E.custom&&E.edited?`<button class="btn ghost" data-a="edreset" data-confirm="Änderungen verwerfen und Original laden?">${ic("refresh")}Original wiederherstellen</button>`:""}${!E.isNew&&E.custom?`<button class="btn ghost" data-a="rdel" data-id="${E.id}" data-confirm="Rezept wirklich löschen?">${ic("trash")}Löschen</button>`:""}
    <button class="btn" data-a="${E.isNew?"close":"edback"}">Abbrechen</button><button class="btn primary" data-a="edsave">${ic("check")}Speichern</button></footer></div></div>`}

/* ---------- Rezept-Import ---------- */
function guessMeal(n){return/frühstück|müsli|porridge|haferbrei|griesbrei|grießbrei|smoothie|pancake|pfannkuchen|overnight|granola|rührei|toast/i.test(n)?"f":"ma"}
function mealCode(v,name){v=String(v||"").toLowerCase().trim();if(/^[fma]{1,3}$/.test(v))return v;if(/früh|break/.test(v))return"f";if(/alle|all/.test(v))return"fma";if(/mittag|lunch/.test(v))return"m";if(/abend|dinner/.test(v))return"a";if(/haupt|main/.test(v))return"ma";return guessMeal(name||"")}
function mkRecipe(name,servings,items,steps,meal){
  const sv=parseFloat(String(servings||"").match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(",","."))||2,f=2/sv;
  const ingr=items.filter(Boolean).map(it=>[it.name,Math.round(it.qty*f*100)/100,it.unit===info(it.name).unit?undefined:it.unit].filter(x=>x!==undefined));
  if(!ingr.length)return null;
  const st=Array.isArray(steps)?steps.join("\n"):String(steps||"");
  return{id:"c"+uid(),name:String(name).trim().slice(0,80)||"Neues Rezept",meals:mealCode(meal,name),ingr,steps:st.trim().slice(0,3000),custom:true,on:true}}
function schemaRecipes(data){
  const out=[];
  const walk=o=>{if(!o||typeof o!=="object")return;if(Array.isArray(o)){o.forEach(walk);return}
    const t=[].concat(o["@type"]||[]);
    if(t.includes("Recipe")){
      const steps=[];const st=x=>{if(!x)return;if(typeof x==="string")steps.push(x.replace(/<[^>]+>/g,"").trim());else if(Array.isArray(x))x.forEach(st);else if(x.itemListElement)st(x.itemListElement);else if(x.text)steps.push(String(x.text).trim())};
      st(o.recipeInstructions);
      const y=Array.isArray(o.recipeYield)?o.recipeYield[0]:o.recipeYield;
      const r=mkRecipe(o.name,y,[].concat(o.recipeIngredient||o.ingredients||[]).map(s=>parseLine(String(s).replace(/<[^>]+>/g,""))),steps,o.recipeCategory);
      if(r)out.push(r)}
    if(o["@graph"])walk(o["@graph"])};
  walk(data);return out}
function ownJson(data){
  const list=Array.isArray(data)?data:(data&&Array.isArray(data.recipes)?data.recipes:null);
  if(!list||!list.length||!list[0]||!Array.isArray(list[0].ingr))return null;
  return list.map(r=>({id:"c"+uid(),name:String(r.name||"Rezept").slice(0,80),meals:mealCode(r.meals,r.name),ingr:r.ingr.filter(e=>Array.isArray(e)&&e[0]).map(e=>[String(e[0]),+e[1]||1].concat(e[2]?[String(e[2])]:[])),steps:String(r.steps||""),custom:true,on:true}))}
function parseCSV(t){
  const first=t.split(/\r?\n/)[0]||"";const cnt=c=>first.split(c).length;
  const d=[";","\t",","].sort((a,b)=>cnt(b)-cnt(a))[0];
  const rows=[];let row=[],cell="",q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
    else if(c==='"')q=true;else if(c===d){row.push(cell);cell=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&t[i+1]==="\n")i++;row.push(cell);rows.push(row);row=[];cell=""}else cell+=c}
  if(cell||row.length){row.push(cell);rows.push(row)}
  return rows.filter(r=>r.some(x=>x.trim()))}
function csvRecipes(t){
  const rows=parseCSV(t);if(rows.length<2)return[];
  const H=rows[0].map(h=>h.trim().toLowerCase());
  const col=(...n)=>H.findIndex(h=>n.some(x=>h.includes(x)));
  const cR=col("rezept","gericht","name","recipe","titel"),cZ=col("zutat","ingredient"),cM=col("menge","anzahl","qty","amount"),cE=col("einheit","unit"),
    cP=col("portion","servings","personen"),cS=col("zubereitung","anleitung","steps","schritte"),cT=col("mahlzeit","meal","kategorie");
  if(cR<0||cZ<0)return[];
  const many=H[cZ].includes("zutaten")||H[cZ].includes("ingredients");
  const groups=new Map();
  rows.slice(1).forEach(r=>{const n=(r[cR]||"").trim();if(!n)return;
    const g=groups.get(n)||{name:n,items:[],sv:"",st:"",meal:""};
    if(many)(r[cZ]||"").split(/\s*\|\s*|\n/).forEach(z=>{const it=parseLine(z);if(it)g.items.push(it)});
    else{const z=(r[cZ]||"").trim();if(z){const it=cM>=0?normalizeItem(z,parseFloat(String(r[cM]).replace(",","."))||null,cE>=0?r[cE]:null):parseLine(z);if(it)g.items.push(it)}}
    if(cP>=0&&r[cP])g.sv=r[cP];if(cS>=0&&r[cS])g.st=r[cS];if(cT>=0&&r[cT])g.meal=r[cT];
    groups.set(n,g)});
  return[...groups.values()].map(g=>mkRecipe(g.name,g.sv,g.items,g.st,g.meal||null)).filter(Boolean)}
function textRecipes(t){
  t=t.replace(/\r/g,"");
  let blocks=/^#\s/m.test(t)?t.split(/^(?=#\s)/m):t.split(/\n\s*(?:-{3,}|={3,}|\*{3,})\s*\n/);
  blocks=blocks.map(b=>b.trim()).filter(Boolean);
  return blocks.map(b=>{
    const lines=b.split("\n").map(l=>l.trim());
    let name="",sv=null,mode=null;const items=[],steps=[];
    for(const raw of lines){
      if(!raw)continue;
      const l=raw.replace(/^#+\s*/,"").replace(/\*\*/g,"");
      if(!name){name=l.replace(/^rezept:\s*/i,"");continue}
      let m;
      if((m=l.match(/(?:für\s*)?(\d+)\s*(?:portionen|personen|pers\.|stück|servings)/i))&&l.length<40){sv=m[1];continue}
      if(/^(zutaten|ingredients)\b[^.]{0,30}:?$/i.test(l)){mode="i";continue}
      if(/^(zubereitung|anleitung|so geht'?s|schritte|instructions|method|zubereiten)\b[^.]{0,20}:?$/i.test(l)){mode="s";continue}
      const step=/^\d+[.)]\s/.test(l);
      if(mode==="s"||step||l.length>=70){steps.push(l.replace(/^\d+[.)]\s*/,""));continue}
      const it=parseLine(l);
      if(mode==="i"||/^([-*•]|\d|½|¼|¾)/.test(raw)||(it&&it.known)){if(it)items.push(it)}
      else steps.push(l)}
    return mkRecipe(name,sv,items,steps,null)}).filter(Boolean)}
async function readRecipeFile(f){
  const n=f.name.toLowerCase(),t=await f.text();
  if(n.endsWith(".json")){let d;try{d=JSON.parse(t)}catch(e){throw new Error(f.name+": keine gültige JSON-Datei")}
    return ownJson(d)||schemaRecipes(d)}
  if(n.endsWith(".csv"))return csvRecipes(t);
  if(n.endsWith(".html")||n.endsWith(".htm")){
    const doc=new DOMParser().parseFromString(t,"text/html");const out=[];
    doc.querySelectorAll('script[type="application/ld+json"]').forEach(s=>{try{out.push(...schemaRecipes(JSON.parse(s.textContent)))}catch(e){}});
    if(out.length)return out;
    return textRecipes((doc.querySelector("h1")?.textContent||"Rezept")+"\n"+(doc.body?.innerText||doc.body?.textContent||""))}
  return textRecipes(t)}

/* ---------- Aktionen ---------- */
function startReview(items,source,date){
  if(!items.length){ui.pmsg={t:"Keine Artikel erkannt. Schreib eine Zeile pro Artikel.",bad:true};ui.review=null;return}
  items.forEach(i=>{if(i.on===undefined)i.on=true});
  ui.review={source,items,date:date||iso(new Date()),dateFound:!!date};ui.pmsg=null}
function applyReview(){
  const its=ui.review.items.filter(i=>i.on&&i.qty>0),bought=ui.review.date||iso(new Date());
  if(state.example){state.pantry=[];state.example=false}
  its.forEach(i=>addPantry(i.name,+i.qty,i.unit,"",bought));ui.review=null;
  const unk=its.filter(i=>!i.known).length;
  ui.pmsg={t:`<b>${its.length} Artikel übernommen.</b>${unk?` ${unk} davon ohne Histamin-Einstufung (grau).`:""}`};return its.length}
async function handlePantryFiles(files){
  files=[...files];if(!files.length)return;
  let items=[],date=null;ui.pmsg=null;
  for(const f of files){
    if(f.type.startsWith("image/")||/\.pdf$/i.test(f.name)){ui.pmsg={t:"Fotos und PDFs kann diese App nicht lesen. Bitte den Bon-Text einfügen.",bad:true};continue}
    let t=await f.text();if(/\.csv$/i.test(f.name))t=parseCSV(t).map(r=>r.join(" ")).join("\n");
    const rc=looksLikeReceipt(t);if(rc)date=date||receiptDate(t);
    items=items.concat(rc?parseReceipt(t):t.split("\n").map(parseLine).filter(Boolean))}
  if(items.length||!ui.pmsg)startReview(items,files.map(f=>f.name).join(", "),date);
  render()}
async function handleRecipeFiles(files){
  files=[...files];if(!files.length)return;
  let out=[],errs=[];
  for(const f of files){if(f.type.startsWith("image/")){errs.push(f.name+": Fotos kann diese App nicht lesen");continue}
    try{const r=await readRecipeFile(f);if(!r.length)errs.push(f.name+": kein Rezept erkannt");out=out.concat(r)}catch(e){errs.push(e.message||f.name)}}
  ui.rimport={items:out,msg:errs.length?esc(errs.join(" · ")):"",bad:!out.length};
  render()}
const A={
  tab:ds=>setTab(ds.t),
  pick:ds=>{if(ui.tab!=="essen"&&ui.tab!=="rezepte")ui.tab="essen";ui.view=null;ui.edit=null;ui.picker={d:+ds.d,m:ds.m,all:false};render()},
  placeopen:()=>{ui.view.place=!ui.view.place;renderModal();const b=document.querySelector("#modal .body");if(b)b.scrollTop=0},
  useup:ds=>{ui.picker=null;ui.view=null;ui.useup=ds.n;renderModal()},
  viewplace:ds=>{ui.picker=null;ui.useup=null;ui.view={id:ds.id,d:null,m:null,place:true};renderModal()},
  place:ds=>{const d=+ds.d,m=ds.m,r=recipe(ui.view.id);if(!r)return;state.plan[d][m]=r.id;delete state.cooked[d+"-"+m];if(m==="m")delete state.leftover[d];
    state.example=false;ui.view.place=false;commit();toast(`„${r.name}“ am ${DAYS[d]} (${MEALS[m]}) eingeplant`)},
  swapday:ds=>{const{d,m}=ui.picker,d2=+ds.d2,k1=d+"-"+m,k2=d2+"-"+m;
    [state.plan[d][m],state.plan[d2][m]]=[state.plan[d2][m],state.plan[d][m]];
    const c1=state.cooked[k1],c2=state.cooked[k2];delete state.cooked[k1];delete state.cooked[k2];if(c2)state.cooked[k1]=true;if(c1)state.cooked[k2]=true;
    if(m==="m"){const l1=state.leftover[d],l2=state.leftover[d2];delete state.leftover[d];delete state.leftover[d2];if(l2&&d>0)state.leftover[d]=true;if(l1&&d2>0)state.leftover[d2]=true}
    ui.picker=null;state.example=false;commit();toast(DAYS[d]+" und "+DAYS[d2]+" getauscht")},
  pickall:()=>{ui.picker.all=!ui.picker.all;renderModal()},
  close:()=>{ui.picker=null;ui.view=null;ui.edit=null;ui.away=null;ui.useup=null;renderModal()},
  awayopen:ds=>{const d=+ds.d,m=ds.m,cur=state.away[d+"-"+m];ui.picker=null;ui.view=null;ui.away={d,m,ids:cur?[...cur.ids]:eaters(m).map(p=>p.id),note:cur?cur.note:""};renderModal()},
  awaypreset:ds=>{ui.away.note=ui.away.note===ds.v?"":ds.v;renderModal()},
  awaysave:()=>{const{d,m,ids,note}=ui.away;if(!ids.length)return;state.away[d+"-"+m]={ids:[...ids],note:note.trim()};if(m==="a"&&d<6&&!planEaters("a",d).length&&state.leftover[d+1]){delete state.leftover[d+1];autoFill(false)}ui.away=null;commit();toast(DAYS[d]+" "+MEALS[m]+": auswärts eingetragen")},
  awayrm:ds=>{delete state.away[(+ds.d)+"-"+ds.m];ui.away=null;commit();toast("Auswärts entfernt")},
  view:ds=>{ui.picker=null;ui.view={id:ds.id,d:ds.d!==undefined&&ds.d!==""?+ds.d:null,m:ds.m||null};renderModal()},
  edit:ds=>{const r=recipe(ds.id);if(!r)return;ui.editFrom=ui.view||{id:r.id};ui.view=null;
    ui.edit={id:r.id,isNew:false,custom:!!r.custom,edited:!!r.edited,name:r.name,meals:r.meals,quick:isQuick(r),protein:isProtein(r),ingr:r.ingr.map(e=>[e[0],e[1],ingUnit(e)]),steps:r.steps||""};renderModal()},
  newrecipe:()=>{ui.editFrom=null;ui.edit={isNew:true,custom:true,name:"",meals:"ma",quick:false,protein:false,ingr:[["","","g"],["","","g"],["","","g"]],steps:""};renderModal();const n=document.getElementById("ed-name");if(n)n.focus()},
  edadd:()=>{ui.edit.ingr.push(["","","g"]);renderModal();const n=document.getElementById("ed-n-"+(ui.edit.ingr.length-1));if(n)n.focus()},
  edrm:ds=>{ui.edit.ingr.splice(+ds.j,1);renderModal()},
  edback:()=>{ui.edit=null;ui.view=ui.editFrom;renderModal()},
  edreset:()=>{const id=ui.edit.id;delete state.overrides[id];ui.edit=null;ui.view={...(ui.editFrom||{}),id};commit();toast("Original wiederhergestellt")},
  edsave:()=>{const e=ui.edit,name=e.name.trim();
    const ingr=e.ingr.filter(x=>String(x[0]).trim()&&+x[1]>0).map(x=>{let n=String(x[0]).trim();const ing=findIng(n);
      n=ing?ing.name:(findCustom(n)||existingName(n)||niceName(n));const u=x[2]||info(n).unit;return u===info(n).unit?[n,+x[1]]:[n,+x[1],u]});
    if(!name||!ingr.length){toast("Gib einen Namen und mindestens eine Zutat mit Menge an.");return}
    const meals=["f","m","a"].filter(k=>e.meals.includes(k)).join("")||"ma",data={name:name.slice(0,80),meals,ingr,steps:e.steps.trim().slice(0,5000),quick:!!e.quick,protein:!!e.protein};
    let id=e.id;
    if(e.isNew){id="c"+uid();state.recipes.push({id,...data,custom:true})}
    else if(e.custom){const r=state.recipes.find(x=>x.id===id);if(r)Object.assign(r,data)}
    else state.overrides[id]=data;
    ui.edit=null;ui.view={...(ui.editFrom||{}),id};state.example=false;commit();toast("Rezept gespeichert")},
  choose:ds=>{const{d,m}=ui.picker;state.plan[d][m]=ds.id;delete state.cooked[d+"-"+m];if(m==="m")delete state.leftover[d];state.example=false;ui.picker=null;commit()},
  clear:ds=>{const d=+ds.d;state.plan[d][ds.m]=null;delete state.cooked[d+"-"+ds.m];if(ds.m==="a"&&d<6)delete state.leftover[d+1];commit()},
  left:ds=>{const d=+ds.d;state.leftover[d]=true;state.plan[d].m=null;delete state.cooked[d+"-m"];commit();toast("Abendessen am Vortag wird größer gekocht")},
  noleft:ds=>{const d=+ds.d;delete state.leftover[d];delete state.cooked[d+"-m"];commit()},
  eat:ds=>{const k=ds.d+"-m";if(state.cooked[k])delete state.cooked[k];else state.cooked[k]=true;commit()},
  cook:ds=>{const d=+ds.d,k=d+"-"+ds.m,r=recipe(state.plan[d][ds.m]);
    if(state.cooked[k]){delete state.cooked[k];toast("Markierung entfernt. Vorräte bei Bedarf selbst anpassen.")}
    else{if(r){deduct(r,mealScale(d,ds.m));toast(ds.m==="a"&&state.leftover[d+1]?"Inklusive Rest für morgen von den Vorräten abgezogen":"Guten Appetit. Zutaten von den Vorräten abgezogen.")}state.cooked[k]=true}commit()},
  fill:()=>{autoFill(false);state.example=false;commit();toast("Leere Plätze gefüllt")},
  reroll:()=>{autoFill(true);state.example=false;commit();toast("Neuer Plan erstellt")},
  gotoweek:ds=>{switchWeek(ds.w);ui.rolled=null;commit();window.scrollTo(0,0)},
  clearweek:()=>{state.plan=emptyPlan();state.cooked={};state.leftover={};state.away={};commit();toast("Woche geleert")},
  planpantry:()=>{autoFill(true);save();setTab("essen");toast("Woche aus deinen Vorräten geplant")},
  clearex:()=>{state.pantry=[];state.example=false;commit()},
  pdel:ds=>{state.pantry=state.pantry.filter(p=>p.id!==ds.id);commit()},
  import:()=>{const t=document.getElementById("paste").value;
    const rc=looksLikeReceipt(t);startReview(rc?parseReceipt(t):t.split(/\n|;/).map(parseLine).filter(Boolean),rc?"Kassenbon-Text":"Einkaufszettel",rc?receiptDate(t):null);render()},
  rvok:()=>{const n=applyReview();ui.paste="";commit();toast(n+" Artikel in die Vorräte übernommen")},
  rvplan:()=>{const n=applyReview();autoFill(true);save();setTab("essen");toast(n+" Artikel übernommen, Woche geplant")},
  rvcancel:()=>{ui.review=null;ui.pmsg=null;render()},
  stoggle:ds=>{const k=ds.k;if(state.checked[k])delete state.checked[k];else state.checked[k]=true;commit()},
  sdel:ds=>{state.extras=state.extras.filter(x=>x.id!==ds.id);commit()},
  suggest:ds=>{const s=suggestions(shoppingList()).find(x=>x.name===ds.n);state.extras.push({id:uid(),name:ds.n,qty:+ds.q,unit:ds.u,why:s?s.why:"Vorschlag"});commit();toast(ds.n+" auf den Zettel gesetzt")},
  transfer:()=>{const list=shoppingList();let n=0;
    list.forEach(i=>{if(!state.checked[i.key])return;addPantry(i.name,i.q,i.unit);n++;if(!i.auto)state.extras=state.extras.filter(x=>x.id!==i.id)});
    state.checked={};state.example=false;commit();toast(n+" Artikel in die Vorräte übernommen")},
  copy:()=>{const ta=document.getElementById("shoptext");const t=ta.value;
    const fb=()=>{ta.hidden=false;ta.focus();ta.select();toast("Text markiert, jetzt kopieren")};
    if(!t){toast("Zettel ist leer");return}
    try{navigator.clipboard.writeText(t).then(()=>toast("Zettel kopiert"),fb)}catch(e){fb()}},
  dlshop:()=>{const t=shopText();if(!t){toast("Zettel ist leer");return}herunterladen("Einkaufszettel\n\n"+t+"\n","einkaufszettel-kw"+isoWeek(parseIso(state.weekStart))+".txt","text/plain")},
  csvshop:()=>{const l=shoppingList().filter(i=>!state.checked[i.key]);if(!l.length){toast("Zettel ist leer");return}
    herunterladen(csvText([["Artikel","Menge","Einheit","Kategorie","Für"],...l.map(i=>[i.name,String(i.q).replace(".",","),i.unit,CATS[info(i.name).cat],[...i.from].join(", ")])]),"einkaufszettel-kw"+isoWeek(parseIso(state.weekStart))+".csv","text/csv")},
  rf:ds=>{ui.rf=ds.v;render()},
  rdel:ds=>{ui.view=null;ui.edit=null;state.recipes=state.recipes.filter(r=>r.id!==ds.id);Object.values(state.plan).forEach(d=>{for(const m in d)if(d[m]===ds.id)d[m]=null});commit()},
  rparse:()=>{const t=document.getElementById("rpaste").value.trim();if(!t){toast("Erst Rezepttext einfügen");return}
    let out=[];try{const d=JSON.parse(t);out=ownJson(d)||schemaRecipes(d)}catch(e){out=/[;\t].*\n.*[;\t]/.test(t)&&/zutat/i.test(t.split("\n")[0])?csvRecipes(t):textRecipes(t)}
    ui.rimport={items:out,msg:out.length?"":"Kein Rezept erkannt. Schreib den Titel in die erste Zeile und eine Zutat pro Zeile.",bad:!out.length};render()},
  sclear:()=>{state.dismissed=state.dismissed||{};shoppingList().forEach(i=>{if(i.auto)state.dismissed[i.key]=i.q});state.extras=[];state.checked={};commit();toast("Zettel geleert. Vorräte bleiben unverändert.")},
  sdis:ds=>{state.dismissed=state.dismissed||{};state.dismissed[ds.k]=+ds.q;delete state.checked[ds.k];commit()},
  histreset:ds=>{delete state.histOv[ds.n];commit()},
  fxeat:ds=>{const k=ds.k,r=recipe(ds.id),p=state.household.find(x=>x.id===ds.p);
    if(state.cooked[k])delete state.cooked[k];else{state.cooked[k]=true;if(r&&p)deduct(r,fac(p)/2)}commit()},
  rollkeep:()=>{ui.rolled=null;render()},
  rollnew:()=>{ui.rolled=null;autoFill(true);commit();toast("Woche neu geplant")},
  shopscope:ds=>{state.settings.shopScope=ds.v;commit()},
  sunhide:()=>{state.dismissed={};commit()},
  pgroup:ds=>{state.settings.pgroup=ds.v;commit()},
  cingdel:ds=>{delete state.customIng[ds.n];commit()},
  rimok:()=>{const its=ui.rimport.items.filter(r=>r.on);ui.rimport=null;
    its.forEach(r=>{const c={...r};delete c.on;state.recipes.push(c)});ui.rf="eigene";commit();toast(its.length+" Rezept"+(its.length>1?"e":"")+" importiert")},
  rimcancel:()=>{ui.rimport=null;render()},
  rexport:()=>{const rs=state.recipes.length?state.recipes:allRecipes();
    herunterladen(JSON.stringify({format:"wochentisch-rezepte",version:1,hinweis:"Mengen für 2 Normalportionen",recipes:rs.map(r=>({name:r.name,meals:r.meals,ingr:r.ingr,steps:r.steps}))},null,2),state.recipes.length?"eigene-rezepte.json":"rezepte.json","application/json");toast("Rezepte gespeichert")},
  paddp:()=>{state.household.push({id:uid(),name:"Person "+(state.household.length+1),kcal:2000,meals:{f:true,m:false,a:true},hist:{on:false,max:1},avoid:{},fixed:{}});commit()},
  pdelp:ds=>{if(state.household.length<2)return;state.household=state.household.filter(p=>p.id!==ds.id);commit()}
};

/* ---------- Ereignisse (Essen) ---------- */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-a]");if(!b)return;
  if(b.dataset.a==="close"&&e.target.closest("[data-stop]")&&!e.target.closest("button[data-a=close]"))return;
  if(b.dataset.confirm&&!b.classList.contains("arm")){b.classList.add("arm");const o=b.innerHTML;b.textContent=b.dataset.confirm;setTimeout(()=>{if(b.isConnected){b.classList.remove("arm");b.innerHTML=o}},3500);return}
  if(b.disabled)return;
  A[b.dataset.a]&&A[b.dataset.a](b.dataset,b)});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&(ui.picker||ui.view||ui.away||ui.useup)){A.close()}
  if((e.key===" "||e.key==="Enter")&&e.target.matches(".sitem")){e.preventDefault();A.stoggle(e.target.dataset)}});
function edField(t,final){const k=t.dataset.e,E=ui.edit;if(!k||!E)return false;const j=+t.dataset.j;
  if(k==="name")E.name=t.value;
  if(k==="steps")E.steps=t.value;
  if(k==="quick")E.quick=t.checked;
  if(k==="protein")E.protein=t.checked;
  if(k==="meal"){const set=new Set(E.meals.split(""));if(t.checked)set.add(t.dataset.k);else set.delete(t.dataset.k);E.meals=[...set].join("")}
  if(k==="iqty")E.ingr[j][1]=t.value;
  if(k==="iunit")E.ingr[j][2]=t.value;
  if(k==="iname"){E.ingr[j][0]=t.value;if(final){const ing=findIng(t.value),cu=!ing&&findCustom(t.value);if(cu){E.ingr[j][0]=cu;const cuU=state.customIng[cu].unit;if(cuU&&E.ingr[j][2]==="g")E.ingr[j][2]=cuU}
    if(ing){E.ingr[j][0]=ing.name;if(!E.ingr[j][1]||E.ingr[j][2]==="g"&&ing.unit!=="g")E.ingr[j][2]=ing.unit}renderModal()}}
  return true}
document.addEventListener("change",e=>{
  if(edField(e.target,true))return;
  if(e.target.dataset.c==="awayp"&&ui.away){const id=e.target.dataset.id,ids=ui.away.ids;if(e.target.checked){if(!ids.includes(id))ids.push(id)}else ui.away.ids=ids.filter(x=>x!==id);renderModal();return}
  if(e.target.dataset.c==="awaynote")return;
  const t=e.target,c=t.dataset.c;if(!c||!ESSEN_C.has(c))return;const S=state.settings;
  if(c==="fpantry"){handlePantryFiles(t.files);return}
  if(c==="frecipe"){handleRecipeFiles(t.files);return}
  if(c==="rvon"){ui.review.items[+t.dataset.i].on=t.checked;render();return}
  if(c==="rvq"){ui.review.items[+t.dataset.i].qty=parseFloat(t.value)||0;return}
  if(c==="rvname"){const it=ui.review.items[+t.dataset.i],n=normalizeItem(t.value,it.qty,it.unit);if(n){it.name=n.name;it.qty=n.qty;it.unit=n.unit;it.known=n.known}render();return}
  if(c==="rimname"){ui.rimport.items[+t.dataset.i].name=t.value.trim().slice(0,80)||"Rezept";return}
  if(c==="riname"){const r=ui.rimport.items[+t.dataset.i],j=+t.dataset.j,e2=r.ingr[j],n=normalizeItem(t.value,e2[1],ingUnit(e2));if(n)r.ingr[j]=n.unit===info(n.name).unit?[n.name,n.qty]:[n.name,n.qty,n.unit];ui.rimOpen=+t.dataset.i;render();return}
  if(c==="cing"){const n=t.dataset.n,pu=(state.pantry.find(p=>p.name===n)||ui.review&&ui.review.items.find(x=>x.name===n)||{}).unit;
    const o=state.customIng[n]||{unit:pu||"Stk",cat:"son",hist:"",flags:[]};const kk=t.dataset.k;o[kk]=kk==="hist"?(t.value===""?"":+t.value):kk==="sub"?((findIng(t.value)||{}).name||""):t.value;delete o.est;state.customIng[n]=o;commit();return}
  if(c==="rimon"){ui.rimport.items[+t.dataset.i].on=t.checked;render();return}
  if(c==="rimmeal"){ui.rimport.items[+t.dataset.i].meals=t.value;return}
  const person=t.dataset.id&&state.household.find(p=>p.id===t.dataset.id);
  if(c==="pname"&&person)person.name=t.value.trim().slice(0,30)||"Person";
  if(c==="pkcal"&&person)person.kcal=Math.max(800,Math.min(5000,parseInt(t.value)||2000));
  if(c==="ppreset"&&person&&t.value)person.kcal=+t.value;
  if(c==="pmeal"&&person){person.meals[t.dataset.k]=t.checked}
  if(c==="pfixed"&&person){person.fixed=person.fixed||{};const k=t.dataset.k;if(t.value)person.fixed[k]={id:t.value,days:(person.fixed[k]&&person.fixed[k].days)||"wd"};else delete person.fixed[k]}
  if(c==="pfixdays"&&person&&person.fixed&&person.fixed[t.dataset.k])person.fixed[t.dataset.k].days=t.value;
  if(c==="leftdef")S.leftoverDefault=t.checked;
  if(c==="subs")S.subs=t.checked;
  if(c==="tol"){if(t.checked)state.tolerated[t.dataset.id]=true;else delete state.tolerated[t.dataset.id];commit();toast(t.checked?"Als gut verträglich markiert":"Markierung entfernt");return}
  if(c==="histov"){const n=t.dataset.n,v=+t.value;if(ING_BY[n]&&ING_BY[n].hist===v)delete state.histOv[n];else state.histOv[n]=v;commit();return}
  if(c==="pqty"){const p=state.pantry.find(p=>p.id===t.dataset.id);if(p){const v=parseFloat(t.value);if(!(v>0))state.pantry=state.pantry.filter(x=>x!==p);else p.qty=v}state.example=false}
  if(c==="pmhd"){const p=state.pantry.find(p=>p.id===t.dataset.id);if(p){p.mhd=t.value;p.mhdAuto=false}state.example=false}
  if(c==="ploc"){const p=state.pantry.find(p=>p.id===t.dataset.id);if(p){const was=locOf(p);p.loc=t.value;
      if(!ING_BY[p.name]){const o=state.customIng[p.name]||{unit:p.unit,cat:"son",hist:"",flags:[]};o.loc=t.value;state.customIng[p.name]=o}
      if(p.mhdAuto&&t.value==="tk"&&was!=="tk"){const x=new Date();x.setDate(x.getDate()+(info(p.name).cat==="gem"?240:90));p.mhd=iso(x)}
      else if(p.mhdAuto&&was==="tk"&&t.value!=="tk"){const d=shelfDays(p.name);if(d!=null){const x=new Date();x.setDate(x.getDate()+Math.min(d,2));p.mhd=iso(x)}}}
    commit();return}
  if(c==="rename"){const old=t.dataset.n,tg=renameFood(old,t.value);if(tg){commit();toast(ING_BY[tg]?`„${old}“ ist jetzt „${tg}“ (bekanntes Lebensmittel)`:`Umbenannt in „${tg}“`)}else t.value=old;return}
  if(c==="rvdate"){ui.review.date=t.value||iso(new Date());ui.review.dateFound=false;render();return}
  if(c==="phist"&&person)person.hist=t.value==="off"?{on:false,max:person.hist.max??1}:{on:true,max:+t.value};
  if(c==="pavoid"&&person)person.avoid[t.dataset.k]=t.checked;
  commit()});
const ESSEN_C=new Set(["fpantry","frecipe","rvon","rvq","rvname","rimname","riname","cing","rimon","rimmeal","pname","pkcal","ppreset","pmeal","pfixed","pfixdays","leftdef","subs","tol","histov","pqty","pmhd","ploc","rename","rvdate","phist","pavoid"]);
document.addEventListener("input",e=>{
  const t=e.target;if(edField(t,false))return;
  if(t.dataset.c==="awaynote"&&ui.away){ui.away.note=t.value;return}
  if(t.dataset.i==="paste")ui.paste=t.value;
  if(t.dataset.i==="rpaste")ui.rpaste=t.value;
  if(t.dataset.i==="rsearch"){ui.rq=t.value;document.getElementById("rlist").innerHTML=recipeList()}
  if(t.dataset.i==="isearch"){ui.iq=t.value;document.getElementById("ilist").innerHTML=ingList()}});
document.addEventListener("submit",e=>{
  const f=e.target.dataset.f;if(!f)return;e.preventDefault();
  if(f==="padd"){const v=document.getElementById("padd").value;const l=parseLine(v);if(!l)return;document.getElementById("padd").value="";if(state.example){state.pantry=[];state.example=false}addPantry(l.name,l.qty,l.unit,"",iso(new Date()));commit();document.getElementById("padd").focus();toast(fmtQ(l.qty,l.unit)+" "+l.name+" hinzugefügt")}
  if(f==="redate"){const d=document.getElementById("redate-d").value||iso(new Date());let n=0;
    state.pantry.forEach(p=>{if(p.mhd&&!p.mhdAuto)return;p.bought=d;n++;if(shelfDays(p.name)!=null&&locOf(p)!=="tk"){p.mhd=autoMhd(p.name,d);p.mhdAuto=true}});
    state.example=false;commit();toast(n+" Vorräte auf Einkauf am "+fmtD(d)+" gesetzt")}
  if(f==="sadd"){const l=parseLine(document.getElementById("sadd").value);if(!l)return;document.getElementById("sadd").value="";state.extras.push({id:uid(),name:l.name,qty:l.qty,unit:l.unit});commit();document.getElementById("sadd").focus()}
});
document.addEventListener("dragover",e=>{const z=e.target.closest("[data-drop]");if(z){e.preventDefault();z.classList.add("over")}});
document.addEventListener("dragleave",e=>{const z=e.target.closest("[data-drop]");if(z)z.classList.remove("over")});
document.addEventListener("drop",e=>{const z=e.target.closest("[data-drop]");if(!z)return;e.preventDefault();z.classList.remove("over");
  if(z.dataset.drop==="pantry")handlePantryFiles(e.dataTransfer.files);else handleRecipeFiles(e.dataTransfer.files)});
