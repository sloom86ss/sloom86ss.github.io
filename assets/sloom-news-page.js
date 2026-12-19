(()=>{'use strict';
const host=document.getElementById('sloomNewsFeed');if(!host)return;
const safeUrl=value=>{try{const u=new URL(value,location.href);return u.protocol==='https:'?u.href:''}catch(_){return''}};
let all=[],filter='all';
function ageLabel(date){const mins=Math.max(0,Math.floor((Date.now()-Date.parse(date))/60000));return mins<60?'قبل '+mins+' دقيقة':'قبل '+Math.floor(mins/60)+' ساعة'}
function render(){
 const items=all.filter(item=>filter==='all'||(filter==='transfers'?item.category==='transfers':filter==='arabic'?/[\u0600-\u06FF]/.test(item.headline||''):true));
 host.replaceChildren();
 if(!items.length){const empty=document.createElement('div');empty.className='sloom-news-empty';empty.textContent='لا توجد أخبار منشورة خلال آخر 12 ساعة حالياً. سنعرض الأخبار الجديدة عند وصولها من المصادر.';host.appendChild(empty);return}
 const grid=document.createElement('div');grid.className='sloom-news-grid';
 items.forEach(item=>{
  const link=safeUrl(item.link);if(!link)return;
  const card=document.createElement('article');card.className='sloom-news-card';
  const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener noreferrer';
  const image=safeUrl(item.image||item.thumbnail||item.image_url);
  if(image){const img=document.createElement('img');img.src=image;img.alt=item.headline||'صورة الخبر';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{const p=document.createElement('div');p.className='sloom-news-placeholder';p.textContent='⚽';img.replaceWith(p)};a.appendChild(img)}
  else{const p=document.createElement('div');p.className='sloom-news-placeholder';p.textContent='⚽';a.appendChild(p)}
  const body=document.createElement('div');body.className='sloom-news-card-body';
  const meta=document.createElement('div');meta.className='sloom-news-meta';const source=document.createElement('span');source.textContent=item.source||'مصدر رياضي';const time=document.createElement('time');time.dateTime=item.published;time.textContent=ageLabel(item.published);meta.append(source,time);
  const h=document.createElement('h2');h.textContent=item.headline;
  const p=document.createElement('p');p.textContent=(item.description||'').slice(0,240);
  const read=document.createElement('span');read.className='sloom-news-read';read.textContent='اقرأ الخبر من المصدر ↗';
  body.append(meta,h,p,read);a.appendChild(body);card.appendChild(a);grid.appendChild(card);
 });
 host.appendChild(grid);
}
async function load(){
 try{const response=await fetch('./data.json?sloom-news-page='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error('news');const data=await response.json();const now=Date.now(),unique=new Map();
 (Array.isArray(data.news_sources)?data.news_sources:[]).forEach(item=>{const url=safeUrl(item.link),published=Date.parse(item.published||'');if(!url||!item.headline||!Number.isFinite(published)||now-published<0||now-published>12*60*60*1000)return;if(!unique.has(url))unique.set(url,item)});
 all=[...unique.values()].sort((a,b)=>Date.parse(b.published)-Date.parse(a.published));render();
 }catch(_){host.innerHTML='<div class="sloom-news-empty">تعذر تحميل الأخبار الآن. حاول التحديث بعد قليل.</div>'}
}
document.querySelectorAll('[data-news-filter]').forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.newsFilter;document.querySelectorAll('[data-news-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));render()}));
load();setInterval(load,5*60*1000);
})();