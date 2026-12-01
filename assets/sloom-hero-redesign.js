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
  if(!root||!previewHost||!bar)return;
  const matches=[...root.querySelectorAll('.league .match')];
  if(selectedMatch&&!root.contains(selectedMatch))selectedMatch=null;
  const chosen=selectedMatch||matches.find(node=>node.querySelector('.live'))||matches[0];
  let old=previewHost.querySelector('.sloom-hero-match-preview');
  if(!chosen){
   if(old)old.remove();
   bar.textContent='⚽ لا توجد مباراة مؤكدة في التصنيف الحالي';
   if(hint)hint.textContent='يمكنك استعراض المباريات والنتائج عند توفر بيانات المصدر';
   return;
  }
  if(!old){old=document.createElement('div');old.className='sloom-hero-match-preview';previewHost.insertBefore(old,$('sloomHeroSelectMatch'));}
  const copy=chosen.cloneNode(true);
  copy.removeAttribute('role');copy.removeAttribute('tabindex');
  old.replaceChildren(copy);
  old.setAttribute('aria-label','معاينة أبرز مباراة؛ افتح قائمة المباريات للتفاصيل');
  const leagueTitle=chosen.closest('.league')?.querySelector('.league-title b')?.textContent||'مباراة';
  const teams=chosen.querySelector('.teams')?.textContent?.replace(/\s+/g,' ').trim()||'';
  const status=chosen.querySelector('.live,.match-status')?.textContent?.trim()||'';
  bar.textContent='⭐ '+leagueTitle+' · '+teams+' · '+status;
  if(hint)hint.textContent=chosen.querySelector('.live')?'توجد مباراة مباشرة الآن — افتح تفاصيلها ومصادر المشاهدة الرسمية':'أبرز مباراة ضمن النتائج المعروضة — اخترها من القائمة للتفاصيل';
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
