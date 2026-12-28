"use strict";
/* The copyright line at the bottom of every page, the login page and the printed allergen sheets.
   The name is the one on Companies House (company 10468625), so keep the spelling exactly. The year is always this year. */
const Notice=(()=>{
  const text=()=>"© "+new Date().getFullYear()+" Le Nid D’Oiseaux Limited, trading as The Bird’s Nest Café";
  document.getElementById("copy").textContent=text();
  return {text};
})();
