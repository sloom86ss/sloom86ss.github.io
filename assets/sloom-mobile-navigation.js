/* SLOOM 365 SPORT — bottom section navigation, AI stays in header */
(()=>{'use strict';
 const init=()=>{
  if(document.querySelector('.sloom-mobile-bottom-nav'))return;
  const ai=document.getElementById('sloomAIButton');
  const actions=document.getElementById('sloom-header-actions');
  if(ai&&actions&&!ai.classList.contains('sloom-ai-header-action')){
   ai.classList.add('sloom-ai-header-action');
   actions.appendChild(ai);
   document.getElementById('sloomAIModal')?.classList.add('sloom-ai-header-modal');
  }
  const nav=document.createElement('nav');
  nav.className='sloom-mobile-bottom-nav';
  nav.setAttribute('aria-label','اختيار أقسام الموقع');
  const items=[
   {label:'المباريات',icon:'⚽',href:'#matches'},
   {label:'مباشر',icon:'📡',href:'#liveBoard',live:true},
   {label:'الترتيب',icon:'🏆',href:'#standingsTables'},
   {label:'الأندية',icon:'🛡️',href:'#teamsDirectory'},
   {label:'الأخبار',icon:'📰',href:'#news'},
   {label:'الملخصات',icon:'🎬',href:'#sloom-video-screen'}
  ];
  items.forEach((item,index)=>{
   const a=document.createElement('a');a.href=item.href;
   a.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';
   if(index===0)a.classList.add('is-active');
   if(item.live)a.addEventListener('click',()=>{document.querySelector('#dayFilters [data-day="live"]')?.click();});
   nav.appendChild(a);
  });
  document.body.appendChild(nav);
  const setActive=()=>{
   const hash=location.hash||'#matches';
   nav.querySelectorAll('a').forEach(a=>a.classList.toggle('is-active',a.getAttribute('href')===hash));
  };
  nav.addEventListener('click',event=>{
   const a=event.target.closest('a');if(!a)return;
   nav.querySelectorAll('a').forEach(node=>node.classList.toggle('is-active',node===a));
  });
  window.addEventListener('hashchange',setActive);setActive();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();