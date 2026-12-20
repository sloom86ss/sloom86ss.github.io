/* SLOOM 365 SPORT — clean bottom shortcuts with direct SLOOM AI access. */
(()=>{'use strict';const init=()=>{
 if(document.querySelector('.sloom-mobile-bottom-nav'))return;
 const root=document.getElementById('sloomSmartChat'),actions=document.getElementById('sloom-header-actions');
 const launcher=document.getElementById('sloomChatLauncher');
 if(root&&actions&&root.parentElement!==actions)actions.appendChild(root);
 const nav=document.createElement('nav');nav.className='sloom-mobile-bottom-nav';nav.setAttribute('aria-label','أقسام الموقع');
 const items=[
  {label:'المباريات',icon:'⚽',href:'#matches'},
  {label:'الأخبار',icon:'📰',href:'./news.html'},
  {label:'ترتيب الأندية',icon:'🏆',href:'#standingsTables'},
  {label:'الهدافون',icon:'🥇',href:'#leagueLeaders'},
  {label:'الملخصات',icon:'🎬',href:'#sloom-video-screen'}
 ];
 items.forEach((item,i)=>{const a=document.createElement('a');a.href=item.href;a.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';if(i===0)a.classList.add('is-active');nav.appendChild(a)});
 const chat=document.createElement('button');chat.type='button';chat.className='sloom-chat-nav-button';chat.innerHTML='<span class="nav-icon" aria-hidden="true">👑</span><span>شات سلوم</span>';chat.setAttribute('aria-label','فتح شات سلوم الذكي');chat.addEventListener('click',()=>launcher?.click());nav.appendChild(chat);
 document.body.appendChild(nav);
};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();