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
function ensureLiveBoard(matchScreen){
 let board=$('#sloomLiveBoard');
 if(board)return board;
 board=document.createElement('section');
 board.id='sloomLiveBoard';
 board.className='live-board sloom-live-board';
 board.setAttribute('aria-live','polite');
 board.setAttribute('aria-label','المباريات المباشرة');
 board.innerHTML='<div class="live-board-head"><h2>🔴 المباريات المباشرة الآن</h2><span id="liveBoardCount">جارٍ التحقق من المباريات…</span></div><div class="live-board-list" id="liveBoardList"><div class="live-board-empty">جارٍ تحميل المباريات المباشرة…</div></div>';
 return board;
}
function orderHome(){
 const hero=$('.sloom-hero-screen'),ticker=$('#newsTicker'),marquee=$('.sloom-match-marquee');
 const upcoming=$('.upcoming-board'),matchScreen=$('.sloom-screen[data-screen="matches"]'),leagueRail=$('#sloomFootbleuLeagues'),area=$('.sloom-main-match-area');
 if(!matchScreen)return;
 if(ticker)matchScreen.insertBefore(ticker,matchScreen.firstChild);
 if(marquee&&ticker)ticker.insertAdjacentElement('afterend',marquee);
 else if(marquee)matchScreen.insertBefore(marquee,matchScreen.firstChild);
 const liveBoard=ensureLiveBoard(matchScreen);
 if(liveBoard.parentNode!==matchScreen)matchScreen.insertBefore(liveBoard,area||null);
 if(upcoming&&upcoming!==liveBoard)liveBoard.insertAdjacentElement('afterend',upcoming);
 if(leagueRail&&marquee)marquee.insertAdjacentElement('afterend',leagueRail);
 else if(leagueRail&&ticker)ticker.insertAdjacentElement('afterend',leagueRail);
 if(hero)hero.setAttribute('aria-hidden','true');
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
 const items=[['الرئيسية','⌂','matches'],['الملخصات','▶','highlights'],['الأخبار','▤','news'],['الفرق','🛡','clubs'],['البطولات','🏆','competitions'],['الترتيب','▤','standings']];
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
 s.innerHTML='<header class="sloom-directory-head"><h2>🏆 دليل البطولات</h2><p>اختر بطولة لعرض مبارياتها ونتائجها وترتيبها.</p></header><label class="sloom-directory-search"><span>ابحث عن بطولة</span><input id="sloomCompetitionSearch" type="search" placeholder="اسم الدوري أو الدولة…" autocomplete="off"></label><div class="sloom-competition-summary" id="sloomCompetitionSummary">جارٍ تحميل البطولات…</div><div class="sloom-competition-grid" id="sloomCompetitionChoices"></div>';
 $('.wrap')?.append(s);
 const host=$('#sloomCompetitionChoices'),search=$('#sloomCompetitionSearch'),summary=$('#sloomCompetitionSummary');
 let registry=[];
 const safeImage=value=>{try{const u=new URL(value,location.href);return u.protocol==='https:'?u.href:''}catch(_){return ''}};
 const draw=()=>{
  const q=(search?.value||'').trim().toLocaleLowerCase();
  const items=registry.filter(x=>(x.name+' '+x.id+' '+x.category).toLocaleLowerCase().includes(q));
  summary.textContent=items.length+' بطولة متاحة';
  host.replaceChildren(...items.map(item=>{
   const b=document.createElement('button');b.type='button';b.className='sloom-competition-card';b.title='عرض '+item.name;
   const image=safeImage(item.logo);
   if(image){const img=document.createElement('img');img.src=image;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{img.hidden=true};b.append(img)}
   else{const fallback=document.createElement('span');fallback.className='sloom-competition-fallback';fallback.textContent='🏆';b.append(fallback)}
   const details=document.createElement('span');details.className='sloom-competition-card-copy';
   const name=document.createElement('b');name.textContent=item.name;
   const meta=document.createElement('small');meta.textContent=(item.category||'كرة القدم')+' · '+item.matchCount+' مباراة · '+item.teamCount+' فريق';
   details.append(name,meta);b.append(details);
   const arrow=document.createElement('span');arrow.className='sloom-competition-card-arrow';arrow.textContent='←';b.append(arrow);
   b.addEventListener('click',()=>{
    activate('matches');
    const rail=$('#sloomFootbleuLeagues');
    const button=rail&&[...rail.querySelectorAll('button')].find(x=>x.dataset.leagueKey===item.id)||(rail&&[...rail.querySelectorAll('button')].find(x=>(x.title||x.getAttribute('aria-label')||'').trim()===item.name));
    if(button)button.click();
    else{
     const leagues=[...document.querySelectorAll('#leagues .league')];
     const target=leagues.find(el=>el.textContent.includes(item.name));
     if(target){leagues.forEach(el=>el.hidden=el!==target);target.scrollIntoView({behavior:'smooth',block:'start'})}
    }
   });
   return b;
  }));
  if(!items.length)host.append(textNode('لا توجد بطولة بهذا الاسم.'));
 };
 function textNode(value){const p=document.createElement('p');p.className='sloom-directory-empty';p.textContent=value;return p}
 search?.addEventListener('input',draw);
 fetch('./data.json?competitions='+Date.now(),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('data');return r.json()}).then(data=>{
  registry=Object.entries(data.leagues||{}).map(([id,l])=>({id,name:l.name||id,logo:l.logo||l.league_logo,category:l.category||'كرة القدم',matchCount:(l.matches||[]).length,teamCount:(l.teams||[]).length})).sort((a,b)=>a.name.localeCompare(b.name));
  draw();
 }).catch(()=>{summary.textContent='تعذر تحميل قائمة البطولات حالياً.';host.replaceChildren(textNode('تحقق من اتصال البيانات ثم أعد المحاولة.'))});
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
 makeNav();favoritesScreen();competitionsScreen();favoriteButton();derbyDecorate();orderHome();activate('matches');
 const root=$('#leagues');if(root)new MutationObserver(derbyDecorate).observe(root,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.addEventListener('load',()=>{orderHome();activate(document.body.dataset.sloomView||'matches')},{once:true});
})();