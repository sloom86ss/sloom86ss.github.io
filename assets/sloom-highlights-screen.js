/* SLOOM365SPORT — free, keyless official football highlights screen. */
(()=>{'use strict';
const API='https://highlights.watch/api/v1/videos?sport=soccer&kind=highlights&limit=100&days=4&embed=true';
const ARCHIVE='https://highlights.watch/api/v1/videos?sport=soccer&kind=highlights&limit=100&embed=true';
const clean=v=>String(v||'').replace(/\s+/g,' ').trim();
const isBarca=v=>/\bbarcelona\b|\bbarça\b|\bbarca\b|برشلونة|برشلونه/i.test(clean(v?.title)+' '+clean(v?.league?.name));
const safeHttps=value=>{try{const u=new URL(String(value||''));return u.protocol==='https:'?u.href:'';}catch(_){return '';}};
const dateLabel=value=>{const d=new Date(value);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(d):'';};
async function getVideos(url){
 const response=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store'});
 if(!response.ok)throw new Error('HTTP '+response.status);
 const data=await response.json();
 return (Array.isArray(data.videos)?data.videos:[])
  .filter(v=>v&&v.sport==='soccer'&&v.channel?.official===true&&String(v.id||'').trim())
  .sort((a,b)=>Date.parse(b.published_at||0)-Date.parse(a.published_at||0));
}
function init(){
 const section=document.getElementById('sloom-video-screen');
 const host=section?.querySelector('.sloom-summary-screen');
 if(!host||host.dataset.sloomHighlightsReady==='1')return;
 host.dataset.sloomHighlightsReady='1';
 const root=document.createElement('div');root.className='sloom-hw-screen';root.dir='rtl';
 const header=document.createElement('div');header.className='sloom-hw-toolbar';
 const select=document.createElement('select');select.className='sloom-hw-filter';select.setAttribute('aria-label','تصفية الملخصات');
 select.innerHTML='<option value="barcelona">برشلونة فقط</option><option value="all">كل الفرق</option>';
 header.append(select);
 const player=document.createElement('div');player.className='sloom-hw-player';player.setAttribute('aria-live','polite');
 const grid=document.createElement('div');grid.className='sloom-hw-grid';
 const credit=document.createElement('p');credit.className='sloom-hw-credit';credit.innerHTML='<a href="https://highlights.watch/widgets" target="_blank" rel="noopener noreferrer">مصدر الملخصات: highlights.watch</a>';
 root.append(header,player,grid,credit);host.replaceChildren(root);
 let videos=[];
 function play(video){
  const id=String(video?.id||'');
  if(!/^[A-Za-z0-9_-]{5,}$/.test(id))return;
  const frame=document.createElement('iframe');
  frame.src='https://highlights.watch/embed/video/'+encodeURIComponent(id);
  frame.title=clean(video.title)||'ملخص مباراة كرة قدم';
  frame.loading='lazy';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
  player.replaceChildren(frame);
  player.classList.remove('is-empty');
  const nowPlaying=document.createElement('div');nowPlaying.className='sloom-hw-now-playing';nowPlaying.textContent=clean(video.title);
  player.appendChild(nowPlaying);
 }
 function render(){
  grid.replaceChildren();
  const barca=videos.filter(isBarca);
  const list=select.value==='barcelona'&&barca.length?barca:videos;
  if(!list.length){
   player.classList.add('is-empty');player.replaceChildren();
   const link=document.createElement('a');link.href='https://highlights.watch/widgets';link.target='_blank';link.rel='noopener noreferrer';link.textContent='فتح مكتبة الملخصات الرسمية';player.appendChild(link);return;
  }
  const featured=list[0],poster=safeHttps(featured.thumbnail);
  if(!player.querySelector('iframe')){
   player.classList.remove('is-empty');player.replaceChildren();
   if(poster){const img=document.createElement('img');img.src=poster;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';player.appendChild(img);}
   const overlay=document.createElement('button');overlay.type='button';overlay.className='sloom-hw-play';overlay.textContent='▶ تشغيل الملخص';overlay.addEventListener('click',()=>play(featured));player.appendChild(overlay);
   const caption=document.createElement('div');caption.className='sloom-hw-caption';caption.textContent=clean(featured.title);player.appendChild(caption);
  }
  list.slice(0,8).forEach(video=>{
   const button=document.createElement('button');button.type='button';button.className='sloom-hw-card';
   const imageUrl=safeHttps(video.thumbnail);
   if(imageUrl){const img=document.createElement('img');img.src=imageUrl;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';button.appendChild(img);}
   const copy=document.createElement('span');copy.className='sloom-hw-card-copy';
   const name=document.createElement('b');name.textContent=clean(video.title)||'ملخص مباراة';
   const meta=document.createElement('small');meta.textContent=[clean(video.league?.name),clean(video.channel?.name),dateLabel(video.published_at)].filter(Boolean).join(' · ');
   copy.append(name,meta);button.appendChild(copy);button.addEventListener('click',()=>play(video));grid.appendChild(button);
  });
 }
 select.addEventListener('change',()=>{player.replaceChildren();render();});
 getVideos(API).then(async recent=>{
   videos=recent;
   if(!videos.length||!videos.some(isBarca)) {
    try{
     const archive=await getVideos(ARCHIVE);
     if(archive.length)videos=archive;
    }catch(_){}
   }
   render();
  })
  .catch(async()=>{
   try{videos=await getVideos(ARCHIVE);render();}
   catch(_){player.classList.add('is-empty');const link=document.createElement('a');link.href='https://highlights.watch/widgets';link.target='_blank';link.rel='noopener noreferrer';link.textContent='فتح مكتبة الملخصات الرسمية';player.replaceChildren(link);}
  });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();