/* SLOOM 365 SPORT — clean screen architecture; highlights lead the home screen. */
(()=>{'use strict';
 const init=()=>{
  const main=document.querySelector('main.wrap');
  if(!main||main.dataset.sloomScreensReady)return;
  main.dataset.sloomScreensReady='1';
  const $=s=>main.querySelector(s);
  const video=$('#sloom-video-screen');
  const highlights=$('#sloom-highlights-screen');
  const newsFeed=$('.sloom-editorial-layout');
  const hero=$('.sloom-hero-screen');
  const marquee=$('.sloom-match-marquee');
  const matchArea=$('.sloom-main-match-area');
  const ticker=main.querySelector('#newsTicker');
  const make=(name,nodes,title)=>{
   const list=nodes.filter(Boolean);
   if(!list.length)return null;
   const screen=document.createElement('section');
   screen.className='sloom-screen';
   screen.dataset.screen=name;
   screen.setAttribute('aria-label',title);
   list[0].parentNode.insertBefore(screen,list[0]);
   list.forEach(node=>screen.appendChild(node));
   return screen;
  };
  const clubHeading=[...main.querySelectorAll('.section-head')].find(el=>el.textContent.includes('دليل الأندية'));
  const newsHeading=$('#news');
  const screens={
   matches:make('matches',[ticker,marquee,hero,matchArea],'شاشة المباريات والنتائج'),
   standings:make('standings',[$('.sloom-standings-section')],'ترتيب الدوريات'),
   goals:make('goals',[$('#leagueLeaders')],'الهدافون وصناع الأهداف'),
   clubs:make('clubs',[clubHeading,$('#teamSearch'),$('#teamsDirectory')],'الأندية'),
   news:make('news',[newsHeading,newsFeed,video],'الأخبار والمقالات والتقارير المصورة'),
   highlights:make('highlights',[highlights],'أرشيف ملخصات المباريات')
  };
  const nav=document.querySelector('.sloom-mobile-bottom-nav');
  const map={
   '#matches':'matches','#home':'matches','#standingsTables':'standings',
   '#leagueLeaders':'goals','#sloom-video-screen':'news','#sloom-highlights-screen':'highlights',
   '#teamsDirectory':'clubs','#news':'news','#liveBoard':'matches'
  };
  const activate=(key,anchor,scroll=true)=>{
   if(!screens[key])key='matches';
   document.body.dataset.sloomView=key;
   Object.entries(screens).forEach(([name,node])=>node?.classList.toggle('is-active',name===key));
   nav?.querySelectorAll('a').forEach(a=>a.classList.toggle('is-active',a.getAttribute('href')===(anchor||({matches:'#matches',standings:'#standingsTables',goals:'#leagueLeaders'}[key]||''))));
   document.querySelectorAll('.sloom-header-nav a').forEach(a=>a.classList.toggle('active',map[a.getAttribute('href')]===key));
   if(scroll){
    if(anchor==='#sloom-video-screen')video?.scrollIntoView({behavior:'smooth',block:'start'});
    else if(anchor==='#sloom-highlights-screen')highlights?.scrollIntoView({behavior:'smooth',block:'start'});
    else window.scrollTo({top:0,behavior:'smooth'});
   }
   const hash=anchor||({matches:'#home',standings:'#standingsTables',goals:'#leagueLeaders',clubs:'#teamsDirectory',news:'#news'}[key]||'#home');
   history.replaceState(null,'',hash);
  };
  const bind=a=>{
   const href=a.getAttribute('href'),key=map[href];
   if(!key)return;
   a.addEventListener('click',event=>{
    event.preventDefault();
    document.getElementById('sloomMainMenu')?.classList.remove('is-open');
    activate(key,href);
   });
  };
  nav?.querySelectorAll('a').forEach(bind);
  document.querySelectorAll('.sloom-header-nav a').forEach(bind);
  const menu=document.getElementById('sloomMenuToggle'),menuPanel=document.getElementById('sloomMainMenu');
  menu?.addEventListener('click',()=>{
   const open=menuPanel?.classList.toggle('is-open')||false;
   menu.setAttribute('aria-expanded',String(open));
  });
  activate('matches','#matches',false);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
 else init();
})();