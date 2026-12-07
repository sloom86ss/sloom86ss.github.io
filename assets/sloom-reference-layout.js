/* SLOOM 365 SPORT — compact header flow; no duplicate top section bar */
(()=>{'use strict';
 const arrange=()=>{
  const header=document.querySelector('.sloom-header-top');
  const ticker=document.getElementById('newsTicker');
  if(header&&ticker&&ticker.previousElementSibling!==header)header.insertAdjacentElement('afterend',ticker);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrange,{once:true});else arrange();
})();