/* SLOOM SPORT — visible Arabic sports headline ticker only. */
(()=>{'use strict';
const hasArabic=s=>/[\u0600-\u06FF]/.test(String(s||''));
const safeUrl=value=>{try{const u=new URL(value,location.href);return u.protocol==='https:'?u.href:''}catch(_){return ''}};
const classify=item=>{
 const t=String(item.headline||'').trim();
 const explicitUrgent=item.urgent===true||item.priority==='urgent'||item.category==='urgent'||item.category==='breaking'||/^عاجل(?:اً)?(?:\\s|[:：!؟-])/.test(t);
 if(explicitUrgent)return 'عاجل';
 if(/انتقال|ضم|صفقة|يرتبط|يرحل|تعاقد/.test(t))return 'انتقالات';
 return 'أخبار رياضية';
};
async function refresh(){
 const section=document.getElementById('newsTicker'),track=document.getElementById('tickerTrack'),label=section?.querySelector('.ticker-label');
 if(!section||!track||!label)return;
 section.hidden=false;section.style.display='flex';section.setAttribute('aria-label','شريط الأخبار الرياضية العاجلة');
 label.textContent='📰 أخبار رياضية';
 label.setAttribute('aria-label','آخر الأخبار الرياضية');
 try{
  const response=await fetch('./data.json?newsTicker='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw Error('news unavailable');
  const data=await response.json();
  const items=(data.news_sources||[]).filter(x=>x&&hasArabic(x.headline)&&safeUrl(x.link))
   .sort((a,b)=>Date.parse(b.published||0)-Date.parse(a.published||0)).slice(0,16);
  track.replaceChildren();
  if(!items.length){const span=document.createElement('span');span.className='ticker-empty';span.textContent='يجري تحديث الأخبار الرياضية العربية الموثوقة…';track.append(span);return;}
  if(classify(items[0])==='عاجل'){label.textContent='🚨 عاجلاً';label.setAttribute('aria-label','أخبار عاجلة');}
  const fragment=document.createDocumentFragment();
  items.forEach(item=>{
   const a=document.createElement('a');a.className='ticker-news-item';a.href=safeUrl(item.link);a.target='_blank';a.rel='noopener noreferrer';a.dir='rtl';
   const tag=document.createElement('b');tag.className='ticker-news-tag';tag.textContent=classify(item);
   const title=document.createElement('span');title.textContent=item.headline;
   const source=document.createElement('small');source.textContent=item.source||'مصدر الخبر';
   a.append(tag,title,source);fragment.append(a);
  });
  Array.from(fragment.children).forEach(node=>track.append(node));
  Array.from(track.children).forEach(node=>track.append(node.cloneNode(true)));
  track.style.animation='sloomUnifiedTicker 65s linear infinite';
 }catch(_){track.replaceChildren();const span=document.createElement('span');span.className='ticker-empty';span.textContent='تعذر تحديث الأخبار الرياضية حالياً';track.append(span);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{refresh();setInterval(refresh,5*60*1000)},{once:true});
else{refresh();setInterval(refresh,5*60*1000)}
})();