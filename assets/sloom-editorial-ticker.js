/* SLOOM365SPORT — isolated Arabic football-news ticker. */
(()=>{'use strict';
const allowed=['kooora.com','youm7.com','hesport.com','aawsat.com','filgoal.com','btolat.com','alwatan.com.sa','alyaum.com','skynewsarabia.com','aljazeera.net'];
const trusted=value=>{try{const u=new URL(value);return u.protocol==='https:'&&allowed.some(host=>u.hostname===host||u.hostname.endsWith('.'+host))?u.href:''}catch(_){return ''}};
const clean=value=>String(value||'').replace(/\\s+/g,' ').trim();
const arabic=value=>/[\\u0600-\\u06FF]/.test(String(value||''));
const timeLabel=value=>{const t=Date.parse(value||'');return Number.isFinite(t)?new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',hour:'2-digit',minute:'2-digit'}).format(new Date(t))+' · عُمان':''};
function render(items){
 const section=document.getElementById('newsTicker'),track=document.getElementById('tickerTrack');
 if(!section||!track)return;
 const now=Date.now(),unique=new Map();
 (Array.isArray(items)?items:[]).forEach(item=>{
  const link=trusted(item.link),headline=clean(item.headline),published=Date.parse(item.published||'');
  if(!link||!headline||!arabic(headline)||/ملخصات?|فيديوهات?|أهداف المباراة/i.test(headline))return;
  if(!Number.isFinite(published)||published>now+5*60*1000||now-published>12*60*60*1000)return;
  if(!unique.has(link))unique.set(link,{...item,link,headline,published});
 });
 const stories=[...unique.values()].sort((a,b)=>b.published-a.published).slice(0,12);
 track.replaceChildren();
 if(!stories.length){
  const empty=document.createElement('span');empty.className='sloom-news-ticker-empty';empty.textContent='لا توجد أخبار كرة قدم حديثة من المصادر الموثوقة حالياً';track.appendChild(empty);
 }else{
  stories.forEach(story=>{
   const item=document.createElement('span');item.className='sloom-editorial-ticker-item';item.dir='auto';
   const link=document.createElement('a');link.className='ticker-story-link';link.href=story.link;link.target='_blank';link.rel='noopener noreferrer';
   const headline=document.createElement('strong');headline.textContent=story.headline;
   const source=document.createElement('small');source.textContent=' — '+clean(story.source||'مصدر رياضي')+(timeLabel(story.published)?' · '+timeLabel(story.published):'');
   link.append(headline,source);item.appendChild(link);track.appendChild(item);
  });
  [...track.children].forEach(node=>track.appendChild(node.cloneNode(true)));
 }
 section.style.setProperty('display','flex','important');
 section.style.setProperty('visibility','visible','important');
 section.style.setProperty('opacity','1','important');
 track.style.setProperty('position','relative','important');
 track.style.setProperty('top','auto','important');
 track.style.setProperty('inset-inline-start','auto','important');
 track.style.setProperty('width','max-content','important');
 track.style.setProperty('min-width','100%','important');
 track.style.setProperty('animation','sloomGoldTicker 240s linear infinite','important');
 track.dataset.sloomNewsReady='true';
}
async function refresh(){
 try{
  const response=await fetch('./data.json?newsTicker='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('news data unavailable');
  const data=await response.json();
  render(data.news_sources);
 }catch(_){
  const track=document.getElementById('tickerTrack');
  if(track&&!track.dataset.sloomNewsReady){track.textContent='تعذر تحديث الأخبار حالياً؛ سنحاول مجدداً تلقائياً.';}
 }
}
function start(){refresh();window.setInterval(refresh,5*60*1000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();