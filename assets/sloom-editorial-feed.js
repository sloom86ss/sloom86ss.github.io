/* SLOOM 365 SPORT — verified press reports and video articles, no embedded YouTube. */
(()=>{'use strict';
const trusted=/^(BBC Sport|Sky Sports|The Guardian|ESPN|Reuters|Associated Press|AP News|AFP|beIN SPORTS|The AFC|Oman Observer|Times of Oman)$/i;
const safeUrl=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:''}catch(_){return ''}};
const timeLabel=value=>{const t=Date.parse(value||'');return Number.isFinite(t)?new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(t)):'';
};
function card(item,type){
 const a=document.createElement('a');a.className='sloom-press-card';a.href=safeUrl(item.link);a.target='_blank';a.rel='noopener noreferrer';
 const tag=document.createElement('span');tag.className='press-type';tag.textContent=type;
 const title=document.createElement('strong');title.dir='auto';title.textContent=item.headline||'تقرير رياضي';
 const source=document.createElement('small');source.textContent=[item.source,timeLabel(item.published)].filter(Boolean).join(' · ');
 const open=document.createElement('span');open.className='press-open';open.textContent='فتح التقرير الأصلي ↗';
 a.append(tag,title,source,open);return a;
}
async function init(){
 const host=document.getElementById('sloomPressFeed');if(!host)return;
 try{
  const response=await fetch('./data.json?editorial='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error('news unavailable');
  const data=await response.json(),all=[...(data.news_sources||[]),...Object.values(data.leagues||{}).flatMap(l=>l.news||[])];
  const unique=new Map();all.forEach(item=>{const url=safeUrl(item.link);const published=Date.parse(item.published||'');if(url&&item.headline&&trusted.test(String(item.source||''))&&Number.isFinite(published)&&Date.now()-published>=0&&Date.now()-published<7*86400000)unique.set(url,item)});
  const items=[...unique.values()].sort((a,b)=>Date.parse(b.published)-Date.parse(a.published));
  const videos=items.filter(item=>/\/videos?\//i.test(new URL(item.link).pathname)||/^(watch:|video:)/i.test(item.headline||'')).slice(0,6);
  const press=items.filter(item=>/(press conference|press-conference|interview|speaks|tells|conference|مؤتمر صحفي|مقابلة|تصريحات|لقاء مع)/i.test((item.headline||'')+' '+(item.description||''))).slice(0,6);
  host.replaceChildren();
  if(!videos.length&&!press.length){const empty=document.createElement('div');empty.className='empty';empty.textContent='لا تتوفر حالياً تقارير فيديو أو مؤتمرات صحفية موثقة؛ ستظهر هنا تلقائياً عند ورودها من المصادر.';host.appendChild(empty);return;}
  videos.forEach(item=>host.appendChild(card(item,'🎬 تقرير فيديو')));
  press.forEach(item=>host.appendChild(card(item,'🎙️ لقاء أو تصريح')));
 }catch(_){host.textContent='تعذر تحميل التقارير الصحفية حالياً.'}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();