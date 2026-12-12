/* SLOOM 365 SPORT — five-item reference navigation. */
(()=>{'use strict';const init=()=>{
 if(document.querySelector('.sloom-mobile-bottom-nav'))return;
 const nav=document.createElement('nav');nav.className='sloom-mobile-bottom-nav';nav.setAttribute('aria-label','التنقل الرئيسي');
 const items=[
  {label:'الرئيسية',icon:'⌂',href:'#home'},
  {label:'المباريات',icon:'⚽',href:'#matches'},
  {label:'مباشر',icon:'◉',href:'#liveBoard'},
  {label:'البطولات',icon:'🏆',href:'#standingsTables'},
  {label:'الملخصات',icon:'▶',href:'#sloom-video-screen'}
 ];
 items.forEach((item,i)=>{const a=document.createElement('a');a.href=item.href;a.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';if(i===1)a.classList.add('is-active');nav.appendChild(a)});
 document.body.appendChild(nav);
};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();