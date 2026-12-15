/* SLOOM 365 SPORT — editorial filters and resilient news cards. */
(()=>{'use strict';
const classify=card=>{
 const title=(card.querySelector('b[dir="auto"]')?.textContent||card.textContent||'').toLowerCase();
 if(/انتقال|صفقة|تعاقد|مفاوضات|transfer|signing|deal|loan|contract/.test(title))return 'transfers';
 if(/مؤتمر|تصريح|مقابلة|لقاء|interview|press conference|speaks|tells/.test(title))return 'interviews';
 if(/نتيجة|فاز|تعادل|خسر|score|result|match report/.test(title))return 'results';
 return 'news';
};
const labels=[['all','الكل'],['news','أخبار'],['transfers','انتقالات'],['interviews','تصريحات ومقابلات'],['results','نتائج وتقارير']];
const init=()=>{
 const host=document.getElementById('sloomNewsFeed');if(!host||host.dataset.sloomEnhanced)return;
 host.dataset.sloomEnhanced='1';
 const bar=document.createElement('nav');bar.className='sloom-news-filters';bar.setAttribute('aria-label','تصنيف الأخبار');
 let active='all';
 const render=()=>{
  const cards=[...host.querySelectorAll('.news-card')];
  cards.forEach(card=>{const category=classify(card);card.dataset.sloomCategory=category;card.hidden=active!=='all'&&active!==category;});
  bar.querySelectorAll('button').forEach(button=>{const selected=button.dataset.filter===active;button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));});
  const visible=cards.filter(card=>!card.hidden);
  let empty=host.querySelector('.sloom-news-filter-empty');
  if(!visible.length&&cards.length){if(!empty){empty=document.createElement('p');empty.className='sloom-news-filter-empty';empty.textContent='لا توجد أخبار ضمن هذا التصنيف حالياً.';host.append(empty);}empty.hidden=false;}else if(empty)empty.hidden=true;
 };
 labels.forEach(([key,label])=>{const button=document.createElement('button');button.type='button';button.dataset.filter=key;button.textContent=label;button.addEventListener('click',()=>{active=key;render();});bar.append(button);});
 host.parentNode.insertBefore(bar,host);
 const observer=new MutationObserver(render);observer.observe(host,{childList:true,subtree:true});
 render();
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();