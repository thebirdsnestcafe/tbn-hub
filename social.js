"use strict";
/* ---- Social media: ideas for Instagram and Facebook, planned on the to-do list ----
   Directors only. The hub never posts anything and isn't connected to any account: it writes, plans, copies and reminds.
   A planned post is an ordinary job on the list "Social media", so it shows on the day, the week ahead and the calendar. */
const Social=(()=>{
  const LIST="Social media", OPEN="We’re open Tuesday to Saturday in Shrewsbury Market Hall.", TAGS="#TheBirdsNestCafe #Shrewsbury #ShrewsburyMarketHall #ShropshireFood", STEPS=["Take the photo or video","Post on Instagram","Post on Facebook"];
  /* [id, kind, title, caption, photo, a dish that has to be in our recipes]. Nothing here says what a dish is free from. [Square brackets] are for you to fill in. */
  const IDEAS=[
    ["beast","Food","The Beast","This is The Beast. It’s big, it’s messy and it’s not sorry.\n\nHands or cutlery? Tell us below.","Cut in half, close up, held in two hands","^the beast"],
    ["elvis","Food","The Elvis Presley","Waffle, bacon, peanut butter, maple syrup. Yes, together. Yes, really.\n\nTag the friend who’d order this without blinking.","Maple syrup being poured, as a short video","^elvis"],
    ["cowboy","Food","Cowboy eggs","Saddle up. Cowboy eggs: spicy nduja, eggs, avocado and lime on toast.\n\nWho needs a bit of heat this morning?","From above, with the yolk just broken","^cowboy eggs"],
    ["shrewsaka","Food","The Shrewsaka","Born in Shrewsbury, inspired by moussaka. Meet the Shrewsaka.\n\nBest name on the menu? We think so.","A slice with the layers showing","^shrewsaka"],
    ["rarebit","Food","Welsh rarebit","We’re close enough to the border to take this one seriously. Welsh rarebit, done our way.\n\nIs it just posh cheese on toast? Discuss.","The top bubbling, straight from the grill","^welsh rarebit"],
    ["massaman","Food","Thai massaman","Cold outside, warm in the Market Hall. Our Thai massaman is a slow, cosy bowl of a lunch.\n\nPerfect after a wander round the market.","Steam rising from the bowl by a window","^thai massaman"],
    ["chaat","Food","Chickpea chaat","Crunchy, tangy, colourful. The chickpea chaat is a lunch that wakes you up.\n\nHave you tried it yet?","From above, so all the colours show","^chickpea chaat"],
    ["shawarma","Food","Celeriac shawarma","Celeriac. Trust us on this one.\n\nOur celeriac shawarma turns the ugliest veg on the market into something you’ll come back for.","A whole raw celeriac next to the finished dish","^celeriac shawarma"],
    ["fries","Food","Pick your loaded fries","Loaded fries, three ways: poutine, Indian or hummus.\n\nYou can only pick one. Go.","All three in a row, from above","loaded fries"],
    ["coronation","Food","Coronation chicken sandwich","Coronation chicken, but with crisps. Because every good sandwich needs a crunch.\n\nCrisps in a sandwich: yes or no?","Bite taken out, crisps showing","^coronation chicken"],
    ["toastie","Food","Three cheese toastie","One cheese is fine. Two is nice. Three is lunch.\n\nTell us you can resist this pull.","The cheese pull, as a slow video","three cheese"],
    ["porridge","Food","A bowl of porridge","Not every breakfast has to be a big one. Porridge, a hot drink and ten quiet minutes.\n\nWhat’s your topping?","Hands round the bowl","^porridge"],
    ["wall","Food","Best breakfast photo of the week","You take better photos than us. Here’s our favourite from this week, thank you [name].\n\nTag us in yours and we’ll share the best ones.","A customer’s photo. Ask them first"],
    ["pick","Food","Dish of the week","Dish of the week: [dish].\n\n[Say in one line why you love it.]\n\nHere until [day], or until it’s gone.","The dish at the pass, before it goes out"],

    ["who","People","Meet the team","Meet [name].\n\nOn a busy Saturday you’ll find them [what they do]. Their order: [dish].\n\nSay hello next time you’re in.","A natural photo at work. Ask them first"],
    ["order","People","What we eat on our break","We asked the team what they actually eat on their break. The answers: [name and dish, name and dish].\n\nWho has the best taste?","Staff plates on a table"],
    ["regular","People","A regular’s usual","[Name] has been coming in for [how long]. Same seat, same order: [dish].\n\nTo all our regulars, thank you. You make this place.","The regular with their usual. Ask them first"],
    ["owners","People","Hello from Elliot and Chloée","For anyone new here, hello. We’re Elliot and Chloée and this is our café.\n\n[Say in one line why you opened it.]\n\nCome and say hi.","The two of you behind the counter"],
    ["thanks","People","Thank you","A small café runs on people coming back. So thank you for every breakfast, every coffee and every kind word this week.\n\nGood vibes only.","The team together at closing"],

    ["open7","Behind the scenes","Before we open","The bit you don’t see. Lights on, ovens on, coffee first.\n\nSee you when the doors open.","A 10 second video of setting up"],
    ["prep","Behind the scenes","Prep in 15 seconds","From chopping board to plate in 15 seconds. It takes us a bit longer in real life.","Sped-up video of one dish being made"],
    ["market","Behind the scenes","Shopping in the Market Hall","One of the best things about our spot: [ingredient] from [stall], a few steps from our kitchen.\n\nShop small, eat well.","Buying from the stall. Ask the stallholder first"],
    ["neighbour","Behind the scenes","A Market Hall neighbour","Neighbour love. If you’re in for breakfast, go and see [stall] after for [what they sell].\n\nWhat’s your favourite stall?","Their stall, and tag them. Ask first"],
    ["new","Behind the scenes","Testing something new","Something new is being tested in the kitchen. All we’ll say is: [one clue].\n\nGuesses below.","A close-up that gives nothing away"],
    ["close","Behind the scenes","That’s a wrap","That’s us done for the week. Feet up.\n\nBack on Tuesday. What are you having first?","Chairs up, lights low"],
    ["coffee","Behind the scenes","The first coffee of the day","Nobody talks to us until this has happened.\n\nHow do you take yours?","The coffee pouring, close up, with the sound on"],

    ["poll1","Fun","Sweet or savoury?","Breakfast debate. Waffles and maple syrup, or a full English?\n\nThere is a right answer and we’re watching.","The two plates side by side. Works well as a story poll"],
    ["poll2","Fun","Sauce rules","Bacon sandwich. Red sauce, brown sauce or nothing?\n\nChoose carefully.","A bacon sandwich with both bottles"],
    ["egg","Fun","How do you like your eggs?","Scrambled or fried? What your egg order says about you:\n\nScrambled: calm, kind, good with dogs.\nFried: up before everyone else.\n\nAre we right?","Both on toast, from above"],
    ["bird","Fun","Spot the bird","Our bird gets everywhere. Next time you’re in, see how many you can find and tell us your number.","The bird logo hiding somewhere in the café"],
    ["caption","Fun","Caption this","Caption this one for us. Funniest answer gets our respect.","A silly photo from the week"],
    ["rain","Fun","Rainy day","It’s raining. The Market Hall has a roof. We have hot food.\n\nYou can see where this is going.","Rain outside, something hot in front of it"],
    ["sat","Fun","Saturday plan","Saturday plan: market, breakfast, another coffee, home.\n\nWho are you bringing?","A full table from above"],
    ["save","Fun","Save this for later","Three things to try on your next visit:\n\n1. [dish]\n2. [dish]\n3. [drink]\n\nSave this so you don’t forget.","Three photos to swipe through"]
  ];
  const BACK="2027-01-04"; /* closed until Tuesday 5 January 2027 */
  const nth=(y,m,d,n)=>{ const f=new Date(y,m,1).getDay(); return new Date(y,m,1+(d-f+7)%7+7*(n-1)); }, iso=d=>dayKey(d);
  function easter(y){ const a=y%19,b=Math.floor(y/100),c=y%100,d=b>>2,e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114; return y+"-"+pad(Math.floor(n/31))+"-"+pad(n%31+1); }
  /* Days worth posting about. [id, the day, how many days before to post, title, caption, photo] */
  function dates(y){ const E=easter(y), L=[
    ["burns",y+"-01-25",1,"Burns Night","Burns Night is here. We can’t promise poetry, but we can promise something warm.\n\nWhat’s your favourite Scottish dish?","Something hearty from the menu"],
    ["pancake",addDays(E,-47),1,"Pancake Day","Pancake Day. Lemon and sugar, or are you a chocolate spread person?\n\nNo judgement. A little judgement.","[Whatever you’re serving that day]"],
    ["valentine",y+"-02-14",3,"Valentine’s Day","Forget the candles. Take someone for a proper breakfast.\n\n"+OPEN,"Two coffees, two forks, one plate"],
    ["davids",y+"-03-01",0,"St David’s Day","Happy St David’s Day to all our friends over the border.\n\nWelsh rarebit, anyone?","Rarebit with a daffodil on the table"],
    ["mothers",addDays(E,-21),4,"Mother’s Day","Mother’s Day is on Sunday. We’re closed on Sundays, so bring her in for a treat before then.\n\nTag your mum. She’ll pretend not to like it.","A table for two, with flowers"],
    ["patrick",y+"-03-17",0,"St Patrick’s Day","Happy St Patrick’s Day. Come in, sit down, have something good.","Something green on a plate"],
    ["easter",E,4,"Easter","The Easter weekend is coming. Our hours: [add your Easter hours].\n\nHot cross buns: toasted or not?","Something Easter on the counter"],
    ["george",y+"-04-23",0,"St George’s Day","St George’s Day calls for a full English. We don’t make the rules.","A full English from above"],
    ["fathers",iso(nth(y,5,0,3)),4,"Father’s Day","Father’s Day is on Sunday. He says he doesn’t want a fuss. He does want a big breakfast.\n\nBring him in before then, we’re closed on Sundays.","The biggest breakfast on the menu"],
    ["coffee",y+"-10-01",0,"International Coffee Day","It’s International Coffee Day. As if we needed a reason.\n\nWhat’s your order?","Latte art, or a good attempt"],
    ["oats",y+"-10-10",1,"World Porridge Day","World Porridge Day is a real thing, on 10 October. We’re quite happy about it.\n\nTell us your best topping.","A bowl of porridge with toppings"],
    ["halloween",y+"-10-31",1,"Halloween","Nothing scary here, except how fast the good tables go.\n\nHappy Halloween.","A pumpkin on the counter"],
    ["bonfire",y+"-11-05",0,"Bonfire Night","Off to the fireworks tonight? Warm up with a proper lunch first.","A hot bowl or a hot drink"],
    ["small",iso(nth(y,11,6,1)),1,"Small Business Saturday","It’s Small Business Saturday. Every breakfast you buy here goes to a small team who really do notice.\n\nTag a local business you love.","The team, or a few neighbours in the Market Hall"],
    ["xmas",y+"-12-20",0,"Christmas hours","Our Christmas hours: [add your last day and first day back].\n\nThank you for a brilliant year. Good vibes only.","The café with the lights on"]];
    if(y===2027) L.push(["back1","2027-01-05",3,"We’re back on Tuesday","Missed us? We’ve missed you.\n\nWe’re back on Tuesday 5 January. "+OPEN+"\n\nWhat are you ordering first?","The front of the café, or the bird"],["back2","2027-01-05",0,"We’re open","Doors open, coffee on, we’re back.\n\nCome and say happy new year.","The first plate or the first coffee of the year"],["back3","2027-01-08",0,"First week back","That’s our first week back nearly done. Thank you to everyone who came in to say hello.\n\nNot been yet? "+OPEN,"A busy table"]);
    return L.map(([id,day,before,title,cap,photo])=>({id:id,k:"Dates",day:day,on:addDays(day,-before),t:title,c:cap,p:photo})); }
  const all=()=>IDEAS.filter(x=>!x[5]||S.recipes.some(r=>r.type==="dish"&&r.live!==false&&new RegExp(x[5],"i").test(r.name))).map(x=>({id:x[0],k:x[1],t:x[2],c:x[3],p:x[4]}));
  const coming=()=>{ const y=+today().slice(0,4), end=addDays(today(),42); return dates(y).concat(dates(y+1)).filter(d=>d.day>=today()&&d.on<=end).map(d=>Object.assign(d,{on:d.on<today()?today():d.on})).sort((a,b)=>a.on.localeCompare(b.on)); };
  const isPost=t=>!!t&&t.list===LIST&&t.area!=="home", posts=()=>todos().filter(isPost), has=i=>posts().some(p=>p.text===i.t);
  /* Three a week: food on Tuesday, people or behind the scenes on Thursday, something fun on Saturday. They move on each week. */
  function three(){
    const mon=dayKey(mondayOf(new Date())), wk=[today()>addDays(mon,5)?addDays(mon,7):mon,BACK].sort()[1], n=Math.floor(daysApart("2026-12-28",wk)/7)+(S.socSkip||0), A=all(), L=[["Food"],["People","Behind the scenes"],["Fun"]];
    return L.map((ks,j)=>{ const pool=A.filter(i=>ks.includes(i.k)); if(ks.length>1){ const a=pool.filter(i=>i.k===ks[0]), b=pool.filter(i=>i.k===ks[1]); pool.length=0; for(let i=0;i<Math.max(a.length,b.length);i++){ if(a[i]) pool.push(a[i]); if(b[i]) pool.push(b[i]); } } const m=pool.length; let k=((n%m)+m)%m; for(let i=0;i<m&&has(pool[k]);i++) k=(k+1)%m; const day=addDays(wk,[1,3,5][j]); return Object.assign({on:day<today()?today():day},pool[k]); });
  }
  const data=(i,o)=>Object.assign({text:i.t,who:S.me.id,due:i.on||"",time:"",repeat:"",days:"",area:"",priority:4,list:LIST,section:i.k,notes:i.c,remind:false,steps:STEPS.map((t,n)=>({t:n?t:t+(i.p?": "+i.p.replace(/[.]$/,""):""),d:false})).map(x=>({t:x.t.slice(0,120),d:false}))},o||{});
  const risky=/\b(allerg\w*|intoleran\w*|coeliac|celiac|vegan|dairy|free from|contains no|without (nuts?|gluten|milk|egg|wheat)|\w+[- ]free\b)/i;
  const tidy=s=>String(s).replace(/\n{3,}/g,"\n\n").trim();
  function dlg(t,idea){
    const v=t||data(idea||{t:"",c:"",k:"Own idea",p:""}), title=el("input",{type:"text",maxlength:"120",value:v.text}), cap=el("textarea",{maxlength:"1000",rows:"8"}), due=el("input",{type:"date",value:v.due||""}), tm=el("input",{type:"time",value:v.time||""}), warn=el("div",{"aria-live":"polite"}); cap.value=v.notes||"";
    const photo=((v.steps||[])[0]||{t:""}).t.split(": ").slice(1).join(": "), st=(v.steps||[]).map(x=>({t:x.t,d:x.d}));
    const check=()=>{ const m=cap.value.match(risky); warn.replaceChildren(...[/\[[^\]]+\]/.test(cap.value)&&el("p",{class:"banner",text:"Fill in the parts in [square brackets] first."}),m&&el("p",{class:"banner",text:"This says “"+m[0]+"”. Check it against the labels before you post it."})].filter(Boolean)); }; cap.addEventListener("input",check); check();
    const copy=(n,tags)=>btnTo("Copy for "+n,()=>{ if(!cap.value.trim()){ toast("Write the post first."); return; } if(/\[[^\]]+\]/.test(cap.value)){ toast("Fill in the parts in [square brackets] first."); cap.focus(); return; } copyText(tidy(cap.value)+(tags?"\n\n"+TAGS:""),"Copied for "+n); },true);
    const get=()=>Object.assign({},t?{who:t.who,priority:t.priority,remind:!!t.remind}:null,{text:title.value.trim(),notes:tidy(cap.value),due:due.value,time:tm.value,repeat:t&&t.repeat||"",days:t&&t.days||"",area:"",list:LIST,section:v.section||"Own idea",steps:st,priority:v.priority||4,who:v.who});
    const send=async()=>{ if(!title.value.trim()){ toast("Give the post a name."); title.focus(); return false; } return save([{op:"todo",id:t?t.id:undefined,data:get()}]); };
    openDlg(t?"Social media post":"Plan a post",[field("Name, just for you",title),field("The post",cap),warn,photo&&el("p",{class:"small muted",text:"Photo idea: "+photo}),el("p",{class:"small muted",text:"Instagram also gets: "+TAGS}),el("div",{class:"bar"},copy("Instagram",true),copy("Facebook",false)),el("div",{class:"two"},field("Day",due),field("Time (optional)",tm)),
      t&&st.length>0&&el("div",{class:"steps soc"},st.map((x,i)=>el("label",null,el("input",{type:"checkbox",checked:x.d,onchange:e=>{ x.d=e.target.checked; }}),el("span",{text:x.t.split(": ")[0]}))))],
     [el("button",{class:"btn",type:"button",text:t?"Save":"Add to my list",onclick:async()=>{ if(await send()){ closeDlg(); toast(due.value?(t?"Saved":"Planned for "+(due.value===today()?"today":shortDate(due.value))):"Saved for later"); } }}),
      t&&el("button",{class:"btn ghost",type:"button",text:"It’s posted",onclick:async()=>{ const c=S.todos[t.id]; if(c&&await send()){ closeDlg(); const d=S.todos[t.id]; if(d&&!d.done) await todoTick(Object.assign({id:t.id},d)); } }}),
      t&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove this post?",t.text,"Remove",()=>delDoc("todos",t.id))}),cancelBtn()]);
    if(!t&&!idea) title.focus();
  }
  const ideaRow=(i,add)=>el("div",{class:"row idea"},el("div",{class:"grow"},el("div",{class:"small muted",text:i.day?shortDate(i.day)+(i.on!==i.day?" · post on "+shortDate(i.on):""):i.on?shortDate(i.on)+" · "+i.k:i.k}),el("div",{class:"label",text:i.t}),el("div",{class:"small",text:i.c.split("\n")[0]})),
    has(i)?el("span",{class:"tag ok",text:"On your list"}):btnTo(add||"Use this",()=>dlg(null,i)));
  function postRow(t){ const late=!t.done&&t.due&&t.due<today(), done=(t.steps||[]).filter(x=>x.d).length;
    return el("div",{class:"row"+(t.done?" done":"")},el("button",{class:"tick",type:"button","aria-pressed":String(!!t.done),"aria-label":(t.done?"Not posted yet: ":"Posted: ")+t.text,text:t.done?"✓":"",onclick:()=>todoTick(t,!!t.done)}),
      el(t.done?"div":"button",{class:"grow plain",type:t.done?null:"button",onclick:t.done?null:()=>dlg(t)},el("span",{class:"label",text:t.text}),el("div",{class:"small muted",text:t.done?"Posted "+niceDate(dayKey(new Date(t.doneAt))):[t.due?(t.due===today()?"Today":shortDate(t.due)):"No day yet",t.time,done&&done+" of "+t.steps.length+" steps done",/\[[^\]]+\]/.test(t.notes||"")&&"has gaps to fill in"].filter(Boolean).join(" · ")})),
      late?el("span",{class:"tag fail",text:"Late"}):t.due===today()&&!t.done?el("span",{class:"tag warn",text:"Today"}):null); }
  function view(){
    const P=posts(), open=P.filter(t=>!t.done), done=P.filter(t=>t.done), T=three(), left=T.filter(i=>!has(i)), D=coming(), kinds=["Food","People","Behind the scenes","Fun"], cat=kinds.includes(S.cat)?S.cat:"";
    return [el("div",{class:"head"},el("h2",{text:"Social media"}),el("div",{class:"bar"},btnTo("Write my own",()=>dlg(),true))),el("p",{class:"muted",text:"Pick an idea, change the words, plan the day. When it’s time, copy it into Instagram and Facebook. The hub never posts for you."}),
      el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Your posts"}),open.length>0&&el("span",{class:"count",text:String(open.length)})),open.length?open.map(postRow):emptyRow("Nothing planned yet. Start with the three below.")),
      el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:today()<BACK?"Three for the first week back":"Three for "+(T[0].on>today()&&wday(today())===7?"next":"this")+" week"})),T.map(i=>ideaRow(i)),el("div",{class:"cardf"},el("button",{class:"btn quiet",type:"button",text:"Show me three others",onclick:()=>{ S.socSkip=(S.socSkip||0)+1; render(); }}),left.length>1&&btnTo("Plan all "+left.length,async()=>{ if(await save(left.map(i=>({op:"todo",data:data(i)})))) toast(left.length+" posts planned"); },true))),
      D.length>0&&el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Dates coming up"})),D.map(i=>ideaRow(i))),
      el("h2",{text:"More ideas"}),pickChips([["","All"],...kinds.map(k=>[k,k])]),el("div",{class:"sheet"},all().filter(i=>!cat||i.k===cat).map(i=>ideaRow(i))),el("p",{class:"small muted",text:"Dishes come from the recipes in the hub. Check a dish is on that day before you post about it."}),
      ...(done.length?[el("h2",{text:"Posted in the last two weeks"}),el("div",{class:"sheet"},done.map(postRow))]:[])];
  }
  return {view,isPost,open:dlg,ideas:all,dates,three};
})();
