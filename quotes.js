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
  /* One of Ali's after every few of ours, so they come round through the month and not all in one week */
  const gap=Math.floor(OURS.length/ALI.length), LINES=OURS.flatMap((q,i)=>(i+1)%gap===0&&ALI[(i+1)/gap-1]?[q,ALI[(i+1)/gap-1]]:[q]);
  const said=q=>ALI.includes(q)?[q,el("span",{class:"saidby",text:"Muhammad Ali"})]:q;
  let n=Math.floor(Math.random()*LINES.length);
  try{ const last=+localStorage.getItem("tbn-quote"); if(localStorage.getItem("tbn-quote")!==null&&last===n) n=(n+1)%LINES.length; localStorage.setItem("tbn-quote",String(n)); }catch(e){} /* never the same one twice running */
  /* Home keeps one line all day, so it doesn't change while people work. The next day brings the next one. */
  const home=()=>el("p",{class:"homeq"},said(LINES[Math.round(keyDate(today()).getTime()/864e5)%LINES.length]));
  return {LINES,ALI,said,home,line:()=>el("p",{class:"quote"},said(LINES[n]))};
})();
