/* SLOOM 365 SPORT — deterministic reference order: header, display, ticker, league marks, fixtures. */
(()=>{'use strict';
 const arrange=()=>{
  const home=document.getElementById('home');if(!home)return;
  const header=home.querySelector(':scope > .sloom-header-top');if(!header)return;
  let anchor=header;
  for(const id of ['sloom-video-screen','newsTicker','sloomFeaturedLeagues']){
   const node=document.getElementById(id);if(!node)continue;
   if(node.parentElement!==home)home.insertBefore(node,anchor.nextElementSibling);
   else if(node.previousElementSibling!==anchor)anchor.insertAdjacentElement('afterend',node);
   anchor=node;
  }
  const matches=home.querySelector(':scope > .sloom-main-match-area');
  if(matches){if(matches.parentElement!==home)home.insertBefore(matches,anchor.nextElementSibling);else if(matches.previousElementSibling!==anchor)anchor.insertAdjacentElement('afterend',matches);}
 };
 let queued=false;
 const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;arrange()});};
 const start=()=>{arrange();schedule();const home=document.getElementById('home');if(home&&'MutationObserver'in window)new MutationObserver(schedule).observe(home,{childList:true,subtree:true});};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();