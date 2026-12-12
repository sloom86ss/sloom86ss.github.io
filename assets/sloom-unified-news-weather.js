/* SLOOM 365 SPORT — verified football news + fixtures ticker (Oman time). */
(()=>{'use strict';
const TRUSTED=/^(BBC Sport|Sky Sports|The Guardian|ESPN|Reuters|Associated Press|AP News|AFP|beIN SPORTS|The AFC|Oman Observer|Times of Oman)$/i;
const muscat=new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'});
const safeUrl=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:''}catch(_){return ''}};
const text=(tag,value,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;el.textContent=value;return el};
const matchLabel=m=>{
 const status=String(m.status||'').toLowerCase(),detail=String(m.detail||m.status_short||'').trim();
 const date=Date.parse(m.date||m.time||'');
 const time=Number.isFinite(date)?new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',hour:'2-digit',minute:'2-digit'}).format(new Date(date)):'—';
 const home=m.home?.name||'الفريق الأول',away=m.away?.name||'الفريق الثاني';
 const hasScore=['in','live','half','post','final'].includes(status)&&m.home?.score!==undefined&&m.away?.score!==undefined;const score=hasScore?' '+m.home.score+' - '+m.away.score:'';
 let state='موعد '+time,kind='ticker-fixture';
 if(status==='in'||status==='live'||status==='half'){state=detail||'مباشر';kind='ticker-live'}
 else if(status==='post'||status==='final'){state='انتهت';kind='ticker-result'}
 else if(status==='canceled'||status==='cancelled'||status==='延期'){state='أُلغيت';}
 return {label:'⚽ '+home+score+' '+(score?'':'—')+' '+away+' · '+state,kind};
};
async function refresh(){
 const section=document.getElementById('newsTicker'),track=document.getElementById('tickerTrack'),label=section?.querySelector('.ticker-label');
 if(!section||!track||!label)return;
 try{
  const res=await fetch('./data.json?ticker='+Date.now(),{cache:'no-store'});if(!res.ok)throw Error('feed unavailable');
  const data=await res.json(),now=Date.now();
  const news=(data.news_sources||[]).filter(n=>TRUSTED.test(String(n.source||''))&&safeUrl(n.link)&&n.headline&&Number.isFinite(Date.parse(n.published||''))&&now-Date.parse(n.published)<7*86400000&&now>=Date.parse(n.published))
   .sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)).slice(0,10);
  const matches=Object.values(data.leagues||{}).flatMap(l=>(l.matches||[]).map(m=>({...m,leagueName:l.name||''})))
   .filter(m=>{const t=Date.parse(m.date||m.time||'');return Number.isFinite(t)&&t>=now-3*3600000&&t<=now+48*3600000})
   .sort((a,b)=>Date.parse(a.date||a.time)-Date.parse(b.date||b.time)).slice(0,18);
  const fragment=document.createDocumentFragment();
  news.forEach((n,i)=>{
   const a=document.createElement('a');a.className='ticker-news-item'+(i===0?' ticker-breaking':'');a.href=safeUrl(n.link);a.target='_blank';a.rel='noopener noreferrer';a.dir='auto';
   a.append(text('b',i===0?'عاجل':'خبر'),document.createTextNode(' '+n.headline+' · '+n.source));fragment.appendChild(a);
  });
  matches.forEach(m=>{const item=matchLabel(m);const span=text('span',item.label,item.kind);span.title=m.leagueName||'مباراة كرة قدم';fragment.appendChild(span)});
  if(!fragment.childNodes.length)fragment.appendChild(text('span','لا توجد أخبار أو مباريات محدثة حالياً — سنعرض التحديثات فور توفرها.'));
  track.replaceChildren();
  Array.from(fragment.childNodes).forEach(node=>track.appendChild(node));
  Array.from(track.children).forEach(node=>track.appendChild(node.cloneNode(true)));
  label.textContent='🚨 أخبار ومباريات';
  label.setAttribute('aria-label','آخر أخبار ومواعيد ونتائج كرة القدم');
  track.style.animation='sloomUnifiedTicker 78s linear infinite';
 }catch(_){
  label.textContent='⚽ أخبار ومباريات';
  if(!track.children.length)track.replaceChildren(text('span','تعذر تحديث الشريط حالياً؛ يرجى المحاولة لاحقاً.'));
 }
}
function init(){refresh();window.setInterval(refresh,60000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();