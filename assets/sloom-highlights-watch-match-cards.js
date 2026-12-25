/* SLOOM365SPORT — handmade match-card highlights powered by highlights.watch (free JSON API, no key). */
(()=>{'use strict';
 const API='https://highlights.watch/api/v1/videos?sport=soccer&kind=highlights&limit=100&days=4&embed=true';
 const SOURCE='https://highlights.watch/widgets';
 let videos=[],ready=false,observer=null;
 const clean=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
   .replace(/&amp;/g,'and').replace(/\b(fc|cf|sc|afc|club|football|the)\b/g,' ')
   .replace(/[^a-z0-9\u0600-\u06ff]+/g,' ').replace(/\s+/g,' ').trim();
 const teamMatch=(a,b)=>{a=clean(a);b=clean(b);return !!a&&!!b&&(a===b||(Math.min(a.length,b.length)>3&&(a.includes(b)||b.includes(a))));};
 const safeUrl=value=>{try{const u=new URL(String(value||''));return u.protocol==='https:'?u.href:'';}catch(_){return '';}};
 function videoTeams(video){
  const title=String(video.title||'').replace(/\b(highlights?|goals?|full match|extended highlights)\b/ig,' ').trim();
  const parts=title.split(/\s+(?:[-–—]|vs\.?|v)\s+/i).map(s=>s.trim()).filter(Boolean);
  return parts.length>=2?parts.slice(0,2):[];
 }
 function findVideo(match){
  const home=match?.home?.name||match?.homeTeam?.name||match?.home_name||'';
  const away=match?.away?.name||match?.awayTeam?.name||match?.away_name||'';
  const kickoff=Date.parse(match?.date||match?.time||'');
  if(!home||!away||!Number.isFinite(kickoff))return null;
  const candidates=videos.filter(video=>{
   if(video?.channel?.official!==true)return false;
   const teams=videoTeams(video);
   if(teams.length!==2)return false;
   const direct=teamMatch(home,teams[0])&&teamMatch(away,teams[1]);
   const reverse=teamMatch(home,teams[1])&&teamMatch(away,teams[0]);
   if(!direct&&!reverse)return false;
   const published=Date.parse(video.published_at||'');
   return Number.isFinite(published)&&Math.abs(published-kickoff)<=48*60*60*1000;
  });
  return candidates.sort((a,b)=>Math.abs(Date.parse(a.published_at)-kickoff)-Math.abs(Date.parse(b.published_at)-kickoff))[0]||null;
 }
 function closeModal(){
  const modal=document.getElementById('sloomHighlightWatchModal');
  if(!modal)return;
  modal.hidden=true;
  modal.querySelector('.sloom-hw-frame').replaceChildren();
 }
 function ensureModal(){
  let modal=document.getElementById('sloomHighlightWatchModal');
  if(modal)return modal;
  modal=document.createElement('div');modal.id='sloomHighlightWatchModal';modal.className='sloom-hw-modal';modal.hidden=true;
  modal.innerHTML='<section class="sloom-hw-panel" role="dialog" aria-modal="true" aria-label="ملخص المباراة"><header class="sloom-hw-head"><strong>ملخص المباراة</strong><button type="button" class="sloom-hw-close" aria-label="إغلاق">×</button></header><div class="sloom-hw-frame"></div><a class="sloom-hw-source" href="https://highlights.watch/" target="_blank" rel="noopener noreferrer">مصدر الفيديو: highlights.watch</a></section>';
  modal.addEventListener('click',event=>{if(event.target===modal)closeModal();});
  modal.querySelector('.sloom-hw-close').addEventListener('click',closeModal);
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeModal();});
  document.body.appendChild(modal);
  return modal;
 }
 function openVideo(video){
  const id=String(video?.id||'');
  if(!/^[A-Za-z0-9_-]{5,}$/.test(id))return;
  const modal=ensureModal(),frame=document.createElement('iframe');
  frame.src='https://highlights.watch/embed/video/'+encodeURIComponent(id);
  frame.title=video.title||'Football highlights';
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen=true;frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';
  modal.querySelector('.sloom-hw-frame').replaceChildren(frame);
  modal.hidden=false;
 }
 function decorate(root=document){
  if(!ready)return;
  root.querySelectorAll('.sloom-match-card').forEach(card=>{
   if(card.dataset.highlightsWatchChecked==='1')return;
   const info=card.__sloomMatchInfo;
   if(!info?.match)return;
   const footer=card.querySelector('.sloom-match-footer');
   if(!footer)return;
   card.dataset.highlightsWatchChecked='1';
   const video=findVideo(info.match);
   if(!video)return;
   const button=document.createElement('button');
   button.type='button';button.className='sloom-hw-watch';button.textContent='▶ شاهد الملخص';
   button.setAttribute('aria-label','شاهد ملخص المباراة');
   button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();openVideo(video);});
   footer.insertBefore(button,footer.firstChild);
  });
 }
 async function init(){
  try{
   const response=await fetch(API,{headers:{Accept:'application/json'},cache:'no-store'});
   if(!response.ok)throw new Error('highlights.watch API HTTP '+response.status);
   const data=await response.json();
   videos=Array.isArray(data.videos)?data.videos:[];
   ready=true;decorate();
   const target=document.getElementById('leagues')||document.body;
   observer=new MutationObserver(()=>decorate(target));
   observer.observe(target,{childList:true,subtree:true});
  }catch(error){console.warn('[SLOOM highlights.watch]',error);}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();