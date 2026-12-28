"use strict";
/* A line to read while HQ opens. It picks one when the page loads and never waits for anything, so opening is no slower.
   These are the café's own words, so none has a name under it. Add or change one here, one to a line. */
const Quote=(()=>{
  const LINES=[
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
  let n=Math.floor(Math.random()*LINES.length);
  try{ const last=+localStorage.getItem("tbn-quote"); if(localStorage.getItem("tbn-quote")!==null&&last===n) n=(n+1)%LINES.length; localStorage.setItem("tbn-quote",String(n)); }catch(e){} /* never the same one twice running */
  /* Home keeps one line all day, so it doesn't change while people work. The next day brings the next one. */
  const home=()=>el("p",{class:"homeq",text:LINES[Math.round(keyDate(today()).getTime()/864e5)%LINES.length]});
  return {LINES,home,line:()=>el("p",{class:"quote",text:LINES[n]})};
})();
