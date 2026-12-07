/* SLOOM 365 SPORT — remove duplicate floating chat/AI controls on phones */
(()=>{'use strict';
 const init=()=>{
  const root=document.getElementById('sloomSmartChat');
  const actions=document.getElementById('sloom-header-actions');
  const launcher=document.getElementById('sloomChatLauncher');
  const oldAI=document.getElementById('sloomAIButton');
  const oldModal=document.getElementById('sloomAIModal');
  if(oldAI)oldAI.remove();
  if(oldModal)oldModal.remove();
  if(root&&actions&&root.parentElement!==actions){
   actions.appendChild(root);
  }
  if(launcher){
   launcher.setAttribute('aria-label','فتح محادثة سلوم AI');
   const label=launcher.querySelector('span:not(.sloom-chat-crown)');
   if(label)label.textContent='سلوم AI';
  }
  const matchModal=document.getElementById('clubModal');
  if(matchModal){
   const sync=()=>document.body.classList.toggle('sloom-match-details-open',matchModal.classList.contains('open'));
   new MutationObserver(sync).observe(matchModal,{attributes:true,attributeFilter:['class']});
   sync();
  }
  const livePage=document.getElementById('sloomLiveMatchPage');
  if(livePage){
   const syncLive=()=>document.body.classList.toggle('sloom-match-details-open',!livePage.hidden);
   new MutationObserver(syncLive).observe(livePage,{attributes:true,attributeFilter:['hidden']});
  }
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();