/* SLOOM365SPORT — single bottom navigation with the chat launcher in its last slot. */
(()=>{'use strict';
 const init=()=>{
  if(document.querySelector('.sloom-mobile-bottom-nav'))return;
  const root=document.getElementById('sloomSmartChat');
  const nav=document.createElement('nav');nav.className='sloom-mobile-bottom-nav';nav.setAttribute('aria-label','أقسام الموقع');
  const items=[
   {label:'المباريات',icon:'⚽',href:'#matches',active:true},
   {label:'ترتيب الأندية',icon:'🏆',href:'#standingsTables'},
   {label:'الهدافون',icon:'🥇',href:'#leagueLeaders'},
   {label:'الملخصات',icon:'🎬',href:'#sloom-video-screen'}
  ];
  items.forEach(item=>{const a=document.createElement('a');a.href=item.href;a.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';if(item.active)a.classList.add('is-active');nav.appendChild(a)});
  if(root&&window.matchMedia('(max-width:760px)').matches){root.classList.add('sloom-chat-bottom-slot');nav.appendChild(root)}
  document.body.appendChild(nav);
  nav.addEventListener('click',event=>{const target=event.target.closest('a');if(!target)return;nav.querySelectorAll('a').forEach(node=>node.classList.toggle('is-active',node===target))});
  const setActive=()=>{const hash=location.hash;const index=hash==='#standingsTables'?1:hash==='#leagueLeaders'?2:hash==='#sloom-video-screen'?3:hash==='#matches'?0:-1;if(index>=0)nav.querySelectorAll('a').forEach((node,i)=>node.classList.toggle('is-active',i===index))};
  window.addEventListener('hashchange',setActive);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();