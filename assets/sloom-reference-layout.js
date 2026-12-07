/* SLOOM 365 SPORT — reference-style section navigation */
(()=>{'use strict';
 const init=()=>{
  const header=document.querySelector('.sloom-header-top');
  const ticker=document.getElementById('newsTicker');
  if(!header||!ticker||document.querySelector('.sloom-reference-tabs'))return;
  const nav=document.createElement('nav');
  nav.className='sloom-reference-tabs';
  nav.setAttribute('aria-label','التنقل بين أقسام سلوم 365 سبورت');
  nav.innerHTML=[
   ['#matches','⚽','المباريات'],
   ['#liveBoard','📡','مباشر'],
   ['#standingsTables','🏆','البطولات'],
   ['#teamsDirectory','🛡️','الأندية'],
   ['#news','📰','الأخبار'],
   ['#sloom-video-screen','🎬','الملخصات']
  ].map(([href,icon,label],i)=>'<a href="'+href+'"'+(i===0?' class="is-active"':'')+'><span aria-hidden="true">'+icon+'</span><span>'+label+'</span></a>').join('');
  header.insertAdjacentElement('afterend',nav);
  const links=[...nav.querySelectorAll('a')];
  const setActive=()=>{
   const hash=location.hash||'#matches';
   links.forEach(a=>a.classList.toggle('is-active',a.getAttribute('href')===hash));
  };
  nav.addEventListener('click',event=>{
   const link=event.target.closest('a');if(!link)return;
   links.forEach(a=>a.classList.toggle('is-active',a===link));
  });
  window.addEventListener('hashchange',setActive);
  setActive();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();