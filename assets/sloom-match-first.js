/* SLOOM 365 SPORT — match-first experience, derby identity and ScoreBat slot. */
(()=>{'use strict';
const $=s=>document.querySelector(s);
const safeUrl=v=>{try{const u=new URL(v,location.href);const host=u.hostname.toLowerCase();return u.protocol==='https:'&&(host==='scorebat.com'||host.endsWith('.scorebat.com'))?u.href:''}catch(_){return ''}};
const pairs=[
 ['ريال مدريد','برشلونة'],['برشلونة','ريال مدريد'],
 ['مانشستر سيتي','مانشستر يونايتد'],['مانشستر يونايتد','مانشستر سيتي'],
 ['ليفربول','إيفرتون'],['أرسنال','توتنهام'],['ميلان','إنتر ميلان'],
 ['يوفنتوس','إنتر ميلان'],['بايرن ميونخ','بوروسيا دورتموند'],
 ['باريس سان جيرمان','مارسيليا'],['الهلال','النصر'],['الأهلي','الاتحاد'],
 ['الزمالك','الأهلي'],['بوكا جونيورز','ريفر بليت']
];
function isDerby(card){
 const t=card.textContent||'';
 return pairs.some(([a,b])=>t.includes(a)&&t.includes(b))||/ديربي|كلاسيكو|كلاسيك/i.test(t);
}
function derbyDecorate(){
 document.querySelectorAll('#leagues .match,.live-board-card,.upcoming-board-card').forEach(card=>{
  if(!isDerby(card))return;
  card.classList.add('sloom-derby-card');
  if(!card.querySelector('.sloom-derby-label')){
   const tag=document.createElement('span');tag.className='sloom-derby-label';tag.textContent='مباراة ديربي';card.prepend(tag);
  }
 });
}
function orderHome(){
 const hero=$('.sloom-hero-screen'),ticker=$('#newsTicker'),marquee=$('.sloom-match-marquee');
 const upcoming=$('.upcoming-board'),matchScreen=$('.sloom-screen[data-screen="matches"]'),leagueRail=$('#sloomFootbleuLeagues');
 if(!matchScreen)return;
 if(hero)matchScreen.insertBefore(hero,matchScreen.firstChild);
 if(marquee&&hero)hero.insertAdjacentElement('afterend',marquee);
 if(upcoming)matchScreen.append(upcoming);
 if(ticker)matchScreen.append(ticker);
 if(ticker&&leagueRail)ticker.insertAdjacentElement('afterend',leagueRail);
}
function activate(key){
 const screenKey=key;
 document.querySelectorAll('.sloom-screen').forEach(el=>el.classList.toggle('is-active',el.dataset.screen===screenKey));
 const fav=$('#sloomFavoritesScreen');if(fav)fav.classList.toggle('sloom-section-hidden',key!=='favorites');
 const comps=$('#sloomCompetitionsScreen');if(comps)comps.classList.toggle('sloom-section-hidden',key!=='competitions');
 const clubs=$('.sloom-screen[data-screen="clubs"]');if(clubs)clubs.classList.toggle('is-active',key==='clubs');
 document.querySelectorAll('[data-sloom-screen]').forEach(b=>b.classList.toggle('is-active',b.dataset.sloomScreen===key));
 document.body.dataset.sloomView=key;
 window.scrollTo({top:0,behavior:'smooth'});
}
function makeNav(){
 let nav=$('.sloom-mobile-bottom-nav');
 if(!nav){nav=document.createElement('nav');nav.className='sloom-mobile-bottom-nav';document.body.append(nav)}
 nav.setAttribute('aria-label','اختصارات أقسام سلوم');
 const items=[['الرئيسية','⌂','matches'],['الأخبار','▤','news'],['الفرق','🛡','clubs'],['البطولات','🏆','competitions'],['الترتيب','▤','standings']];
 nav.replaceChildren(...items.map(([label,icon,key])=>{
  const b=document.createElement('button');b.type='button';b.dataset.sloomScreen=key;
  const i=document.createElement('span');i.className='nav-icon';i.textContent=icon;
  const t=document.createElement('span');t.textContent=label;b.append(i,t);
  b.addEventListener('click',()=>activate(key));return b;
 }));
}
function favoritesScreen(){
 if($('#sloomFavoritesScreen'))return;
 let saved=[];try{saved=JSON.parse(localStorage.getItem('sloom365-favorites')||'[]')}catch(_){}
 const s=document.createElement('section');s.id='sloomFavoritesScreen';s.className='sloom-favorites-screen sloom-section-hidden';s.dir='rtl';
 s.innerHTML='<h2>♥ الفرق المفضلة</h2><p>أضف فريقك المفضل من صفحة النادي.</p><div id="sloomFavoriteTeams">'+(saved.length?saved.join(' · '):'لم تتم إضافة فرق مفضلة بعد.')+'</div>';
 $('.wrap')?.append(s);
}

function competitionsScreen(){
 if($('#sloomCompetitionsScreen'))return;
 const s=document.createElement('section');s.id='sloomCompetitionsScreen';s.className='sloom-favorites-screen sloom-section-hidden';s.dir='rtl';
 s.innerHTML='<h2>🏆 البطولات</h2><p>اختر بطولة للانتقال إلى مبارياتِها.</p><div id="sloomCompetitionChoices">جارٍ تحميل البطولات المعتمدة…</div>';
 $('.wrap')?.append(s);
 const render=()=>{
  const source=$('#sloomFootbleuLeagues'),host=$('#sloomCompetitionChoices');if(!source||!host||!source.children.length)return;
  host.replaceChildren(...[...source.children].map(item=>{
   const b=document.createElement('button');b.type='button';b.className='sloom-favorite-toggle';b.textContent=item.textContent.trim()||item.getAttribute('aria-label')||'بطولة';
   b.addEventListener('click',()=>{activate('matches');const label=item.getAttribute('aria-label')||item.title;const target=[...document.querySelectorAll('#leagues .league')].find(x=>x.textContent.includes(label));target?.scrollIntoView({behavior:'smooth',block:'start'});});
   return b;
  }));
 };
 render();
 const source=$('#sloomFootbleuLeagues');if(source)new MutationObserver(render).observe(source,{childList:true,subtree:true});
}
function scorebatScreen(){
 const hero=$('.sloom-hero-screen');if(!hero||$('#sloomScoreBatPlayer'))return;
 const player=document.createElement('div');player.id='sloomScoreBatPlayer';player.className='sloom-scorebat-player';
 player.innerHTML='<div class="sloom-scorebat-heading"><b>🎬 شاشة الفيديو من ScoreBat</b><span>16:9</span></div><div class="sloom-scorebat-frame" id="sloomScoreBatFrame"><div class="sloom-scorebat-empty">بانتظار رابط فيديو رسمي من ScoreBat. لا يتم تشغيل YouTube أو أي مصدر غير موثّق.</div></div>';
 hero.append(player);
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
 makeNav();favoritesScreen();competitionsScreen();scorebatScreen();favoriteButton();derbyDecorate();orderHome();activate('matches');
 const root=$('#leagues');if(root)new MutationObserver(derbyDecorate).observe(root,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.addEventListener('load',()=>{orderHome();activate(document.body.dataset.sloomView||'matches')},{once:true});
})();