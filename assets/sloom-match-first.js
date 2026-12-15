/* SLOOM 365 SPORT — match-first experience, derby identity and ScoreBat slot. */
(()=>{'use strict';
const $=s=>document.querySelector(s);
const safeUrl=v=>{try{const u=new URL(v,location.href);return u.protocol==='https:'&&/(^|\\.)scorebat\\.com$/i.test(u.hostname)?u.href:''}catch(_){return ''}};
const pairs=[
 ['ريال مدريد','برشلونة'],['برشلونة','ريال مدريد'],
 ['مانشستر سيتي','مانشستر يونايتد'],['مانشستر يونايتد','مانشستر سيتي'],
 ['ليفربول','إيفرتون'],['أرسنال','توتنهام'],['ميلان','إنتر ميلان'],
 ['يوفنتوس','إنتر ميلان'],['بايرن ميونخ','بوروسيا دورتموند'],
 ['باريس سان جيرمان','مارسيليا'],['الهلال','النصر'],['الأهلي','الاتحاد'],
 ['الزمالك','الأهلي'],['بوكا جونيورز','ريفر بليت']
];
function isDerby(card){
 const t=(card.textContent||'').replace(/\s+/g,' ');
 const pair=pairs.some(([a,b])=>t.includes(a)&&t.includes(b));
 const named=/ديربي|كلاسيكو|كلاسيك|كلاسيكو/i.test(t);
 return pair||named;
}
function derbyDecorate(){
 document.querySelectorAll('#leagues .match,.live-board-card,.upcoming-board-card').forEach(card=>{
  if(isDerby(card)){card.classList.add('sloom-derby-card');if(!card.querySelector('.sloom-derby-label')){
   const tag=document.createElement('span');tag.className='sloom-derby-label';tag.textContent='ديربي';card.prepend(tag);
  }}
 });
}
function orderHome(){
 const header=$('.sloom-header-top'),hero=$('.sloom-hero-screen'),ticker=$('#newsTicker'),marquee=$('.sloom-match-marquee');
 const main=$('.sloom-main-match-area'),live=$('#liveBoard'),upcoming=$('.upcoming-board');
 if(!header||!main)return;
 const home=header.parentElement;
 if(hero)home.insertBefore(hero,marquee||ticker||main);
 if(marquee)home.insertBefore(marquee,main);
 const bottom=upcoming||live||main;
 if(ticker&&bottom&&ticker.parentElement===home)bottom.insertAdjacentElement('afterend',ticker);\n const matchScreen=document.querySelector('.sloom-screen[data-screen="matches"]');\n if(matchScreen){if(upcoming)matchScreen.append(upcoming);if(ticker)matchScreen.append(ticker);}
}
function makeNav(){
 let nav=$('.sloom-mobile-bottom-nav');
 if(!nav){nav=document.createElement('nav');nav.className='sloom-mobile-bottom-nav';document.body.append(nav)}
 nav.setAttribute('aria-label','اختصارات أقسام سلوم');
 const items=[
  ['الرئيسية','⌂','matches'],['الأخبار','▤','news'],['البطولات','🏆','competitions'],['الترتيب','▤','standings'],['المفضلة','♥','favorites']
 ];
 nav.replaceChildren(...items.map(([label,icon,key])=>{
  const b=document.createElement('button');b.type='button';b.dataset.sloomScreen=key;b.className=key==='matches'?'is-active':'';
  const i=document.createElement('span');i.className='nav-icon';i.textContent=icon;
  const t=document.createElement('span');t.textContent=label;b.append(i,t);
  b.addEventListener('click',()=>activate(key));return b;
 }));
}
const screenMap={matches:[],news:[],competitions:[],standings:[],favorites:['#sloomFavoritesScreen']};
function activate(key){
 Object.entries(screenMap).forEach(([name,selectors])=>selectors.forEach(sel=>document.querySelectorAll(sel).forEach(el=>el.classList.toggle('sloom-section-hidden',name!==key))));
 document.querySelectorAll('[data-sloom-screen]').forEach(b=>b.classList.toggle('is-active',b.dataset.sloomScreen===key));
 document.body.dataset.sloomView=key;
 window.scrollTo({top:0,behavior:'smooth'});
}
function favoritesScreen(){
 if($('#sloomFavoritesScreen'))return;
 const s=document.createElement('section');s.id='sloomFavoritesScreen';s.className='sloom-favorites-screen sloom-section-hidden';s.dir='rtl';
 let saved=[];try{saved=JSON.parse(localStorage.getItem('sloom365-favorites')||'[]')}catch(_){};\n s.innerHTML='<h2>♥ الفرق المفضلة</h2><p>اختر فريقك من تفاصيل النادي لإضافته هنا.</p><div id="sloomFavoriteTeams">'+(saved.length?saved.join(' · '):'لم تتم إضافة فرق مفضلة بعد.')+'</div>';
 $('.wrap')?.append(s);
}
function scorebatScreen(){
 const hero=$('.sloom-hero-screen');if(!hero||$('#sloomScoreBatPlayer'))return;
 const player=document.createElement('div');player.id='sloomScoreBatPlayer';player.className='sloom-scorebat-player';
 player.innerHTML='<div class="sloom-scorebat-heading"><b>🎬 شاشة الملخصات من ScoreBat</b><span>16:9</span></div><div class="sloom-scorebat-frame" id="sloomScoreBatFrame"><div class="sloom-scorebat-empty">سيظهر فيديو ScoreBat الرسمي تلقائياً عند توفر رابط تشغيل صالح من مصدر الفيديو. لا نعرض فيديو يوتيوب أو رابطاً غير موثوق.</div></div>';
 hero.append(player);
 // A server-side feed can publish the current authorized ScoreBat player URL here.
 fetch('./data/scorebat-current.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
  const url=safeUrl(data?.video?.url||data?.url);if(!url)return;
  const frame=$('#sloomScoreBatFrame');if(!frame)return;
  const u=new URL(url);u.searchParams.set('autoplay','1');
  const iframe=document.createElement('iframe');iframe.src=u.href;iframe.title=data.video?.title||'ScoreBat football highlights';
  iframe.allow='autoplay; fullscreen';iframe.allowFullscreen=true;iframe.loading='eager';frame.replaceChildren(iframe);
 }).catch(()=>{});
}
function favoriteButton(){
 const modal=$('#clubModalBody');if(!modal||modal.dataset.favoriteBound)return;
 const mo=new MutationObserver(()=>{
  const title=modal.querySelector('.club-modal-head h3');if(!title||modal.querySelector('.sloom-favorite-toggle'))return;
  const b=document.createElement('button');b.type='button';b.className='sloom-favorite-toggle';
  const name=title.textContent.trim(),get=()=>{try{return JSON.parse(localStorage.getItem('sloom365-favorites')||'[]')}catch(_){return []}};
  const render=()=>{const on=get().includes(name);b.textContent=on?'♥ تمت إضافة الفريق للمفضلة':'♡ أضف الفريق للمفضلة';b.setAttribute('aria-pressed',String(on))};
  b.addEventListener('click',()=>{let a=get();a=a.includes(name)?a.filter(x=>x!==name):[...a,name];localStorage.setItem('sloom365-favorites',JSON.stringify(a));render();const list=$('#sloomFavoriteTeams');if(list)list.textContent=a.length?a.join(' · '):'لم تتم إضافة فرق مفضلة بعد.'});
  modal.querySelector('.club-modal-head')?.append(b);render();
 });
 mo.observe(modal,{childList:true,subtree:true});modal.dataset.favoriteBound='1';
}
function init(){
 orderHome();favoritesScreen();makeNav();scorebatScreen();favoriteButton();derbyDecorate();activate('matches');
 const obs=new MutationObserver(()=>{derbyDecorate();favoriteButton()});
 const root=$('#leagues');if(root)obs.observe(root,{childList:true,subtree:true});
 window.addEventListener('sloom:screen',e=>activate(e.detail));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
