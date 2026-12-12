/* SLOOM 365 SPORT — Highlightly verified clips with an in-page player. */
(()=>{'use strict';
 const host=document.getElementById('highlightlyArchiveFeed');
 if(!host)return;
 const safeUrl=value=>{try{const u=new URL(String(value||''));return u.protocol==='https:'?u.href:'';}catch(_){return'';}};
 const esc=value=>String(value||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const arabic={
  'Real Madrid':'ريال مدريد','Barcelona':'برشلونة','Manchester City':'مانشستر سيتي',
  'Manchester United':'مانشستر يونايتد','Liverpool':'ليفربول','Arsenal':'أرسنال',
  'Chelsea':'تشيلسي','Tottenham Hotspur':'توتنهام','Bayern Munich':'بايرن ميونخ',
  'Borussia Dortmund':'بوروسيا دورتموند','Inter':'إنتر ميلان','Inter Milan':'إنتر ميلان',
  'AC Milan':'ميلان','Juventus':'يوفنتوس','Napoli':'نابولي',
  'Paris Saint-Germain':'باريس سان جيرمان','Al Hilal':'الهلال','Al Nassr':'النصر',
  'Al Ittihad':'الاتحاد','Al Ahli':'الأهلي','Al Ahly':'الأهلي المصري'
 };
 const ar=name=>arabic[name]||name||'';
 const youtubeId=clip=>{
  const candidates=[clip?.embedUrl,clip?.embed_url,clip?.url];
  for(const value of candidates){
   try{
    const u=new URL(String(value||''));
    if(!['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(u.hostname))continue;
    const id=u.pathname.match(/\/embed\/([A-Za-z0-9_-]{6,})/)?.[1]||u.searchParams.get('v');
    if(id&&/^[A-Za-z0-9_-]{6,}$/.test(id))return id;
   }catch(_){}
  }
  return '';
 };
 const getEmbedUrl=clip=>{
  const raw=String(clip?.embedUrl||clip?.embed_url||clip?.url||'').trim();
  if(!raw)return '';
  try{
   const u=new URL(raw);
   if(u.protocol!=='https:')return '';
   const hosts=['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'];
   if(!hosts.includes(u.hostname))return '';
   const id=u.pathname.match(/\/embed\/([A-Za-z0-9_-]{6,})/)?.[1]||u.searchParams.get('v');
   if(!id||!/^[A-Za-z0-9_-]{6,}$/.test(id))return '';
   return 'https://www.youtube-nocookie.com/embed/'+id;
  }catch(_){return '';}
 };
 const renderAutoPlayer=clips=>{
  let section=document.getElementById('sloomHighlightAutoPlayer');
  if(!section){
   section=document.createElement('section');section.id='sloomHighlightAutoPlayer';section.className='sloom-highlight-auto-player';section.dir='rtl';
   const heading=document.createElement('div');heading.className='sloom-highlight-auto-head';
   const title=document.createElement('strong');title.textContent='▶ شاشة ملخصات المباريات';
   const status=document.createElement('small');status.className='sloom-highlight-player-status';status.textContent='ملخصات Highlightly الموثّقة';
   heading.append(title,status);
   const frame=document.createElement('div');frame.className='sloom-highlight-auto-frame';frame.id='sloomHighlightAutoFrame';
   const details=document.createElement('div');details.className='sloom-highlight-player-details';
   const matchTitle=document.createElement('b');matchTitle.className='sloom-highlight-player-title';matchTitle.textContent='اختر ملخصاً من القائمة';
   const sourceLink=document.createElement('a');sourceLink.className='sloom-highlight-source-link';sourceLink.textContent='فتح الملخص على المصدر';sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';sourceLink.hidden=true;
   details.append(matchTitle,sourceLink);
   section.append(heading,frame,details);host.parentElement.insertBefore(section,host);
  }
  const verified=(Array.isArray(clips)?clips:[]).filter(clip=>String(clip.type||'').toUpperCase()==='VERIFIED'&&getEmbedUrl(clip));
  const frame=section.querySelector('#sloomHighlightAutoFrame');
  const playClip=clip=>{
   const base=getEmbedUrl(clip);if(!base)return false;
   const playerUrl=new URL(base);
   playerUrl.searchParams.set('autoplay','1');
   playerUrl.searchParams.set('mute','1');
   playerUrl.searchParams.set('playsinline','1');
   playerUrl.searchParams.set('controls','1');
   playerUrl.searchParams.set('rel','0');
   const iframe=document.createElement('iframe');
   iframe.src=playerUrl.href;
   iframe.title=clip.title||'Football video';
   iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
   iframe.allowFullscreen=true;
   iframe.loading='lazy';
   iframe.referrerPolicy='strict-origin-when-cross-origin';
   iframe.style.cssText='width:100%;height:100%;border:0';
   frame.replaceChildren(iframe);
   const match=clip.match||{};
   const teams=[ar(match.homeTeam?.name),ar(match.awayTeam?.name)].filter(Boolean).join(' × ');
   const league=ar(match.league?.name||'');
   const label=[teams,league].filter(Boolean).join(' — ')||clip.title||'ملخص المباراة';
   const status=section.querySelector('.sloom-highlight-player-status');
   const title=section.querySelector('.sloom-highlight-player-title');
   const source=section.querySelector('.sloom-highlight-source-link');
   if(status)status.textContent='يعمل داخل الموقع — '+(clip.channel||clip.source||'Highlightly');
   if(title)title.textContent=label;
   if(source){const url=safeUrl(clip.url);source.href=url;source.hidden=!url;}
   return true;
  };
  if(!verified.length){frame.textContent='لا تتوفر حالياً ملخصات موثّقة قابلة للتشغيل داخل الموقع.';return;}
  window.sloomPlayHighlightClip=playClip;
  playClip(verified[0]);
 };
 const addAutoPlayerStyles=()=>{
  if(document.getElementById('sloom-highlight-auto-style'))return;
  const style=document.createElement('style');style.id='sloom-highlight-auto-style';
  style.textContent='.sloom-highlight-auto-player{width:100%;margin:10px 0 14px;padding:10px;border:1px solid #76562f;border-radius:14px;background:linear-gradient(145deg,#171020,#090711);box-shadow:0 8px 22px #0005;box-sizing:border-box}.sloom-highlight-auto-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}.sloom-highlight-auto-head strong{color:#f1d18c;font:900 13px/1.5 Cairo,Arial,sans-serif}.sloom-highlight-auto-head small{color:#bdaacb;font:700 10px/1.5 Cairo,Arial,sans-serif}.sloom-highlight-auto-frame{width:100%;aspect-ratio:4/1;overflow:hidden;border:1px solid #4c385f;border-radius:10px;background:#030208}.sloom-highlight-auto-frame iframe{display:block;width:100%;height:100%;border:0}.sloom-highlight-player-details{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 2px 0}.sloom-highlight-player-title{color:#f4e6c8;font:800 11px/1.7 Cairo,Arial,sans-serif}.sloom-highlight-source-link{color:#e7c477;font:800 10px/1.5 Cairo,Arial,sans-serif;text-decoration:underline}.sloom-highlight-source-link[hidden]{display:none}@media(max-width:520px){.sloom-highlight-auto-player{padding:7px}.sloom-highlight-auto-head strong{font-size:12px}.sloom-highlight-player-title{font-size:10px}}';
  document.head.appendChild(style);
 };
 const render=clips=>{
  addAutoPlayerStyles();renderAutoPlayer(clips);
  host.replaceChildren();
  if(!Array.isArray(clips)||!clips.length){
   const empty=document.createElement('div');empty.className='empty';
   empty.textContent='لا توجد ملخصات متاحة من Highlightly حالياً. قد تتأخر المقاطع بحسب توفرها وحقوق النشر.';host.appendChild(empty);return;
  }
  clips.slice(0,40).forEach(clip=>{
   const url=safeUrl(clip.url);if(!url)return;
   const match=clip.match||{},home=ar(match.homeTeam?.name),away=ar(match.awayTeam?.name);
   const title=clip.title||([home,away].filter(Boolean).join(' × ')||'ملخص مباراة');
   const card=document.createElement('a');card.className='highlightly-card';
   card.href=url;card.target='_blank';card.rel='noopener noreferrer';
   const image=safeUrl(clip.imgUrl);
   const thumb=image?'<img loading="lazy" decoding="async" src="'+esc(image)+'" alt="">':'<div class="highlightly-thumb" aria-hidden="true">🎬</div>';
   const type=String(clip.type||'').toUpperCase()==='VERIFIED'?'مصدر موثّق':'مقطع غير موثّق';
   const teams=[home,away].filter(Boolean).join(' × ');
   card.innerHTML=thumb+'<div><b dir="auto">'+esc(teams||title)+'</b><small class="highlightly-type">'+esc(type)+'</small><small>'+esc(clip.channel||clip.source||'Highlightly')+'</small></div>';
   card.setAttribute('aria-label','تشغيل الملخص داخل سلوم 365 سبورت: '+title);
   if(String(clip.type||'').toUpperCase()==='VERIFIED'&&getEmbedUrl(clip)){card.addEventListener('click',event=>{event.preventDefault();window.sloomPlayHighlightClip?.(clip);document.getElementById('sloomHighlightAutoPlayer')?.scrollIntoView({behavior:'smooth',block:'center'});});}
   host.appendChild(card);
  });
 };
 const load=async()=>{
  try{
   const response=await fetch('./data.json?highlightly='+Date.now(),{cache:'no-store'});
   if(!response.ok)throw new Error('data unavailable');
   const data=await response.json();
   render(data.highlights||[]);
   const stamp=Date.parse(data.highlights_updated_at||'');
   if(Number.isFinite(stamp)){
    const note=document.createElement('small');note.style.cssText='grid-column:1/-1;color:var(--muted,#aaa);font-size:10px';
    note.textContent='آخر تحديث للمقاطع: '+new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Muscat'}).format(stamp)+' — توقيت عُمان';
    host.appendChild(note);
   }
  }catch(_){
   host.textContent='تعذر تحميل أرشيف Highlightly حالياً. ستتم إعادة المحاولة عند تحديث الصفحة.';
  }
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load();
})();