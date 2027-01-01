"use strict";
/* A line to read while HQ opens. It picks one when the page loads and never waits for anything, so opening is no slower.
   The first list is the café's own words, so none has a name under it. The second is Muhammad Ali's, and shows his name. Add or change one here, one to a line. */
const Quote=(()=>{
  const OURS=[
    "Keep on trucking.",
    /* kitchen */
    "Good food starts with a clean board.",
    "Taste it. Then taste it again.",
    "Sharp knives, clear heads, kind words.",
    "Season with care.",
    "Every plate is someone’s favourite part of the day.",
    "Clean as you go, and the end of the day is easy.",
    "Low heat, high standards.",
    "Make it like it’s for your nan.",
    "The secret ingredient is getting the prep done.",
    "Happy kitchen, happy plates.",
    "One good coffee can turn a morning around.",
    "Look after the little things and the plate looks after itself.",
    /* general */
    "Small steps still get you there.",
    "Do the next right thing.",
    "You’ve done hard days before. You’ll do this one too.",
    "Start where you are.",
    "Be the person who makes someone’s day.",
    "Progress beats perfect.",
    "Ask for help. That’s what the team is for.",
    "A good day is made of small good things.",
    "Teamwork makes the lunch rush lighter.",
    "Smile first. It’s catching.",
    "Little birds build big nests, one twig at a time.",
    "Spread your wings today."];
  /* The café asked for these. Many lines passed round as Ali's aren't his ("Impossible is nothing" is from an advert), so only add one that traces back to where he said or wrote it. */
  const ALI=[
    "Float like a butterfly, sting like a bee.", /* weigh-in before the first Liston fight, Miami Beach, 25 February 1964 */
    "The will must be stronger than the skill.", /* his book The Greatest: My Own Story, 1975, page 365 */
    "I’m free to be what I want.", /* New York Times, 27 February 1964 */
    "Champions are made from something they have deep inside them: a desire, a dream, a vision.", /* The Greatest, page 365 */
    "We are only brave when we have something to lose and we still try."]; /* his book The Soul of a Butterfly, 2004, "Confronting Fear", page 28 */
  /* The famous ones are in lines.js. All of them are mixed so each kind comes round evenly: this order never changes from one day to the next, and never puts two neighbours in a list side by side. */
  const WHO=new Map([...ALI.map(q=>[q,"Muhammad Ali"]),...LINES_FAMOUS.map(x=>[x[0],x[1]])]);
  const LINES=[...OURS,...ALI,...LINES_FAMOUS.map(x=>x[0])].map((q,i)=>[(i*0.6180339887)%1,q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const said=q=>WHO.has(q)?[q,el("span",{class:"saidby",text:WHO.get(q)})]:q;
  let n=Math.floor(Math.random()*LINES.length);
  try{ const last=+localStorage.getItem("tbn-quote"); if(localStorage.getItem("tbn-quote")!==null&&last===n) n=(n+1)%LINES.length; localStorage.setItem("tbn-quote",String(n)); }catch(e){} /* never the same one twice running */
  /* Home keeps one line all day, so it doesn't change while people work. The next day brings the next one. */
  const day=()=>Math.round(keyDate(today()).getTime()/864e5);
  const home=()=>el("p",{class:"homeq"},said(LINES[day()%LINES.length]));
  /* Joke of the day and fact of the day: two little speech bubbles right under the quote, on everyone’s dashboard. Nothing shows until one is pressed, and pressing it again puts it away. Which one is open is remembered, so a redraw in the background doesn't shut it, but it starts shut for the next person and the next day. */
  const DAILY=[["joke","Joke of the day",()=>{ const [q,a]=LINES_JOKES[day()%LINES_JOKES.length]; return [el("span",{text:q+" "}),el("b",{text:a})]; }],
               ["fact","Fact of the day",()=>[el("span",{text:LINES_FACTS[day()%LINES_FACTS.length][0]})]]];
  let open="", whose="";
  const daily=()=>{ const me=(S.me?S.me.name:"")+"|"+today(); if(whose!==me){ whose=me; open=""; }
    const say=el("p",{class:"dailysay",id:"dailySay",role:"status"});
    const bs=DAILY.map(([k,t])=>el("button",{class:"dailyb "+k,type:"button","aria-controls":"dailySay",text:t,onclick:()=>{ open=open===k?"":k; show(); }}));
    const show=()=>{ DAILY.forEach(([k,,f],i)=>{ bs[i].setAttribute("aria-expanded",String(open===k)); if(open===k) say.replaceChildren(...f()); }); say.hidden=!open; if(!open) say.replaceChildren(); };
    show(); return el("div",{class:"daily"},el("div",{class:"dailybs"},bs),say); };
  return {LINES,ALI,said,home,daily,line:()=>el("p",{class:"quote"},said(LINES[n]))};
})();
