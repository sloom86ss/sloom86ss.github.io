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
 const leagueArabic={
  'Süper Lig':'الدوري التركي','Liga I':'الدوري الروماني','Premier League':'الدوري الإنجليزي الممتاز',
  'LaLiga':'الدوري الإسباني','Serie A':'الدوري الإيطالي','Bundesliga':'الدوري الألماني',
  'Ligue 1':'الدوري الفرنسي','Saudi Pro League':'دوري روشن السعودي','Oman Professional League':'الدوري العُماني'
 };
 const ar=name=>arabic[name]||leagueArabic[name]||name||'';
 const safeImage=value=>safeUrl(value);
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
   const soundToggle=document.createElement('button');soundToggle.type='button';soundToggle.className='sloom-highlight-sound-toggle';soundToggle.textContent='🔊 تشغيل الصوت';soundToggle.setAttribute('aria-pressed','false');soundToggle.style.cssText='border:1px solid #8b7448;border-radius:8px;background:#21182b;color:#f4dfaa;padding:6px 10px;font:800 11px Cairo,Arial,sans-serif;cursor:pointer';soundToggle.addEventListener('click',()=>{const player=frame.querySelector('iframe');if(!player?.contentWindow)return;const enable=soundToggle.getAttribute('aria-pressed')!=='true';player.contentWindow.postMessage(JSON.stringify({event:'command',func:enable?'unMute':'mute',args:[]}), 'https://www.youtube-nocookie.com');soundToggle.setAttribute('aria-pressed',String(enable));soundToggle.textContent=enable?'🔇 كتم الصوت':'🔊 تشغيل الصوت';});heading.append(title,status,soundToggle);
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
   playerUrl.searchParams.set('enablejsapi','1');
   playerUrl.searchParams.set('origin',window.location.origin);
   const iframe=document.createElement('iframe');
   iframe.src=playerUrl.href;
   iframe.title=clip.title||'Football video';
   iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
   iframe.allowFullscreen=true;
   iframe.loading='eager';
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
  style.textContent='.sloom-highlight-auto-player{width:100%;margin:10px 0 14px;padding:10px;border:1px solid #76562f;border-radius:14px;background:linear-gradient(145deg,#171020,#090711);box-shadow:0 8px 22px #0005;box-sizing:border-box}.sloom-highlight-auto-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}.sloom-highlight-auto-head strong{color:#f1d18c;font:900 13px/1.5 Cairo,Arial,sans-serif}.sloom-highlight-auto-head small{color:#bdaacb;font:700 10px/1.5 Cairo,Arial,sans-serif}.sloom-highlight-sound-toggle{flex:0 0 auto}.sloom-highlight-auto-frame{width:100%;aspect-ratio:4/1;overflow:hidden;border:1px solid #4c385f;border-radius:10px;background:#030208}.sloom-highlight-auto-frame iframe{display:block;width:100%;height:100%;border:0}.sloom-highlight-player-details{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 2px 0}.sloom-highlight-player-title{color:#f4e6c8;font:800 11px/1.7 Cairo,Arial,sans-serif}.sloom-highlight-source-link{color:#e7c477;font:800 10px/1.5 Cairo,Arial,sans-serif;text-decoration:underline}.sloom-highlight-source-link[hidden]{display:none}@media(max-width:520px){.sloom-highlight-auto-player{padding:7px}.sloom-highlight-auto-head strong{font-size:12px}.sloom-highlight-player-title{font-size:10px}}';
  style.textContent+='.highlightly-card{display:grid!important;grid-template-columns:104px minmax(0,1fr)!important;align-items:center!important;gap:10px!important}.highlightly-thumb{width:104px;aspect-ratio:16/10;overflow:hidden;border-radius:9px;background:#071629;display:grid;place-items:center}.highlightly-thumb img{width:100%;height:100%;object-fit:cover}.highlightly-card-info{min-width:0;display:flex;flex-direction:column;gap:5px}.highlightly-card-info>b{color:#edf4ff;font:800 12px/1.6 Cairo,Arial,sans-serif}.highlightly-card-badges{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.highlightly-league-row{display:flex;align-items:center;gap:5px;color:#b8c7da}.highlightly-league-row img{width:17px;height:17px;object-fit:contain}.highlightly-league-row small{font:700 10px/1.5 Cairo,Arial,sans-serif}.highlightly-club-logos{display:flex;align-items:center;gap:6px}.highlightly-club-logos img{width:22px;height:22px;object-fit:contain}@media(max-width:520px){.highlightly-card{grid-template-columns:88px minmax(0,1fr)!important;gap:8px!important}.highlightly-thumb{width:88px}.highlightly-card-info>b{font-size:11px}.highlightly-club-logos img{width:20px;height:20px}}';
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
   const league=ar(match.league?.name||'');
   const title=clip.title||([home,away].filter(Boolean).join(' × ')||'ملخص مباراة');
   const verified=String(clip.type||'').toUpperCase()==='VERIFIED'&&!!getEmbedUrl(clip);
   const card=document.createElement('a');card.className='highlightly-card';
   card.href=url;card.target='_blank';card.rel='noopener noreferrer';
   const thumb=document.createElement('div');thumb.className='highlightly-thumb';
   const image=safeImage(clip.imgUrl);
   if(image){const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.src=image;img.alt='';img.onerror=()=>img.remove();thumb.appendChild(img);}
   const info=document.createElement('div');info.className='highlightly-card-info';
   const teams=document.createElement('b');teams.dir='auto';teams.textContent=[home,away].filter(Boolean).join(' × ')||title;
   const badges=document.createElement('div');badges.className='highlightly-card-badges';
   const type=document.createElement('small');type.className='highlightly-type';type.textContent=verified?'مصدر موثّق':'مقطع غير موثّق';badges.appendChild(type);
   const source=document.createElement('small');source.textContent=clip.channel||clip.source||'Highlightly';badges.appendChild(source);
   const leagueRow=document.createElement('div');leagueRow.className='highlightly-league-row';
   const leagueLogo=safeImage(match.league?.logo);
   if(leagueLogo){const logo=document.createElement('img');logo.src=leagueLogo;logo.alt='';logo.loading='lazy';logo.onerror=()=>logo.remove();leagueRow.appendChild(logo);}
   const leagueName=document.createElement('small');leagueName.textContent=league||'ملخصات كرة القدم';leagueRow.appendChild(leagueName);
   const clubRow=document.createElement('div');clubRow.className='highlightly-club-logos';
   [[match.homeTeam?.logo,home],[match.awayTeam?.logo,away]].forEach(([src,name])=>{const safe=safeImage(src);if(!safe)return;const logo=document.createElement('img');logo.src=safe;logo.alt=name||'';logo.title=name||'';logo.loading='lazy';logo.onerror=()=>logo.remove();clubRow.appendChild(logo);});
   info.append(teams,clubRow,badges,leagueRow);
   card.append(thumb,info);
   card.setAttribute('aria-label',(verified?'تشغيل':'فتح')+' ملخص '+title);
   if(verified){card.addEventListener('click',event=>{event.preventDefault();window.sloomPlayHighlightClip?.(clip);document.getElementById('sloomHighlightAutoPlayer')?.scrollIntoView({behavior:'smooth',block:'center'});});}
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