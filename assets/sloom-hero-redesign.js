/* SLOOM KORA 365 — safe interactions for the approved hero layout */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 let selectedMatch=null;
 const syncWeather=()=>{
  const icon=$('sloomWeatherIcon'),temp=$('sloomWeatherTemp');
  if(icon&&$('sloomHeaderWeatherIcon'))$('sloomHeaderWeatherIcon').textContent=icon.textContent||'🌤️';
  if(temp&&$('sloomHeaderWeatherTemp'))$('sloomHeaderWeatherTemp').textContent=temp.textContent||'--°';
 };
 const watchWeather=()=>{
  syncWeather();
  const icon=$('sloomWeatherIcon'),temp=$('sloomWeatherTemp');
  if(!('MutationObserver'in window))return;
  [icon,temp].filter(Boolean).forEach(node=>new MutationObserver(syncWeather).observe(node,{childList:true,characterData:true,subtree:true}));
 };
 const updateHero=()=>{
  const root=$('leagues'),previewHost=document.querySelector('.sloom-hero-content'),bar=$('sloomFeaturedMatch'),hint=$('sloomHeroHint');
  const liveBadge=document.querySelector('.sloom-hero-live');
  if(!root||!previewHost||!bar)return;
  const matches=[...root.querySelectorAll('.league .match')];
  if(selectedMatch&&!root.contains(selectedMatch))selectedMatch=null;
  const chosen=selectedMatch||matches.find(node=>node.querySelector('.live'))||matches[0];
  let old=previewHost.querySelector('.sloom-hero-match-preview');
  const emblem=previewHost.querySelector('.sloom-hero-emblem');
  const heading=previewHost.querySelector('strong');
  const action=$('sloomHeroSelectMatch');
  if(!chosen){
   if(old)old.remove();
   if(emblem)emblem.hidden=false;
   if(heading)heading.hidden=false;
   if(action)action.hidden=false;
   if(liveBadge)liveBadge.lastChild.textContent=' مركز المباريات';
   bar.textContent='⚽ لا توجد مباراة مؤكدة في التصنيف الحالي';
   if(hint)hint.textContent='يمكنك استعراض المباريات والنتائج عند توفر بيانات المصدر';
   return;
  }
  if(!old){old=document.createElement('div');old.className='sloom-hero-match-preview';previewHost.insertBefore(old,action);}
  const copy=chosen.cloneNode(true);
  copy.removeAttribute('role');copy.removeAttribute('tabindex');
  copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
  old.replaceChildren(copy);
  old.setAttribute('role','button');
  old.setAttribute('tabindex','0');
  old.setAttribute('aria-label','افتح تفاصيل المباراة المختارة');
  if(!old.dataset.sloomOpenBound){
   const openSelected=()=>{
    if(!selectedMatch||!selectedMatch.isConnected)return;
    selectedMatch.click();
   };
   old.addEventListener('click',event=>{
    if(event.target.closest('a,button'))return;
    openSelected();
   });
   old.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();openSelected();}
   });
   old.dataset.sloomOpenBound='1';
  }
  if(emblem)emblem.hidden=true;
  if(heading)heading.hidden=true;
  if(action){action.hidden=false;action.textContent='عرض كل المباريات';}
  const leagueTitle=chosen.closest('.league')?.querySelector('.league-title b')?.textContent||'مباراة';
  const teams=chosen.querySelector('.teams')?.textContent?.replace(/\\s+/g,' ').trim()||'';
  const status=chosen.querySelector('.live,.match-status')?.textContent?.trim()||'';
  const isLive=!!chosen.querySelector('.live');
  if(liveBadge)liveBadge.lastChild.textContent=isLive?' مباشر الآن':' المباراة المختارة';
  bar.textContent=(isLive?'🔴 مباشر':'⭐ أبرز مباراة')+' · '+leagueTitle+' · '+teams+' · '+status;
  if(hint)hint.textContent=isLive?'النتيجة المباشرة حسب آخر تحديث متاح — افتح المباراة للتفاصيل':'لوحة المباراة المختارة — اضغط لعرض التفاصيل والإحصائيات';
 };
 const init=()=>{
  watchWeather();
  const heroButton=$('sloomHeroSelectMatch');
  heroButton?.addEventListener('click',()=> $('matches')?.scrollIntoView({behavior:'smooth',block:'start'}));
  const aiButton=$('sloomAIButton'),aiModal=$('sloomAIModal'),aiClose=$('sloomAIClose');
  aiButton?.addEventListener('click',()=>{if(aiModal){aiModal.hidden=!aiModal.hidden;aiModal.setAttribute('aria-modal',String(!aiModal.hidden));}});
  aiClose?.addEventListener('click',()=>{if(aiModal)aiModal.hidden=true;});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&aiModal)aiModal.hidden=true;});
  const leagues=$('leagues');
  if(leagues){
   leagues.addEventListener('click',event=>{
    const match=event.target.closest('.match');
    if(!match||!leagues.contains(match))return;
    selectedMatch=match;
    updateHero();
    const hint=$('sloomHeroHint');
    if(hint)hint.textContent='تم اختيار هذه المباراة — تفاصيلها معروضة هنا، ويمكنك فتح البطاقة للمزيد';
   });
  }
  if(leagues&&'MutationObserver'in window){
   const observer=new MutationObserver(updateHero);
   observer.observe(leagues,{childList:true,subtree:true,characterData:true});
  }
  updateHero();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
