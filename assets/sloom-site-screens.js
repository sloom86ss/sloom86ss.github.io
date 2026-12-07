/* SLOOM 365 — four real bottom screens; no mixed content */
(()=>{'use strict';
 const init=()=>{
  const main=document.querySelector('main.wrap');if(!main||main.dataset.sloomScreensReady)return;
  main.dataset.sloomScreensReady='1';
  const $=s=>main.querySelector(s);
  const makeScreen=(name,nodes,title)=>{
   const list=nodes.filter(Boolean);if(!list.length)return null;
   const screen=document.createElement('section');screen.className='sloom-screen';screen.dataset.screen=name;screen.setAttribute('aria-label',title);
   list[0].parentNode.insertBefore(screen,list[0]);list.forEach(node=>screen.appendChild(node));return screen;
  };
  const clubHeading=[...main.querySelectorAll('.section-head')].find(el=>el.textContent.includes('دليل الأندية'));
  const screens={
   matches:makeScreen('matches',[$('.sloom-hero-screen'),$('.sloom-mini-ad[data-ad-slot="top-match"]'),$('#sloomFeaturedMatch'),$('.sloom-match-marquee'),$('.sloom-main-match-area')],'المباريات'),
   standings:makeScreen('standings',[$('.sloom-standings-section')],'ترتيب الدوريات'),
   goals:makeScreen('goals',[$('#leagueLeaders')],'الهدافون وصناع الأهداف'),
   highlights:makeScreen('highlights',[$('#sloom-video-screen')],'ملخصات المباريات'),
   clubs:makeScreen('clubs',[clubHeading,$('#teamSearch'),$('#teamsDirectory')],'دليل الأندية'),
   news:makeScreen('news',[main.querySelector('#newsTicker'),$('#news')],'الأخبار')
  };
  const nav=document.querySelector('.sloom-mobile-bottom-nav');
  const map={'#matches':'matches','#home':'matches','#standingsTables':'standings','#leagueLeaders':'goals','#sloom-video-screen':'highlights','#teamsDirectory':'clubs','#news':'news','#liveBoard':'matches'};
  const activate=(key,scroll=true)=>{
   if(!screens[key])key='matches';document.body.dataset.sloomView=key;
   Object.entries(screens).forEach(([id,node])=>{if(node)node.classList.toggle('is-active',id===key)});
   if(nav)nav.querySelectorAll('a').forEach(a=>a.classList.toggle('is-active',map[a.getAttribute('href')]===key));
   document.querySelectorAll('.sloom-header-nav a').forEach(a=>a.classList.toggle('active',map[a.getAttribute('href')]===key));
   if(scroll)window.scrollTo({top:0,behavior:'smooth'});
   history.replaceState(null,'',{matches:'#home',standings:'#standingsTables',goals:'#leagueLeaders',highlights:'#sloom-video-screen',clubs:'#teamsDirectory',news:'#news'}[key]);
  };
  const bind=a=>{const key=map[a.getAttribute('href')];if(key)a.addEventListener('click',e=>{e.preventDefault();document.getElementById('sloomMainMenu')?.classList.remove('is-open');activate(key)})};
  nav?.querySelectorAll('a').forEach(bind);document.querySelectorAll('.sloom-header-nav a').forEach(bind);
  activate('matches',false);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();