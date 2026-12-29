"use strict";
/* ---- Menu tests, lessons, and going over training again ----
   A menu test: read what's new, then answer about ten questions. A lesson: read it, then say you've understood. Neither shows for anyone until a director switches it on for them, and then it opens by itself when they sign in.
   The questions, the answers and who is sent whose results are all worked out by the server (menutest.js and lessons.js in src). Nothing here can mark an answer.
   S.cat says which part of the page is open, so moving to another page always comes back to the start: "read:id", "ask:id", "end:id", "lesson:id", or a tab for managers. */
const Learn=(()=>{
  const first=n=>String(n||"").split(" ")[0], runs=()=>!!S.me&&boss(), dir=()=>!!S.me&&lvl()>=2&&!S.me.look;
  const own=()=>S.me&&(S.training||{})[S.me.id]||{}, swOf=id=>(S.training||{})[id]||{}, num1=(n,a,b)=>n+" "+(n===1?a:b);
  const tests=()=>Object.keys(S.menutests||{}).map(id=>Object.assign({id:id},S.menutests[id])).sort((a,b)=>b.at-a.at), resOf=(t,who)=>(S.menudone||{})[t+"-"+who];
  /* The allergies lesson can be switched on by itself. Everyone who has the full set has it anyway. */
  const ALG="allergy", reads=()=>!!(own().lessons||own().allergens), mustRead=id=>!!own().lessons||(!!own().allergens&&id===ALG), left1=n=>own().lessons||n!==1?num1(n,"hygiene lesson","hygiene lessons"):"The allergen lesson";
  const isRead=l=>{ const g=(own().read||{})[l.id]; return !!g&&g.v===l.v; };
  /* What the person signed in still has to do */
  const testsLeft=()=>own().tests?tests().filter(t=>t.open&&!(resOf(t.id,S.me.id)||{}).done):[], lessonsLeft=()=>reads()?own().left||0:0;
  const may=()=>runs()||!!own().tests||reads();
  const show=k=>{ S.cat=k; render(); window.scrollTo(0,0); }, start=k=>go("hr","learn",k);

  /* ---------- opening by itself ----------
     Whatever somebody still has to do opens when they sign in, every time until it's done. An urgent notice has a box of its own, so it is always in front of this.
     Not in practice, not while looking as somebody else, and not when they signed in half way through doing something. */
  let auto=false;
  const testAt=t=>(kept(t)?"ask:":resOf(t.id,S.me.id)?"end:":"read:")+t.id, nextUp=()=>{ const t=testsLeft()[0]; return lessonsLeft()?"lesson:next":t?testAt(t):""; };
  function arrive(){ if(!S.me||S.gate||S.view||S.practice||S.me.look) return false; const k=nextUp(); if(!k) return false; auto=true; start(k); return true; }
  const leave=()=>{ auto=false; go("home","home"); };
  const strip=()=>auto?el("div",{class:"banner learnauto"},el("span",{class:"grow",text:"This is for you to do now. Needed somewhere? It’ll be here next time you log in."}),btnTo("Not now",leave)):null;
  /* After one thing is finished: the next one, or back to the first page */
  function onward(){ const k=nextUp(); if(k) return show(k); toast("That’s everything. Thank you."); leave(); }

  /* ---------- the lessons' words, fetched when someone first needs them ---------- */
  let words=null, asking=false; const forget=()=>{ words=null; asking=false; quiz=null; picks=null; auto=false; };
  function lessons(){ if(words) return words; if(!asking){ asking=true; Hub.ask({do:"lessons"}).then(r=>{ asking=false; if(r&&r.lessons){ words=r; render("bg"); } }); } return null; }
  const wait=()=>el("div",{class:"sheet"},emptyRow("Getting it ready…"));

  /* ---------- reading the dishes ---------- */
  const names=L=>L.map(aName).join(", ");
  function dishOf(x){
    if(x.src==="dish"){ const d=S.dishes.find(y=>y.id===x.id); return !d?null:{name:d.name,ready:!!d.checkedAt,contains:d.contains||[],may:d.may||[],goods:[],spice:""}; }
    const r=recById(x.id); if(!r) return null; const c=recipeCalc(r), goods=[...new Set((r.lines||[]).map(l=>{ const o=l.k==="i"?ingById(l.id):l.k==="r"?recById(l.id):null; return o?o.name:l.n; }).filter(Boolean))];
    return {name:r.menuName||r.name,ready:!!r.checkedAt&&algReady(c)&&r.checkedSig===algSig(c)&&!(r.asked||[]).length,contains:[...c.contains],may:[...c.may],goods:goods,spice:r.spice||"",must:r.allergenNote,section:r.section};
  }
  const pills=(L,cls)=>el("span",{class:"tags"},L.map(k=>el("span",{class:"tag "+cls,text:aName(k)})));
  function dishCard(x){
    const d=dishOf(x); if(!d) return null; if(!d.ready) return el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:d.name})),el("p",{class:"in",text:"Its allergens are being checked again, so it isn’t in the test. If a customer asks, look on the Allergens page."}));
    return el("section",{class:"card learndish"},el("div",{class:"cardh"},el("h3",{text:d.name}),d.spice&&el("span",{class:"tag "+(d.spice==="yes"?"fail":"plain"),text:d.spice==="yes"?"Spicy":"Not spicy"})),
      el("div",{class:"in"},el("p",null,el("b",{text:"Contains: "}),d.contains.length?pills(d.contains,"fail"):"none of the 14 allergens in its ingredients"),d.may.length>0&&el("p",null,el("b",{text:"May contain: "}),pills(d.may,"warn")),d.goods.length>0&&el("p",null,el("b",{text:"What goes in it: "}),d.goods.join(", ")),d.must&&el("p",null,el("b",{text:"Must know: "}),d.must)));
  }
  const back=k=>()=>show(k||"");
  const canTake=t=>t.open&&own().tests&&!(resOf(t.id,S.me.id)||{}).done;
  function readPage(t){
    if(!canTake(t)) return [crumb(t.name,num1(t.dishes.length,"dish","dishes"),back()),...t.dishes.map(dishCard)];
    return [crumb(t.name,num1(t.dishes.length,"dish","dishes")+" to read",back()),el("p",{class:"muted",text:"Read each one, and look at what it contains. Then you’ll answer about ten quick questions."}),...t.dishes.map(dishCard),
      el("p",{class:"banner",text:"Everything is made in one kitchen, so never tell a customer that a dish is completely free of something."}),el("div",{class:"bar"},btnTo("I’ve read it, start the questions",()=>begin(t),true))];
  }

  /* ---------- the questions ---------- */
  let quiz=null;
  /* Answers so far are kept on this device under the person's own id, so they can stop half way. Only the server marks them, and it refuses them if the menu has changed since. */
  const slot=()=>"tbn-quiz|"+Dev.mode()+S.me.id, keepQuiz=()=>{ try{ Dev.setItem(slot(),JSON.stringify(quiz)); }catch(e){} }, dropQuiz=()=>{ quiz=null; Dev.removeItem(slot()); };
  function kept(t){ try{ const q=JSON.parse(Dev.getItem(slot())||"null"); return q&&q.me===S.me.id&&q.test===t.id&&Array.isArray(q.qs)&&Array.isArray(q.todo)&&q.at<q.todo.length?q:null; }catch(e){ return null; } }
  async function begin(t){ const at=S.cat, r=await Hub.ask({do:"menuAsk",test:t.id}); if(!r||!r.qs||S.tab!=="learn"||S.cat!==at) return; const a=r.a||r.qs.map(()=>-1), todo=a.map((v,i)=>v<0?i:-1).filter(i=>i>=0); quiz={me:S.me.id,test:t.id,seed:r.seed,sig:r.sig,qs:r.qs,a:a,todo:todo,at:0,again:!!r.a}; keepQuiz(); show("ask:"+t.id); }
  function askPage(t){
    if(!quiz||quiz.test!==t.id||quiz.me!==S.me.id) quiz=canTake(t)?kept(t):null; if(!quiz) return readPage(t);
    const n=quiz.todo[quiz.at], q=quiz.qs[n], last=quiz.at===quiz.todo.length-1, pick=quiz.a[n];
    const next=async()=>{ if(quiz.a[n]<0) return toast("Pick an answer first."); if(!last){ quiz.at++; keepQuiz(); return show("ask:"+t.id); }
      const r=await save([{op:"menuDone",test:t.id,seed:quiz.seed,sig:quiz.sig,a:quiz.a}]); dropQuiz(); show((r?"end:":"read:")+t.id); }; /* refused means the menu has changed, so it starts again with new questions */
    return [crumb(t.name,"Question "+(quiz.at+1)+" of "+quiz.todo.length,()=>{ if(quiz.at){ quiz.at--; show("ask:"+t.id); } else show("read:"+t.id); }),
      el("div",{class:"learnbar",role:"presentation"},quiz.todo.map((x,i)=>el("span",{class:i<quiz.at?"done":i===quiz.at?"on":""}))),
      el("section",{class:"card learnq"},el("h3",{id:"learnq",text:q.t}),el("div",{class:"stack",role:"group","aria-labelledby":"learnq"},q.o.map((o,i)=>el("button",{class:"learno",type:"button","aria-pressed":String(pick===i),text:o,onclick:()=>{ quiz.a[n]=i; keepQuiz(); render(); }})))),
      el("div",{class:"bar"},btnTo(last?"Finish":"Next question",next,true))];
  }
  function endPage(t){
    const r=resOf(t.id,S.me.id); if(!r) return readPage(t);
    if(r.done) return [crumb(t.name,"",back()),el("div",{class:"nextup done"},el("span",{class:"grow"},el("span",{class:"big",text:"All done, thank you"}),el("span",{text:"You got "+r.first+" of "+r.of+" right first time"+(r.first<r.of?", and the rest once you’d seen the answer.":".")}))),el("div",{class:"bar"},auto?btnTo(nextUp()?"Next":"Finish",onward,true):btnTo("Back to your training",back(),true))];
    const L=r.now||[];
    return [crumb(t.name,"",back()),el("p",{class:"banner",text:L.length===1?"One to go over. Read the answer, then try it again.":L.length+" to go over. Read the answers, then try those again."}),
      ...L.map(x=>el("section",{class:"card learngo"},el("h3",{text:x.t}),el("p",null,"You said: "+x.said),el("p",{class:"learnright"},el("b",{text:"The answer: "}),x.right),el("p",{class:"muted",text:x.why}))),
      el("div",{class:"bar"},btnTo(L.length===1?"Try that one again":"Try those again",()=>begin(t),true))];
  }

  /* ---------- lessons ---------- */
  const note=()=>el("p",{class:"small muted",text:"These cover the basics. They don’t replace a food hygiene certificate."});
  function lessonPage(id){
    const W=lessons(); if(!W) return [crumb("Lesson","",back()),wait()]; const mine=own(), todo=W.lessons.filter(x=>mustRead(x.id)&&!isRead(x)); if(mine.allergens) todo.sort((a,b)=>(b.id===ALG)-(a.id===ALG)); /* asked for by name, so it comes first */ const l=id==="next"?todo[0]:W.lessons.find(x=>x.id===id); if(!l) return null; const got=(mine.read||{})[l.id], done=isRead(l), next=todo.find(x=>x.id!==l.id);
    return [crumb(l.name,done?"You read this on "+niceDate(dayKey(new Date(got.at))):"",back(runs()&&!reads()?"lessons":"")),...l.parts.map(([h,P])=>el("section",{class:"card lesson"},el("h3",{text:h}),el("ul",null,P.map(p=>el("li",{text:p}))))),
      el("p",{class:"small muted"},"Where this comes from: ",l.from.flatMap(([n,u],i)=>[i?", ":"",el("a",{href:u,target:"_blank",rel:"noopener noreferrer",text:n})]),". Last checked "+niceDate(W.readOn)+"."),
      mustRead(l.id)&&!done&&el("div",{class:"bar"},btnTo("Yes, I’ve understood",async()=>{ if(await save([{op:"lessonDone",id:l.id,v:l.v}])){ if(!next&&auto) return onward(); toast(next?"Saved. Here’s the next one.":"Saved. That’s all of them."); show(next?"lesson:"+next.id:""); } },true),btnTo("Not sure, I’ll ask",()=>{ toast("Ask whoever is in charge, then come back to it."); show(""); })),
      done&&next&&el("div",{class:"bar"},btnTo("Read the next one",()=>show("lesson:"+next.id),true))];
  }
  function lessonRows(read,only){ const W=lessons(); if(!W) return [emptyRow("Getting it ready…")]; return W.lessons.filter(l=>!only||l.id===ALG).map(l=>{ const g=read&&read[l.id], ok=g&&g.v===l.v; return ckRow(read?dotOf(ok,!!g):null,l.name,!read?"":ok?"Understood, "+niceDate(dayKey(new Date(g.at))):g?"The words have changed, so read it again":"Not read yet",()=>show("lesson:"+l.id)); }); }

  /* ---------- your own page ---------- */
  const score=r=>r.first+" of "+r.of+" right first time";
  function mine(){
    const o=own(), T=testsLeft(), D=tests().map(t=>({t:t,r:resOf(t.id,S.me.id)})).filter(x=>x.r&&x.r.done), out=[];
    if(o.tests) out.push(section("Menu tests",null,T.map(t=>{ const r=resOf(t.id,S.me.id)||kept(t); return ckRow(dotOf(false,!!r),t.name,r?"Part done. Tap to carry on":num1(t.dishes.length,"dish","dishes")+" to read, then about ten questions",()=>show(testAt(t))); }).concat(D.map(({t,r})=>ckRow(dotOf(true),t.name,"Done "+niceDate(dayKey(new Date(r.doneAt)))+", "+score(r),()=>show("read:"+t.id)))),"No menu test at the moment."));
    if(reads()) out.push(section(o.lessons?"Hygiene lessons":"Allergen lesson",null,lessonRows(o.read||{},!o.lessons),""),note()); return out;
  }

  /* ---------- for managers and directors ---------- */
  const team=()=>S.team.filter(m=>!m.look), onFor=k=>team().filter(m=>swOf(m.id)[k]);
  function testCard(t){
    const P=onFor("tests"), res=m=>resOf(t.id,m.id)||{}, did=P.filter(m=>res(m).done), left=P.filter(m=>!res(m).done), off=team().filter(m=>!P.includes(m)&&res(m).done);
    const row=m=>{ const r=res(m), miss=(r.missed||[]).filter(x=>x.alg).length; return el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:m.name}),r.done&&el("div",{class:"small muted",text:"Done "+niceDate(dayKey(new Date(r.doneAt)))+(miss?". Got "+num1(miss,"allergen question","allergen questions")+" wrong first time":"")}),miss>0&&el("details",{class:"more"},el("summary",{text:"See which"}),el("ul",null,r.missed.filter(x=>x.alg).map(x=>el("li",{text:x.t+" They said “"+x.said+"”. The answer is “"+x.right+"”."}))))),el("span",{class:"tag "+(r.done?miss?"warn":"ok":r.of?"warn":"plain"),text:r.done?r.first+" of "+r.of:r.of?"Part done":"Not done yet"})); };
    return el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:t.name}),t.open?el("span",{class:"count",text:did.length+" of "+P.length+" done"}):el("span",{class:"tag plain",text:"Finished"})),el("p",{class:"in small muted",text:"Started "+niceDate(dayKey(new Date(t.at)))+" by "+first(t.by)+". "+t.dishes.map(d=>d.name).join(", ")+"."}),
      t.open?left.map(row):null,did.map(row),off.map(row),!P.length&&t.open&&emptyRow("Nobody is switched on for menu tests, so nobody can see it yet."),
      el("div",{class:"cardf"},btnTo("Read the dishes",()=>show("read:"+t.id)),!S.me.look&&btnTo(t.open?"Finish this test":"Start it again",async()=>{ if(await save([{op:"menuOpen",id:t.id,open:!t.open}])) toast(t.open?"Finished. The results are kept.":"Open again"); })));
  }
  function testsTab(){ const L=tests(), now=L.filter(t=>t.open), old=L.filter(t=>!t.open);
    return [!S.me.look&&el("div",{class:"bar"},btnTo("Start a menu test",startDlg,true)),...now.map(testCard),!now.length&&el("div",{class:"sheet"},emptyRow("No menu test at the moment. Start one when the menu changes.")),old.length>0&&el("details",{class:"donebox","data-k":"oldtests"},el("summary",{text:"Finished ("+old.length+")"}),old.map(testCard))]; }
  let picks=null;
  async function startDlg(){
    const r=await Hub.ask({do:"menuList"}); if(!r||!r.dishes) return; const D=r.dishes.sort((a,b)=>a.name.localeCompare(b.name)), ok=D.filter(d=>d.ready), no=D.filter(d=>!d.ready), name=el("input",{type:"text",maxlength:"60",placeholder:"Such as Spring menu"}); picks=new Set(ok.filter(d=>d.news).map(d=>d.k));
    if(!ok.length){ openDlg("Start a menu test",[el("p",{class:"banner",text:"No dish on the menu has its allergens signed off, so there’s nothing HQ can ask about yet."}),el("p",{text:"Sign them off on the Allergens page first. Then come back here."})],[btnTo("Go to Allergens",()=>{ closeDlg(); go("kitchen","allergens"); },true),cancelBtn()]); return; }
    const say=el("p",{class:"muted","aria-live":"polite"}), draw=()=>{ say.textContent=num1(picks.size,"dish","dishes")+" picked"; }, box=d=>el("label",{class:"chk"},el("input",{type:"checkbox",checked:picks.has(d.k),onchange:e=>{ e.target.checked?picks.add(d.k):picks.delete(d.k); draw(); }})," "+d.name+(d.news==="changed"?" (changed)":"")); draw(); const P=onFor("tests").length;
    openDlg("Start a menu test",[field("What’s it called?",name),el("p",{class:"muted",text:"New and changed dishes are ticked for you. Take off any you don’t want to ask about."}),say,el("div",{class:"stack learnpick"},ok.map(box)),no.length>0&&el("details",{class:"more"},el("summary",{text:num1(no.length,"dish needs","dishes need")+" signing off first"}),el("p",{text:no.map(d=>d.name).join(", ")})),
      el("p",{class:P?"small muted":"banner",text:P?num1(P,"person","people")+" will see it, and it opens by itself next time they log in.":"Nobody is switched on for menu tests yet, so nobody will see it. "+(dir()?"Switch people on under “Who’s switched on”.":"A director does that.")})],
      [btnTo("Start it",async()=>{ if(!name.value.trim()){ toast("Give it a name."); name.focus(); return; } if(!picks.size){ toast("Pick at least one dish."); return; } if(await save([{op:"menuStart",data:{name:name.value.trim(),dishes:[...picks]}}])){ closeDlg(); toast("Started"); } },true),cancelBtn()]);
  }
  const readSay=s=>{ const n=s.of-s.left; return s.allergens&&!s.lessons?s.left?"Allergens: not read yet":"Allergens: read":s.left?n+" of "+s.of+" read":"All "+s.of+" read"; };
  function lessonsTab(){ const P=team().filter(m=>swOf(m.id).lessons||swOf(m.id).allergens), seen=team().filter(m=>Object.keys(swOf(m.id).read||{}).length&&!P.includes(m));
    const row=m=>{ const s=swOf(m.id), n=s.of-s.left; return el("button",{class:"row wrap",type:"button",onclick:()=>show("who:"+m.id)},el("span",{class:"grow label",text:m.name}),el("span",{class:"tag "+(s.left?n?"warn":"plain":"ok"),text:readSay(s)}),el("span",{class:"chev","aria-hidden":"true",text:"›"})); };
    return [section("Who’s read them",null,P.concat(seen).map(row),"Nobody is switched on for lessons yet."),section("The lessons",null,lessonRows(null),""),el("p",{class:"small muted",text:"Read these through before you switch them on. If any words need changing, ask for it on the Suggest page."}),note()]; }
  function whoPage(id){ const m=S.team.find(x=>x.id===id); return m?[crumb(m.name,"Hygiene lessons",back("lessons")),el("div",{class:"sheet"},lessonRows(swOf(id).read||{},swOf(id).allergens&&!swOf(id).lessons))]:null; }
  function onTab(){
    const L=team(), can=dir(), sw=(on,label,fn)=>el("label",{class:"sw"},el("input",{type:"checkbox",role:"switch",checked:!!on,disabled:!can,"aria-label":label,onchange:async e=>{ const b=e.target; b.disabled=true; if(!await fn(b.checked)) render(); }}),el("span")), set=(who,k,v)=>save([{op:"trainSet",who:who,[k]:v}]);
    const cols=[["tests","Menu tests","Opens when there’s a menu test they haven’t done."],["lessons","Hygiene lessons","All of them, with the allergies one included."],["allergens","Allergen lesson","Just the allergies one, by itself."]];
    return [el("p",{class:"muted",text:can?"Nobody sees anything until you switch it on for them. Then it opens on their screen each time they log in, until it’s done. You can switch it off again at any time, and what they’ve done is kept.":"Only a director can switch these on or off."}),
      ...cols.map(([k,t,say])=>{ const n=onFor(k).length, all=n===L.length; return el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:t}),el("span",{class:"count",text:n+" of "+L.length+" on"})),el("p",{class:"in small muted",text:say}),L.map(m=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{class:"label",text:m.name}),el("div",{class:"small muted",text:m.title||m.role})),sw(swOf(m.id)[k],t+" for "+m.name,v=>set(m.id,k,v)))),
        can&&el("div",{class:"cardf"},btnTo(all?"Switch everyone off":"Switch everyone on",async()=>{ if(await set(L.map(m=>m.id),k,!all)) toast(all?"Off for everyone":"On for everyone"); }))); })];
  }
  /* ---------- spicy or not ---------- */
  const SPICE=[["yes","Spicy"],["no","Not spicy"]], spiceWord=v=>v==="yes"?"Spicy":v==="no"?"Not spicy":"Not answered yet";
  /* Two buttons. Tapping the one that's on takes the answer off again, so "not answered" never turns into "not spicy" by itself. */
  function spicePick(v,on){ const box=el("div",{class:"yn spice",role:"group","aria-label":"Is it spicy?"}), node={box:box,value:v||""}, draw=()=>box.replaceChildren(...SPICE.map(([k,t])=>el("button",{type:"button","aria-pressed":String(node.value===k),text:t,onclick:()=>{ node.value=node.value===k?"":k; draw(); if(on) on(node.value); }}))); draw(); return node; }
  const unspiced=()=>S.recipes.filter(r=>onMenu(r)&&!r.spice).sort((a,b)=>a.name.localeCompare(b.name));
  function spiceTab(){ const L=unspiced(); return [el("p",{class:"muted",text:"The menu test asks about this, and only for dishes that have an answer."}),el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Is it spicy?"}),el("span",{class:"count",text:L.length+" left"})),L.length?L.map(r=>el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:r.menuName||r.name}),el("div",{class:"small muted",text:r.section||""})),spicePick("",async v=>{ if(!await saveDoc("recipes",r.id,{spice:v},{exists:true,v:r.v})) render(); }).box)):emptyRow("Every dish on the menu has an answer."))]; }

  function view(){
    const [k,id]=String(S.cat||"").split(":"), t=id&&tests().find(x=>x.id===id); let p=null;
    if(k==="read"&&t) p=readPage(t); if(k==="ask"&&t) p=askPage(t); if(k==="end"&&t) p=endPage(t); if(k==="lesson") p=lessonPage(id); if(k==="who"&&runs()) p=whoPage(id); if(p) return [k!=="who"&&strip(),...p].filter(Boolean);
    if(!runs()) return [el("h2",{text:"Your training"}),el("p",{class:"muted",text:"Take your time. Ask if something isn’t clear."}),...mine()];
    const me=own(), T=[(me.tests||reads())&&["mine","Yours"],["tests","Menu tests"],["lessons","Lessons"],["on","Who’s switched on"],S.me.prices&&["spice","Is it spicy?"]].filter(Boolean), at=T.some(x=>x[0]===k)?k:T[0][0];
    return [el("h2",{text:"Menu tests and lessons"}),el("div",{class:"chips"},T.map(([v,n])=>el("button",{class:"chip pick",type:"button","aria-pressed":String(at===v),text:n,onclick:()=>show(v)}))),...({mine:mine,tests:testsTab,lessons:lessonsTab,on:onTab,spice:spiceTab})[at]()].filter(Boolean);
  }

  /* ---------- on other pages ---------- */
  /* One line on someone's own first page */
  function todo(){ const t=testsLeft(), l=lessonsLeft(), out=[]; if(t.length) out.push(["warn",t.length===1?"A menu test to do: "+t[0].name:t.length+" menu tests to do",()=>start("")]); if(l) out.push(["warn",left1(l)+" to read",()=>start("")]); return out; }
  /* What someone has done, for their profile and the Training page */
  function rows(id){
    const s=swOf(id), out=tests().map(t=>({t:t,r:resOf(t.id,id)})).filter(x=>x.r||(x.t.open&&s.tests)).map(({t,r})=>el("div",{class:"row wrap"},el("div",{class:"grow"},"Menu test: "+t.name,r&&r.done&&el("div",{class:"small muted",text:"Done "+niceDate(dayKey(new Date(r.doneAt)))})),el("span",{class:"tag "+(r&&r.done?"ok":r?"warn":"plain"),text:r&&r.done?score(r):r?"Part done":"Not done yet"})));
    const n=(s.of||0)-(s.left||0); if(s.lessons||s.allergens||n>0){ const last=Math.max(0,...Object.values(s.read||{}).map(x=>x.at)); out.push(el("div",{class:"row wrap"},el("div",{class:"grow"},s.allergens&&!s.lessons?"Allergen lesson":"Hygiene lessons",last>0&&el("div",{class:"small muted",text:"Last one read "+niceDate(dayKey(new Date(last)))})),el("span",{class:"tag "+(!s.left?"ok":n?"warn":"plain"),text:readSay(s)}))); } return out;
  }

  /* ---------- going over the topics again ----------
     When a sign-off is due again: so many months after it was signed, sooner for anyone under 18, or straight away if a manager asked for everyone to go over it. */
  const addM=(k,n)=>{ const [y,m,d]=k.split("-").map(Number), t=new Date(Date.UTC(y,m-1+n,1)), end=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate(); t.setUTCDate(Math.min(d,end)); return t.toISOString().slice(0,10); };
  const SOON=14;
  function recap(r){ const t=(S.hr||{})[r.form]||{}, asked=!!t.again&&r.day<t.again, on=asked?t.again:addM(r.day,r.u18?t.young||3:t.every||6); return {on:on,due:on<=today(),soon:on<=addDays(today(),SOON),asked:asked}; }
  return {view,may,todo,rows,forget,recap,testsLeft,lessonsLeft,left:left1,arrive,own,start,spicePick,spiceWord,num:num1};
})();
