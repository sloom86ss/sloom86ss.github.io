/* SLOOM 365 SPORT — compact four-tab bottom navigation */
(()=>{'use strict';
 const init=()=>{
  if(document.querySelector('.sloom-mobile-bottom-nav'))return;
  const ai=document.getElementById('sloomAIButton'),actions=document.getElementById('sloom-header-actions');
  if(ai)ai.remove();const root=document.getElementById('sloomSmartChat');
  if(root&&actions&&root.parentElement!==actions)actions.appendChild(root);
  const nav=document.createElement('nav');nav.className='sloom-mobile-bottom-nav';nav.setAttribute('aria-label','أقسام الموقع');
  const items=[{label:'المباريات',icon:'⚽',href:'#matches'},{label:'الترتيب',icon:'🏆',href:'#standingsTables'},{label:'الهدافون',icon:'🥇',href:'#leagueLeaders'},{label:'الملخصات',icon:'🎬',href:'#sloom-video-screen'}];
  items.forEach((item,i)=>{const a=document.createElement('a');a.href=item.href;a.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';if(i===0)a.classList.add('is-active');nav.appendChild(a)});
  document.body.appendChild(nav);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();