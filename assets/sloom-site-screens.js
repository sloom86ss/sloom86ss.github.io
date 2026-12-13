/* SLOOM SPORT — Arabic screens, headline ticker only; no news narration or chat. */
(()=>{'use strict';
 const init=()=>{
  const main=document.querySelector('main.wrap');
  if(!main||main.dataset.sloomScreensReady)return;
  main.dataset.sloomScreensReady='1';
  const $=s=>main.querySelector(s);
  const video=$('#sloom-video-screen'),hero=$('.sloom-hero-screen');
  const marquee=$('.sloom-match-marquee'),matchArea=$('.sloom-main-match-area'),ticker=$('#newsTicker');
  const make=(name,nodes,title)=>{
   const list=nodes.filter(Boolean);if(!list.length)return null;
   const screen=document.createElement('section');screen.className='sloom-screen';
   screen.dataset.screen=name;screen.setAttribute('aria-label',title);
   list[0].parentNode.insertBefore(screen,list[0]);list.forEach(node=>screen.appendChild(node));
   return screen;
  };
  const clubHeading=[...main.querySelectorAll('.section-head')].find(el=>el.textContent.includes('دليل الأندية'));
  const screens={
   matches:make('matches',[ticker,$('#sloomFeaturedLeagues'),hero,marquee,matchArea],'الرئيسية والمباريات'),
   standings:make('standings',[$('.sloom-standings-section')],'المسابقات والترتيب'),
   goals:make('goals',[$('#leagueLeaders')],'الهدافون وصناع الأهداف'),
   clubs:make('clubs',[clubHeading,$('#teamSearch'),$('#teamsDirectory')],'الأندية والفرق'),
   news:make('news',[$('#news'),$('.sloom-editorial-layout')],'الأخبار الرياضية'),
   highlights:make('highlights',[video],'الملخصات وتقارير الفيديو')
  };
  const nav=document.querySelector('.sloom-mobile-bottom-nav');
  const map={'#matches':'matches','#home':'matches','#standingsTables':'standings',
   '#leagueLeaders':'goals','#sloom-video-screen':'highlights','#teamsDirectory':'clubs',
   '#news':'news','#liveBoard':'matches'};
  const activate=(key,anchor,scroll=true)=>{
   if(!screens[key])key='matches';
   document.body.dataset.sloomView=key;
   Object.entries(screens).forEach(([name,node])=>node?.classList.toggle('is-active',name===key));
   nav?.querySelectorAll('a').forEach(a=>a.classList.toggle('is-active',map[a.getAttribute('href')]===key));
   document.querySelectorAll('.sloom-header-nav a').forEach(a=>a.classList.toggle('active',map[a.getAttribute('href')]===key));
   if(scroll)window.scrollTo({top:0,behavior:'smooth'});
   history.replaceState(null,'',anchor||({matches:'#home',standings:'#standingsTables',goals:'#leagueLeaders',clubs:'#teamsDirectory',highlights:'#sloom-video-screen'}[key]||'#home'));
  };
  const bind=a=>{
   const href=a.getAttribute('href');
   if(href==='#sloom-header-notify'){
    a.addEventListener('click',event=>{event.preventDefault();document.getElementById('enableNotifications')?.click();});
    return;
   }
   const key=map[href];if(!key)return;
   a.addEventListener('click',event=>{event.preventDefault();document.getElementById('sloomMainMenu')?.classList.remove('is-open');activate(key,href);});
  };
  nav?.querySelectorAll('a').forEach(bind);
  document.querySelectorAll('.sloom-header-nav a').forEach(bind);
  const toolbar=document.createElement('div');toolbar.className='sloom-home-tools';
  const highlights=document.createElement('button');highlights.type='button';highlights.className='sloom-tool-highlights';highlights.textContent='🎬 مشاهدة الملخصات';
  highlights.addEventListener('click',()=>activate('highlights','#sloom-video-screen'));
  toolbar.append(highlights);
  const first=screens.matches;if(first)first.insertBefore(toolbar,first.querySelector('.sloom-main-match-area')||first.firstChild);
  // News remains a compact headline ticker only. No speech synthesis and no news chat.
  document.querySelectorAll('.sloom-chat-nav-button,#sloomSmartChat,#sloomChatLauncher,#sloomChatPanel').forEach(node=>node.hidden=true);
  activate('matches','#home',false);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();