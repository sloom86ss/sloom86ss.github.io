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
 const t=(card.textContent||'').replace(/\\s+/g,' ');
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
 const upcoming=$('.upcoming-board'),matchScreen=$('.sloom-screen[data-screen="matches"]');
 if(!matchScreen)return;
 if(hero)matchScreen.insertBefore(hero,matchScreen.firstChild);
 if(marquee&&hero)hero.insertAdjacentElement('afterend',marquee);
 if(upcoming)matchScreen.append(upcoming);
 if(ticker)matchScreen.append(ticker);
};