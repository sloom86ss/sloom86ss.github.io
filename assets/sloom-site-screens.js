/* SLOOM 365 — real screen navigation, sections only appear when selected */
(()=>{'use strict';
 const init=()=>{
  const main=document.querySelector('main.wrap');if(!main||main.dataset.sloomScreensReady)return;
  main.dataset.sloomScreensReady='1';
  const $=s=>main.querySelector(s);
  const wrap=(nodes,className,title)=>{
   const present=nodes.filter(Boolean);if(!present.length)return null;
   const box=document.createElement('section');box.className=className;
   if(title){const h=document.createElement('h2');h.className='sloom-section-heading';h.textContent=title;box.appendChild(h);}
   present[0].parentNode.insertBefore(box,present[0]);
   present.forEach(node=>box.appendChild(node));
   return box;
  };
  const clubsHeading=[...main.querySelectorAll('.section-head')].find(el=>el.textContent.includes('دليل الأندية'));
  const clubs=wrap([clubsHeading,$('#teamSearch'),$('#teamsDirectory')],'sloom-clubs-screen','🏟️ دليل الأندية');
  const newsHeading=$('#news');
  const news=wrap([newsHeading,$('.install-app-slot')],'sloom-news-screen','📰 أخبار وإعدادات الموقع');
  const views={
   matches:[$('.sloom-hero-screen'),$('.sloom-mini-ad[data-ad-slot="top-match"]'),$('#sloomFeaturedMatch'),$('.sloom-match-marquee'),$('.sloom-main-match-area')],
   live:[$('.sloom-main-match-area'),$('#liveBoard')],
   standings:[$('#leagueLeaders'),$('.sloom-standings-section')],
   clubs:[clubs],
   news:[news],
   highlights:[$('#sloom-video-screen')]
  };
  const nav=document.querySelector('.sloom-mobile-bottom-nav');
  const names={matches:'المباريات',live:'مباشر',standings:'الترتيب',clubs:'الأندية',news:'الأخبار',highlights:'الملخصات'};
  const anchors={'#matches':'matches','#liveBoard':'live','#standingsTables':'standings','#teamsDirectory':'clubs','#news':'news','#sloom-video-screen':'highlights','#home':'matches'};
  const activate=(key,scroll=true)=>{
   if(!views[key])key='matches';
   document.body.dataset.sloomView=key;
   Object.entries(views).forEach(([name,nodes])=>nodes.filter(Boolean).forEach(node=>node.classList.toggle('sloom-view-hidden',name!==key)));
   if(nav)nav.querySelectorAll('a').forEach(a=>a.classList.toggle('is-active',anchors[a.getAttribute('href')]===key));
   document.querySelectorAll('.sloom-header-nav a').forEach(a=>a.classList.toggle('active',anchors[a.getAttribute('href')]===key));
   if(scroll)window.scrollTo({top:0,behavior:'smooth'});
   history.replaceState(null,'',key==='matches'?'#home':'#'+({live:'liveBoard',standings:'standingsTables',clubs:'teamsDirectory',news:'news',highlights:'sloom-video-screen'}[key]));
  };
  if(nav){
   nav.querySelectorAll('a').forEach(a=>{
    const key=anchors[a.getAttribute('href')];if(!key)return;
    a.addEventListener('click',event=>{event.preventDefault();activate(key);});
   });
  }
  document.querySelectorAll('.sloom-header-nav a').forEach(a=>{
   const key=anchors[a.getAttribute('href')];if(!key)return;
   a.addEventListener('click',event=>{event.preventDefault();document.getElementById('sloomMainMenu')?.classList.remove('is-open');activate(key);});
  });
  document.getElementById('sloomHeroSelectMatch')?.addEventListener('click',()=>activate('matches',false));
  document.addEventListener('click',event=>{
   const openMatch=event.target.closest('.match,.upcoming-board-card');
   if(openMatch&&openMatch.closest('#leagues,#upcomingBoardList'))return;
   const close=event.target.closest('[data-club-close],.club-close');
   if(close)document.body.classList.remove('sloom-match-details-open');
  });
  activate('matches',false);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();