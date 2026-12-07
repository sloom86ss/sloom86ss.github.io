/* SLOOM 365 SPORT — mobile bottom navigation */
(()=>{'use strict';
 const init=()=>{
  if(document.querySelector('.sloom-mobile-bottom-nav'))return;
  const nav=document.createElement('nav');nav.className='sloom-mobile-bottom-nav';nav.setAttribute('aria-label','التنقل الرئيسي');
  const items=[
   {label:'محلل AI',icon:'▤',action:'ai'},
   {label:'الترتيب',icon:'☷',href:'#standingsTables'},
   {label:'مباشر',icon:'▷',action:'live'},
   {label:'الأهداف',icon:'▣',href:'#sloom-video-screen'},
   {label:'المباريات',icon:'⚽',href:'#matches',active:true}
  ];
  items.forEach(item=>{
   const el=item.href?document.createElement('a'):document.createElement('button');
   if(item.href)el.href=item.href;else{el.type='button';el.addEventListener('click',()=>{
    if(item.action==='ai')document.getElementById('sloomAIButton')?.click();
    if(item.action==='live'){
     const live=document.querySelector('#dayFilters [data-day="live"]');
     live?.click();document.getElementById('matches')?.scrollIntoView({behavior:'smooth',block:'start'});
    }
   });}
   el.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';
   if(item.active)el.classList.add('is-active');
   nav.appendChild(el);
  });
  document.body.appendChild(nav);
  nav.addEventListener('click',event=>{
   const target=event.target.closest('a,button');if(!target)return;
   nav.querySelectorAll('a,button').forEach(node=>node.classList.toggle('is-active',node===target));
  });
  const setActive=()=>{
   const hash=location.hash;
   const index=hash==='#standingsTables'?1:hash==='#sloom-video-screen'?3:hash==='#matches'?4:-1;
   if(index>=0)nav.querySelectorAll('a,button').forEach((node,i)=>node.classList.toggle('is-active',i===index));
  };
  window.addEventListener('hashchange',setActive);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();