/* SLOOM 365 SPORT — independent Arabic screens, highlights and accessible news audio. */
(()=>{'use strict';
 const init=()=>{
  const main=document.querySelector('main.wrap');
  if(!main||main.dataset.sloomScreensReady)return;
  main.dataset.sloomScreensReady='1';
  const $=s=>main.querySelector(s);
  const video=$('#sloom-video-screen'),newsFeed=$('.sloom-editorial-layout');
  const hero=$('.sloom-hero-screen'),marquee=$('.sloom-match-marquee');
  const matchArea=$('.sloom-main-match-area'),ticker=$('#newsTicker');
  const make=(name,nodes,title)=>{
   const list=nodes.filter(Boolean);if(!list.length)return null;
   const screen=document.createElement('section');screen.className='sloom-screen';
   screen.dataset.screen=name;screen.setAttribute('aria-label',title);
   list[0].parentNode.insertBefore(screen,list[0]);list.forEach(node=>screen.appendChild(node));
   return screen;
  };
  const clubHeading=[...main.querySelectorAll('.section-head')].find(el=>el.textContent.includes('دليل الأندية'));
  const newsHeading=$('#news');
  const screens={
   matches:make('matches',[hero,ticker,marquee,matchArea],'الرئيسية والمباريات'),
   standings:make('standings',[$('.sloom-standings-section')],'المسابقات والترتيب'),
   goals:make('goals',[$('#leagueLeaders')],'الهدافون وصناع الأهداف'),
   clubs:make('clubs',[clubHeading,$('#teamSearch'),$('#teamsDirectory')],'الأندية والفرق'),
   news:make('news',[newsHeading,newsFeed],'الأخبار الرياضية'),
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
   const hash=anchor||({matches:'#home',standings:'#standingsTables',goals:'#leagueLeaders',clubs:'#teamsDirectory',news:'#news',highlights:'#sloom-video-screen'}[key]||'#home');
   history.replaceState(null,'',hash);
  };
  const bind=a=>{
   const href=a.getAttribute('href'),key=map[href];if(!key)return;
   a.addEventListener('click',event=>{event.preventDefault();document.getElementById('sloomMainMenu')?.classList.remove('is-open');activate(key,href);});
  };
  nav?.querySelectorAll('a').forEach(bind);
  document.querySelectorAll('.sloom-header-nav a').forEach(bind);

  const toolbar=document.createElement('div');toolbar.className='sloom-home-tools';toolbar.setAttribute('aria-label','اختصارات الأخبار والملخصات');
  const highlights=document.createElement('button');highlights.type='button';highlights.className='sloom-tool-highlights';highlights.textContent='🎬 مشاهدة الملخصات';
  highlights.addEventListener('click',()=>activate('highlights','#sloom-video-screen'));
  const newsAudio=document.createElement('button');newsAudio.type='button';newsAudio.className='sloom-tool-audio';newsAudio.textContent='🔊 تشغيل الأخبار';
  const getHeadlines=()=>[...main.querySelectorAll('#sloomNewsFeed .news-card b,#sloomPressFeed .sloom-press-card strong')].map(n=>n.textContent.trim()).filter(Boolean).slice(0,12);
  let speaking=false;
  const stopSpeech=()=>{if('speechSynthesis'in window)window.speechSynthesis.cancel();speaking=false;newsAudio.textContent='🔊 تشغيل الأخبار';};
  newsAudio.addEventListener('click',()=>{
   if(!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window)){newsAudio.textContent='الصوت غير مدعوم';return;}
   if(speaking){stopSpeech();return;}
   const headlines=getHeadlines();
   if(!headlines.length){newsAudio.textContent='لا توجد أخبار جاهزة';return;}
   const utterance=new SpeechSynthesisUtterance('أخبار سلوم سبورت. '+headlines.join('. '));
   utterance.lang='ar';utterance.rate=0.92;utterance.pitch=1;
   utterance.onend=()=>{speaking=false;newsAudio.textContent='🔊 تشغيل الأخبار';};
   utterance.onerror=()=>{speaking=false;newsAudio.textContent='🔊 إعادة تشغيل الأخبار';};
   speaking=true;newsAudio.textContent='⏹ إيقاف الأخبار';window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);
  });
  toolbar.append(highlights,newsAudio);
  const first=screens.matches;
  if(first)first.insertBefore(toolbar,first.firstChild);
  const heading=newsHeading?.querySelector('h3');
  if(heading&&!newsHeading.querySelector('.sloom-news-audio')){const copy=newsAudio.cloneNode(true);copy.className='sloom-news-audio';copy.addEventListener('click',()=>newsAudio.click());newsHeading.appendChild(copy);}
  const chatButton=document.querySelector('.sloom-chat-nav-button');
  const navChat=chatButton;
  activate('matches','#home',false);
  window.addEventListener('pagehide',stopSpeech);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();