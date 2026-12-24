/* SLOOM365SPORT — football news only. Video highlights stay in the display screen. */
(()=>{'use strict';
const allowed=new Set(['kooora.com','youm7.com','hesport.com','aawsat.com','filgoal.com','btolat.com','alwatan.com.sa','alyaum.com','skynewsarabia.com','aljazeera.net']);
const safeUrl=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:''}catch(_){return ''}};
const trustedLink=value=>{try{const u=new URL(value);return u.protocol==='https:'&&[...allowed].some(host=>u.hostname===host||u.hostname.endsWith('.'+host))?u.href:''}catch(_){return ''}};
const timeLabel=value=>{const t=Date.parse(value||'');return Number.isFinite(t)?new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(t)):''};
function card(item){
 const link=trustedLink(item.link);if(!link)return null;
 const a=document.createElement('a');a.className='sloom-press-card';a.href=link;a.target='_blank';a.rel='noopener noreferrer';
 const imageUrl=safeUrl(item.image||item.image_url||item.thumbnail||item.thumbnail_url);
 if(imageUrl){const image=document.createElement('img');image.className='sloom-press-image';image.src=imageUrl;image.alt='صورة الخبر';image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';image.onerror=()=>image.remove();a.appendChild(image);}
 const copy=document.createElement('span');copy.className='sloom-press-copy';
 const tag=document.createElement('span');tag.className='press-type';tag.textContent='أخبار كرة القدم';
 const title=document.createElement('strong');title.dir='auto';title.lang='ar';title.textContent=item.headline||'خبر رياضي';
 copy.append(tag,title);
 const description=String(item.description||'').trim();
 if(description){const summary=document.createElement('span');summary.className='sloom-press-description';summary.dir='auto';summary.textContent=description;copy.appendChild(summary);}
 const source=document.createElement('small');source.textContent=['المصدر: '+String(item.source||'ناشر الخبر'),timeLabel(item.published)].filter(Boolean).join(' · ');
 const open=document.createElement('span');open.className='press-open';open.textContent='قراءة الخبر الأصلي ↗';
 copy.append(source,open);a.appendChild(copy);return a;
}
async function init(){
 const host=document.getElementById('sloomPressFeed');if(!host)return;
 try{
  const response=await fetch('./data.json?news='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error('news unavailable');
  const data=await response.json(),now=Date.now(),items=Array.isArray(data.news_sources)?data.news_sources:[];
  const unique=new Map();
  items.forEach(item=>{
   const link=trustedLink(item.link),published=Date.parse(item.published||''),headline=String(item.headline||'').trim();
   if(!link||!headline||!/[\u0600-\u06FF]/.test(headline)||!Number.isFinite(published)||published>now+5*60*1000||now-published>12*60*60*1000)return;
   if(/(كرة\s+القدم\s+(?:الأمريكية|الامريكية)|american\s+football|\bNFL\b|rugby)/i.test(headline+' '+String(item.description||'')))return;
   if(!unique.has(link))unique.set(link,item);
  });
  const sorted=[...unique.values()].sort((a,b)=>Date.parse(b.published)-Date.parse(a.published));
  host.replaceChildren();
  sorted.slice(0,20).forEach(item=>{const node=card(item);if(node)host.appendChild(node)});
  if(!host.children.length){const empty=document.createElement('div');empty.className='empty';empty.textContent='لا توجد أخبار كرة قدم عربية حديثة من المصادر الموثوقة حالياً. سيظهر الخبر هنا عند وصوله.';host.appendChild(empty);}
 }catch(_){host.textContent='تعذر تحميل الأخبار حالياً؛ أعد المحاولة بعد تحديث البيانات.'}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();