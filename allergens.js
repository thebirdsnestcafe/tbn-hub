/* ---- Allergens: the page, answering for a dish, and signing changes off ----
   The rules live on the server. A warning that is added shows at once. Taking one away, answering "No" or saying a label is checked waits for a sign-off.
   Nothing here ever reads as "free from" until every label in a dish is checked. */
const Alg=(()=>{
  const WORD={yes:"contains",may:"may contain",no:"doesn’t contain","":"not checked"}, SECTIONS=Sections.TOPS, TABIC={Breakfast:"breakfast",Lunch:"lunch",Cakes:"cakes",signoffs:"signoffs"}, RANK={no:0,"":1,may:2,yes:3};
  const names=L=>L.map(aName).join(", "), first=n=>String(n||"").split(" ")[0], crew=()=>lvl()>=1, mayEdit=()=>crew()&&role()!=="M"; /* a manager sees them all and changes none, and the server checks that too */
  const stamp=ms=>new Date(ms).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})+", "+time(ms);
  const all=()=>Object.keys(S.algchanges||{}).map(id=>Object.assign({id:id},S.algchanges[id]));
  const waiting=()=>all().filter(x=>x.status==="waiting").sort((a,b)=>(a.at||0)-(b.at||0));
  const waitFor=(col,id)=>waiting().find(x=>x.col===col&&x.item===id);
  const tag=(cls,text)=>el("span",{class:"tag "+cls,text:text});

  /* Always there when someone is answering a customer. It has no "Got it", so it can't be put away. */
  const KITCHEN="Everything is made in one kitchen that uses gluten, nuts and peanuts, so traces could get into any dish. Never tell a customer a dish is completely free of something.", kitchen=()=>el("p",{class:"banner algkitchen",role:"note"},el("b",{text:KITCHEN}));

  /* Everything waiting inside a dish: its own ticks, its sub-recipes, and any ingredient */
  function waitsIn(r){
    const W=waiting(); if(!W.length) return []; const ids=recipeCalc(r).ids, subs=new Set(), walk=x=>{ if(!x||subs.has(x.id)) return; subs.add(x.id); (x.lines||[]).forEach(l=>{ if(l.k==="r") walk(recById(l.id)); }); }; walk(r);
    return W.filter(x=>x.col==="ingredients"?ids.has(x.item):x.col==="recipes"&&subs.has(x.item));
  }
  /* The answers to start an editor from: what was last sent, if it is still waiting */
  function start(col,d){ const w=d&&d.id&&waitFor(col,d.id); return w&&w.want?{st:Object.assign({},w.want.s),ok:!!w.want.ok,v:w.v,w:w}:{st:segState(d||{}),ok:!!d&&(col==="ingredients"?!!d.algOk:!!d.checkedAt),v:0,w:w||null}; }
  const waitNote=w=>w&&el("p",{class:"banner"},el("b",{text:"Waiting to be signed off. "}),(w.by?"Sent by "+w.by+", "+stamp(w.at)+". ":"")+(w.up&&w.up.length?"Staff can already see: "+names(w.up)+". ":"")+(w.down&&w.down.some(k=>oldWarn(w,k))?"Staff still see: "+names(w.down.filter(k=>oldWarn(w,k)))+".":""));
  /* Is this a warning that stays up while the change waits? A blank waiting to become "No" isn't one. */
  function oldWarn(w,k){ if(w.col==="recipes") return true; const d=(w.col==="ingredients"?ingById(w.item):S.dishes.find(x=>x.id===w.item))||{}; return (d.contains||[]).includes(k)||(d.may||[]).includes(k); }
  /* The cakes have their own signers */
  const isCake=d=>/^cakes?$/i.test(String(d&&d.section||"").trim()), may=cake=>!!(S.me&&(cake?S.me.signsCakes:S.me.signs)), maySign=d=>may(isCake(d));
  const mayW=w=>may(w.col!=="ingredients"&&isCake(w.col==="recipes"?recById(w.item):S.dishes.find(x=>x.id===w.item))), canSign=w=>mayW(w)&&!ownPart(w);
  /* After a save: whoever may sign it off is asked to there and then. Everyone else is told it has been sent. */
  function sent(col,id,next,quiet,was){ let w=waitFor(col,id); if(w&&was&&w.v===was) w=null; /* it was already waiting, and this save didn’t touch it */ if(w&&canSign(w)) return decide(w,true,next); toast(w?"Sent to be signed off":quiet||"Saved"); if(next) next(); }
  const put=(col,d,data)=>save([{op:"algSave",col:col,id:d.id,v:d.v||0,data:data}]);
  const sendWord=d=>maySign(d)&&S.me.signsOwn?"Save and sign off":"Send to be signed off";

  /* ---------- the page ---------- */
  const secOf=d=>Sections.top(d.section);
  /* Big buttons at the top, like a chef’s Menu page, and only the one that is pressed is shown below. S.cat remembers which. */
  function view(){
    const list=allergenItems(), avoid=[...S.avoid], mgr=crew(), rank=d=>avoid.some(k=>d.contains.includes(k))?2:avoid.some(k=>d.may.includes(k))?1:0;
    const inSec=t=>list.filter(d=>secOf(d)===t), tabs=SECTIONS.map(t=>[t,t,inSec(t).length]), W=mgr?waiting().length:0; if(inSec("Everything else").length) tabs.push(["Everything else","Everything else",inSec("Everything else").length]); if(mgr) tabs.push(["signoffs","Sign-offs",W]);
    const at=tabs.some(t=>t[0]===S.cat)?S.cat:(tabs.find(t=>t[0]!=="signoffs"&&t[2])||tabs[0])[0];
    const out=[el("h2",{text:"Allergens on the menu"}),el("div",{class:"algtabs",role:"group","aria-label":"Which part of the menu"},tabs.map(([k,t,n])=>el("button",{class:"mfbig algtab","data-t":k,type:"button","aria-pressed":String(k===at),onclick:()=>{ S.cat=k; render(); }},el("span",{class:"mfic","aria-hidden":"true"},el("span",{class:"ic","data-g":"alg-"+(TABIC[k]||"lunch")})),el("span",{class:"grow"},el("b",{text:t})," ",el("span",{class:"small"+(k==="signoffs"&&n?" due":""),text:k==="signoffs"?(n||"none")+" waiting":n+(k==="Cakes"?" cake":" dish")+(n===1?"":k==="Cakes"?"s":"es")})))))];
    if(list.length&&!S.practice) out.push(AlgPdf.sheet());
    if(at==="signoffs") return out.concat(newsCard(),Signs.view()||el("p",{class:"muted",text:"Nothing is waiting to be signed off."}),past(all().filter(x=>x.status!=="waiting"),"Everything that’s been signed off"));
    const L=inSec(at).sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name)), un=L.filter(d=>!d.checked).length, what=at==="Cakes"?"cakes":at==="Everything else"?"of these dishes":at.toLowerCase()+" dishes";
    out.push(el("details",{class:"algavoid","data-k":"algavoid",open:avoid.length>0},el("summary",null,el("span",{text:avoid.length?"A customer can’t have: "+names(avoid):"A customer can’t have…"}),el("span",{class:"small muted",text:avoid.length?"Change":"Tap to choose"})),el("div",{class:"chips"},ALLERGENS.map(([k,label])=>el("button",{class:"chip",type:"button","aria-pressed":String(S.avoid.has(k)),text:label,onclick:()=>{S.avoid.has(k)?S.avoid.delete(k):S.avoid.add(k); render();}})),avoid.length?el("button",{class:"btn quiet",type:"button",text:"Clear",onclick:()=>{ S.avoid.clear(); render(); }}):null)));
    if(avoid.length) out.push(kitchen());
    if(!list.length) out.push(el("p",{class:"banner",text:"Nothing is on the menu yet, so there’s nothing to show. Until then, read the packet of every ingredient before you answer a customer."}));
    if(un) out.push(el("p",{class:"banner",text:(un===L.length&&un>1?"None of the "+L.length+" "+what.replace("of these ","")+" have":un+" of the "+L.length+" "+what.replace("of these ","")+(un===1?" hasn’t":" haven’t"))+" been checked against the labels. For those, read the packaging of every ingredient before you answer a customer."}));
    out.push(el("div",{class:"algsec","data-sec":at},section(at,L.length,L.map(d=>row(d,rank(d),avoid)),at==="Cakes"?"No cakes yet.":"No "+at.toLowerCase()+" dishes yet.",mgr&&at!=="Everything else"&&(at==="Cakes"?[S.me.signsCakes||S.me.look?btnTo("The bakery’s cakes",()=>Cakes.open()):null,btnTo("Add a cake",()=>dishDlg(null,"Cakes"))]:mayEdit()&&btnTo("Add a "+at.toLowerCase()+" dish",()=>goPutOn(at))))));
    if(list.length) out.push(el("div",{class:"bar"},btnTo("Print the whole menu",chart),mayEdit()&&btnTo("Change what’s on the menu",()=>go("menu","onmenu"))));
    if(S.me) out.push(signs(list));
    out.push(Law.note("allergens"));
    return out;
  }
  /* The signs customers see where they order. The ones that say the full list is by the till only show once every dish is signed off, so nobody is sent to a list that isn’t finished. Never in practice, where the sign-offs are made up. */
  function signs(list){
    const done=!S.practice&&list.length>0&&list.every(d=>d.checked&&!d.waits.length), one=(size,where,file,name)=>el("div",{class:"row wrap"},el("span",{class:"grow"},el("span",{class:"label",text:size}),el("span",{class:"small muted",style:"display:block",text:where})),el("a",{class:"btn ghost",href:file+".pdf",download:name+".pdf","aria-label":"Download "+name,text:"Download"}));
    const pair=(file,name)=>[one("Small, A5","For the counter",file+"-a5",name+" A5"),one("Large, A4","For the wall",file+"-a4",name+" A4")];
    return el("div",{class:"algsigns"},section("Allergy signs for the till",null,[el("p",{class:"row small",text:"Asks customers to tell you about an allergy before they order. Print it at actual size and put it where people order, at eye level."})].concat(pair("sign","Allergy sign"),
      done?[el("p",{class:"row small"},el("b",{text:"With the full list by the till. "}),"Only use these with the printed allergen sheet beside them. If the menu changes, print a new sheet or take the sign down.")].concat(pair("sign-list","Allergy sign with list")):[el("p",{class:"row small muted",text:"A second sign, saying your full allergen list is by the till, shows here once every dish and cake is signed off."})])));
  }
  /* What one dish says, in words. The page for a lost connection uses the same words. */
  const says=d=>[d.contains.length?"Contains "+names(d.contains)+(d.checked?"":", and maybe others"):!d.checked?d.may.length?"Not all its allergens are known yet":"Allergens not known yet":d.may.length?"Contains none of the 14 allergens":"None of the 14 allergens",d.may.length?"May contain "+names(d.may):""];
  function row(d,r,avoid){
    const hits=avoid.filter(k=>d.contains.includes(k)||d.may.includes(k)).map(aName);
    return el("button",{class:"row wrap",type:"button","data-dish":d.src+d.id,onclick:()=>open(d)},el("span",{class:"grow"},el("span",{class:"label",text:d.name}),
      el("span",{class:"small muted",style:"display:block",text:says(d)[0]}),
      says(d)[1]?el("span",{class:"small muted",style:"display:block",text:says(d)[1]}):null),
      avoid.length?tag(r===2?"fail":r===1||!d.checked?"warn":"plain",r===2?"Contains "+hits.join(", "):r===1?"May contain "+hits.join(", "):d.checked?"Not in this dish":"Not checked. Read the labels"):null,
      !d.checked&&!(avoid.length&&r===0)&&tag("warn","Not checked"),d.waits.length?tag("plain","Waiting for sign-off"):null);
  }
  const fresh=d=>allergenItems().find(x=>x.src===d.src&&x.id===d.id);
  /* From search, or after coming back from an ingredient */
  function open(d){ d=fresh(d); if(!d) return closeDlg(); if(S.tab==="allergens"&&S.cat!==secOf(d)){ S.cat=secOf(d); render(); } /* its section is the one showing behind it */ panel(d); }

  /* ---------- one dish ---------- */
  function panel(d){
    const r=d.src==="recipe"?d.raw:null, edit=!!r&&mayEdit(), c=r?recipeCalc(r):null, hand=algHand(r&&r.also,r&&r.alsoMay), was=hand.key(), held=r&&r.held||{}, asked=r&&r.asked||[], askedMay=r&&r.askedMay||[], heldAll=(held.contains||[]).concat(held.may||[]), own=r&&waitFor("recipes",r.id);
    const from=algFrom(r&&r.lines), stays=own?"Stays on until it’s signed off":"Kept on when it was signed off";
    const boxes=algPick(k=>{
      const y=from.yes[k], m=from.may[k], v=hand.get(k); if(!r) return {floor:d.contains.includes(k)?"yes":d.may.includes(k)?"may":"",none:d.checked?"Not in it":"Not known yet"};
      const keep=v!=="yes"&&((held.contains||[]).includes(k)||asked.includes(k)), keepM=!v&&!m&&((held.may||[]).includes(k)||askedMay.includes(k)), wait=asked.includes(k)||askedMay.includes(k)?"Suggested, and waiting for an answer":stays;
      return {v:v,floor:y||keep?"yes":m||keepM?"may":"",why:y?"In "+algList(y):keep?wait:v==="yes"||v&&!m?"Added by hand":m?"From "+algList(m):wait,none:d.checked?"Not in it":"Not known yet"};
    },edit?(k,v)=>{ hand.set(k,v); step(); }:null).node;
    const ids=c?[...c.ids].map(ingById).filter(Boolean).sort((a,b)=>labelChecked(a)-labelChecked(b)||a.name.localeCompare(b.name)):[], extra=c?[...c.unknown]:[];
    const ings=r&&el("section",{class:"algins"},el("h3",{text:"What goes in it"}),el("p",{class:"small muted",text:edit?"Tap one to answer its allergens from the packet. That updates every dish it’s in.":"Each packet has to be read before this dish counts as checked."}),
      el("div",{class:"sheet"},ids.map(i=>{ const w=waitFor("ingredients",i.id), body=[el("span",{class:"grow"},el("span",{text:i.name}),(i.contains||[]).length||(i.may||[]).length?el("span",{class:"small muted",style:"display:block",text:[(i.contains||[]).length&&"Contains "+names(i.contains),(i.may||[]).length&&"May contain "+names(i.may)].filter(Boolean).join(". ")}):null),w?tag("plain","Waiting for sign-off"):tag(labelChecked(i)?"ok":"warn",labelChecked(i)?"Checked":"Not checked")];
        return edit?el("button",{class:"row wrap",type:"button",onclick:()=>ingredient(i,()=>open(d))},body):el("div",{class:"row wrap"},body); }),extra.map(n=>el("div",{class:"row wrap"},el("span",{class:"grow",text:n}),tag("warn","Can’t be worked out")))));
    const sendIt=el("button",{class:"btn",type:"button",text:sendWord(r),onclick:async()=>{ if(await put("recipes",r,{also:hand.list("yes"),alsoMay:hand.list("may")})) sent("recipes",r.id,()=>open(d)); }});
    /* One button at a time, for what this dish needs next. Something pressed and not saved has to be saved first, so a dish is never signed off without it. */
    const sign=!d.checked&&d.ready&&!d.waits.length&&maySign(d)?btnTo("Sign off this dish",async()=>{ if(await save([{op:"checkDish",src:d.src,id:d.id,sig:d.sig}])){ toast("Signed off"); open(d); } },true):null, signs=d.waits.filter(canSign).length;
    const step=()=>{ const moved=hand.key()!==was; sendIt.hidden=!moved; if(sign) sign.hidden=moved; }; step();
    openDlg(d.name,[
      el("p",{class:"banner"+(d.checked?" good":""),text:d.checked?"Signed off. Checked against the labels by "+d.checkedBy+" on "+new Date(d.checkedAt).toLocaleDateString("en-GB")+"."+(edit?" There’s nothing left to do here.":""):d.todo.length&&!S.me?"Not every label in this has been checked, so a blank doesn’t mean free from. Read the packets before you answer a customer.":d.todo.length?(d.todo.length===1?"1 label still needs":d.todo.length+" labels still need")+" checking, so a blank doesn’t mean free from. Read the packets before you answer a customer.":"Every label is checked. "+(maySign(d)?"If the recipe is right too, sign it off at the bottom.":"Someone who signs off allergens still has to confirm this dish.")}),
      d.waits.length?(d.waits[0].by?d.waits.map(w=>el("div",{class:"say"},el("b",{text:w.name+": "}),lines(w).join(". ")+". Sent by "+w.by+".")):el("p",{class:"small muted",text:"A change is waiting to be signed off. Until then you see the more careful answer."})):null,
      boxes,kitchen(),edit&&el("p",{class:"small muted",text:"What the ingredients contain can’t be taken off here. Press any others, then “Contains” or “May contain”, and a button to save it shows here."}),edit&&el("div",{class:"bar"},sendIt,!own&&heldAll.length?btnTo("Ask to take off "+names(heldAll),async()=>{ if(await put("recipes",r,{algAsk:true,also:r.also||[],alsoMay:r.alsoMay||[]})) sent("recipes",r.id,()=>open(d)); }):null),
      d.notes&&el("p",null,el("b",{text:"Notes: "}),d.notes),ings,r&&crew()&&past(all().filter(x=>x.status!=="waiting"&&(x.col==="recipes"&&x.item===r.id||x.col==="ingredients"&&c.ids.has(x.item))),"Sign-offs for this dish")],
     [sign,signs?btnTo("See what’s waiting for you",()=>{ closeDlg(); go("kitchen","allergens","signoffs"); },true):null,
      btnTo("Print this card",()=>card(d)),d.src==="dish"&&mayEdit()&&btnTo("Update its allergens",()=>dishDlg(d.raw),true),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
  }

  /* ---------- printing: laid out like the Food Standards Agency's own chart, with the 14 in its order and who reviewed it and when ----------
     One difference: theirs only has ticks. Ours also says "may contain", and a blank never passes for a no. */
  const FSA=["celery","gluten","crustaceans","eggs","fish","lupin","milk","molluscs","mustard","nuts","peanuts","sesame","soya","sulphites"], CAFE="The Bird’s Nest Café, Shrewsbury Market Hall";
  const day=ms=>new Date(ms).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}), foot=(when,by)=>el("div",{class:"afoot"},el("div",null,el("b",{text:"Review date: "}),when),el("div",null,el("b",{text:"Reviewed by: "}),by));
  const cell=(d,k)=>d.contains.includes(k)?["yes","✓","Contains"]:d.may.includes(k)?["may","M","May contain"]:d.checked?["no","–","Doesn’t contain"]:["unk","?","Not checked"];
  const which=k=>k==="gluten"?"Which cereal (wheat, rye, barley, oats):":k==="nuts"?"Which nuts:":"";
  function card(d){
    d=fresh(d); if(!d) return closeDlg();
    openDlg("Allergen card",[el("div",{class:"acard"},el("p",{class:"small",text:CAFE}),el("h3",{class:"aname",text:d.name}),d.checked?null:el("p",{class:"banner",text:"NOT CHECKED, NOT FOR CUSTOMERS. Not every label in this dish has been read, so there may be other allergens."}),
      el("table",{class:"ac"},el("thead",null,el("tr",null,el("th",{text:"Allergen"}),el("th",{text:"In this dish?"}))),el("tbody",null,FSA.map(k=>{ const c=cell(d,k); return el("tr",{class:c[0]},el("td",null,aName(k),which(k)&&(c[0]==="yes"||c[0]==="may")?el("span",{class:"wr",text:which(k)}):null),el("td",{text:(c[0]==="yes"?"✓ ":"")+c[2]})); }))),
      d.notes&&el("p",null,el("b",{text:"Notes: "}),d.notes),d.waits.length?el("p",{class:"small",text:"A change to this dish is waiting to be signed off. The more careful answer is shown."}):null,foot(d.checked?day(d.checkedAt):"Not checked yet",d.checked?d.checkedBy:"Nobody yet"),el("p",{class:"small",text:"Printed "+day(Date.now())+". Throw this away if the recipe or a product changes. Always ask the kitchen before serving a customer with an allergy. "+Notice.text()}))],
     [el("button",{class:"btn",type:"button",text:d.checked?"Print":"Print a kitchen copy",onclick:()=>Paper.print()}),el("button",{class:"btn quiet",type:"button",text:"Back to the dish",onclick:()=>open(d)})],true);
  }
  function chart(){
    const L=allergenItems(), un=L.filter(d=>!d.checked).length, sec=d=>{ const s=String(d.section||"").trim(), i=SECTIONS.findIndex(x=>x.toLowerCase().replace(/s$/,"")===s.toLowerCase().replace(/s$/,"")); return i<0?SECTIONS.length:i; };
    const rows=SECTIONS.concat("Everything else").flatMap((t,i)=>{ const D=L.filter(d=>sec(d)===i).sort((a,b)=>a.name.localeCompare(b.name)); return D.length?[el("tr",{class:"msec"},el("th",{colspan:"15",text:t}))].concat(D.map(d=>el("tr",null,el("td",{text:d.name+(d.checked?"":" *")}),FSA.map(k=>{ const c=cell(d,k); return el("td",{class:c[0],title:c[2],text:c[1]}); })))):[]; });
    const by=[...new Set(L.map(d=>d.checkedBy).filter(Boolean))].join(", ");
    openDlg("Dishes and their allergen content",[el("p",{class:"small",text:CAFE}),el("p",{class:"small",text:"✓ contains. M may contain. – doesn’t contain. ? not checked yet. Ask us which cereals or nuts are in a dish."}),
      un?el("p",{class:"banner",text:"NOT FOR CUSTOMERS. "+un+(un===1?" dish marked * hasn’t":" dishes marked * haven’t")+" been checked against the packets."}):null,
      el("div",{class:"scroll"},el("table",{class:"mx"},el("thead",null,el("tr",null,el("th",{text:"Dishes"}),FSA.map((k,i)=>el("th",null,el("img",{class:"algi",src:"alg-icons.png",alt:"",onerror:e=>e.target.remove(),style:"object-position:"+i/13*100+"% 0"}),el("span",{text:aName(k)}))))),el("tbody",null,rows))),
      foot(un||!L.length?"Not finished, "+un+" still to check":day(Math.min(...L.map(d=>d.checkedAt))),un?by||"Nobody yet":by),el("p",{class:"small",text:"Printed "+day(Date.now())+". Always ask the kitchen before serving a customer with an allergy. "+Notice.text()})],
     [el("button",{class:"btn",type:"button",text:un?"Print a kitchen copy":"Print for customers",onclick:()=>Paper.print()}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
  }

  /* ---------- one ingredient ---------- */
  function ingredient(i,back){
    const b=start("ingredients",i), st=b.st, okBox=el("input",{type:"checkbox",checked:b.ok}), used=S.recipes.filter(r=>onMenu(r)&&recipeCalc(r).ids.has(i.id)).length;
    openDlg(i.name,[el("p",{class:"muted",text:[i.supplier,noNote(i.pack),used?"in "+used+(used===1?" dish":" dishes")+" on the menu":""].filter(Boolean).join(" · ")}),waitNote(b.w),refusal("ingredients",i.id),
      el("p",{text:"Answer from the packet in front of you, not from memory."}),allergenSeg(st),el("label",{class:"c"},okBox,"I’ve read the label and all 14 answers are right"),crew()&&past(all().filter(x=>x.status!=="waiting"&&x.col==="ingredients"&&x.item===i.id),"Sign-offs for this ingredient")],
     [el("button",{class:"btn",type:"button",text:sendWord({}),onclick:async()=>{
        if(okBox.checked&&!segFull(st)){ toast("Answer all 14 allergens before you tick the label box."); return; }
        if(await put("ingredients",i,{contains:segOut(st,"yes"),may:segOut(st,"may"),no:segOut(st,"no"),algOk:okBox.checked,labelAgain:okBox.checked,algV:b.v})) sent("ingredients",i.id,back||closeDlg); }}),
      el("button",{class:"btn quiet",type:"button",text:back?"Back to the dish":"Cancel",onclick:()=>back?back():closeDlg()})],true);
  }
  const noNote=t=>String(t||"").replace(/\s+/g," ").trim();
  /* The last answer was "no": say so, with the reason */
  function refusal(col,id){ const L=all().filter(x=>x.status!=="waiting"&&x.col===col&&x.item===id).sort((a,b)=>b.decidedAt-a.decidedAt)[0]; return L&&L.status==="refused"&&!waitFor(col,id)?el("p",{class:"banner"},el("b",{text:"Not signed off. "}),L.decidedBy+" said: "+L.note):null; }

  /* ---------- signing off ---------- */
  /* What each change does, in words: "Milk: was “contains”, now “doesn’t contain”" */
  function lines(w){
    if(w.col==="recipes"){ const at=(o,k)=>(o.contains||[]).includes(k)?"yes":(o.may||[]).includes(k)?"may":""; return [...new Set((w.up||[]).concat(w.down||[]))].map(k=>aName(k)+": was “"+(at(w.before,k)?WORD[at(w.before,k)]:"not listed")+"”, now “"+(at(w.want,k)?WORD[at(w.want,k)]:"not listed")+"”"); }
    const b=w.before.s, n=w.want.s, diff=ALLERGENS.map(a=>a[0]).filter(k=>b[k]!==n[k]), quiet=diff.filter(k=>b[k]===""&&n[k]==="no"), L=diff.filter(k=>!quiet.includes(k)).map(k=>aName(k)+": was “"+WORD[b[k]]+"”, now “"+WORD[n[k]]+"”");
    (w.up||[]).filter(k=>b[k]===n[k]).forEach(k=>L.push(aName(k)+": added, then taken off again"));
    if(quiet.length) L.push("Not checked before, now doesn’t contain: "+names(quiet)); if(!!w.before.ok!==!!w.want.ok) L.push(w.want.ok?(w.status==="waiting"?"Signing it off says the label has been read":"The label has been read and all 14 answered"):"The label needs checking again"); return L.length?L:["No allergen has changed"];
  }
  /* A hoisted name, because the savers above need it */
  function ownPart(w){ return !S.me.signsOwn&&(w.who||[]).some(p=>p.id===S.me.id); }
  const KIND={ingredients:"Ingredient",recipes:"Dish or recipe",dishes:"Bought in"};
  function dishesWith(w){ if(w.col==="dishes") return ""; const L=S.recipes.filter(r=>onMenu(r)&&(w.col==="ingredients"?recipeCalc(r).ids.has(w.item):r.id!==w.item&&waitsIn(r).some(x=>x.id===w.id))).map(r=>r.menuName||r.name); return L.length?"In "+L.slice(0,3).join(", ")+(L.length>3?" and "+(L.length-3)+" more":""):""; }
  /* Directors: what has been signed off by someone else since they last pressed Seen, up to a fortnight back */
  const SEEN=()=>"tbn-alg-seen-"+(S.me?S.me.id:""), seenAt=()=>{ try{ return +Dev.getItem(SEEN())||0; }catch(e){ return 0; } };
  const news=()=>lvl()<2?[]:all().filter(x=>x.status==="approved"&&x.decidedById!==S.me.id&&x.decidedAt>Math.max(seenAt(),Date.now()-14*864e5)).sort((a,b)=>b.decidedAt-a.decidedAt);
  function newsCard(){
    const L=news(); if(!L.length) return null;
    return el("div",{class:"newscard"},section("Signed off since you last looked",L.length,L.slice(0,8).map(doneRow).concat(L.length>8?[el("div",{class:"row small muted",text:"And "+(L.length-8)+" more, in the list below."})]:[]),"",btnTo("Seen",()=>{ try{ Dev.setItem(SEEN(),String(L[0].decidedAt)); }catch(e){} render(); })));
  }
  function decide(w,yes,next){
    const mine=(w.who||[]).some(p=>p.id===S.me.id), done=()=>next?next():closeDlg(), read=el("input",{type:"checkbox"}), why=el("textarea",{maxlength:"300"}), back=w.col==="recipes"?"The old warnings stay on.":"The answers go back to how they were"+(w.before.ok?".":", and it still reads as not checked.");
    openDlg(yes?"Sign off "+w.name+"?":"Don’t sign off "+w.name+"?",[Signs.sum(w,true),el("p",{class:"muted",text:yes?"Your name, the time and what it was before are kept, and the directors are told.":back+((w.up||[]).length?" Staff will stop seeing: "+names(w.up)+", unless it’s still in an ingredient.":"")}),yes?el("label",{class:"c"},read,"I’ve checked this against the packet or the recipe"):field("Why not?",why)],
     [el("button",{class:"btn"+(yes?"":" danger"),type:"button",text:yes?"Sign off as "+S.me.name:"Don’t sign off",onclick:async()=>{ if(!yes&&!why.value.trim()){ toast("Say why, so "+first(w.by)+" knows."); return; } if(yes&&!read.checked){ toast("Tick the box once you’ve checked it."); return; } if(await save([{op:"algDecide",id:w.id,v:w.v,yes:yes,read:read.checked,note:why.value.trim()}])){ done(); toast(yes?"Signed off":"Not signed off"); } }}),el("button",{class:"btn quiet",type:"button",text:mine&&yes?"Leave it waiting":"Cancel",onclick:done})]);
  }
  const DONE={approved:"Signed off by ",refused:"Not signed off by ",withdrawn:"Taken back by ",gone:"Removed by "};
  const doneRow=w=>el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:w.name}),lines(w).map(t=>el("div",{class:"small",text:t})),el("div",{class:"small muted",text:"Sent by "+w.by+", "+stamp(w.at)}),el("div",{class:"small muted",text:DONE[w.status]+(w.decidedBy||"HQ")+", "+stamp(w.decidedAt)+(w.note?": "+w.note:"")})));
  function past(L,title){
    if(!L.length) return null; L.sort((a,b)=>b.decidedAt-a.decidedAt); const show=L.slice(0,40);
    return el("details",{class:"more algpast","data-k":"algpast"+title},el("summary",{text:title+" ("+L.length+")"}),el("div",{class:"sheet"},show.map(doneRow)));
  }

  /* ---------- Set-up ---------- */
  function setup(){
    const now=S.settings.algApprove||{roles:["Chef"],own:true}, R=now.roles||[], C=Array.isArray(now.cakes)?now.cakes:["Manager"], tick=L=>["Manager","Chef"].map(r=>[r,el("input",{type:"checkbox",checked:L.includes(r)})]), box=tick(R), cakes=tick(C), own=el("input",{type:"checkbox",checked:!!now.own});
    return [el("h2",{text:"Who signs off allergen changes"}),el("p",{class:"muted",text:"Directors always can. Each one signed off is emailed to the addresses under Alerts, if alerts are on, and shows on your home page."}),
      el("h3",{text:"Dishes and ingredients"}),el("label",{class:"c"},box[0][1],"Managers can too"),el("label",{class:"c"},box[1][1],"Chefs can too"),el("h3",{text:"Cakes"}),el("label",{class:"c"},cakes[0][1],"Managers can sign off cakes"),el("label",{class:"c"},cakes[1][1],"Chefs can sign off cakes"),el("h3",{text:"Both"}),el("label",{class:"c"},own,"People can sign off a change they made themselves"),
      el("div",{class:"bar"},btnTo("Save who signs off",async()=>{ if(await saveDoc("settings","main",{algApprove:{roles:box.filter(b=>b[1].checked).map(b=>b[0]),cakes:cakes.filter(b=>b[1].checked).map(b=>b[0]),own:own.checked}})) toast("Saved"); },true))];
  }
  /* All its answers, only to read */
  const plain=i=>[el("p",null,el("b",{text:"Contains: "}),names(i.contains||[])||(labelChecked(i)?"none of the 14 allergens":"not known yet")),(i.may||[]).length?el("p",null,el("b",{text:"May contain: "}),names(i.may)):null,!labelChecked(i)&&el("p",{class:"banner",text:"This label hasn’t been checked, so there may be others. Read the packet before you answer a customer."}),el("p",{class:"small muted",text:"Only a chef or a director can change these."})];
  return {plain,mayEdit,kitchen,decide,canSign,mayWait:mayW,cakeWait:w=>w.col!=="ingredients"&&isCake(w.col==="recipes"?recById(w.item):S.dishes.find(x=>x.id===w.item)),oldWarn,stamp,where:w=>[KIND[w.col],dishesWith(w)].filter(Boolean).join(" · "),secOf,SECTIONS,says,view,open,chart,news,maySign,mine:()=>waiting().filter(canSign),waitsIn,waitFor,start,waitNote,sent,waiting,setup,refusal,past:(col,id)=>past(all().filter(x=>x.status!=="waiting"&&x.col===col&&x.item===id),"Sign-offs for this")};
})();
