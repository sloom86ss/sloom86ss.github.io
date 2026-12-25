(()=>{'use strict';
const DATA_URL='./data/scorebat-highlights.json';
let highlights=[],loaded=false,observer=null;
const clean=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&amp;/g,'and').replace(/[^a-z0-9\u0600-\u06ff]+/g,' ').replace(/\b(fc|cf|sc|afc|club|football|the)\b/g,' ').replace(/\s+/g,' ').trim();
const teamMatch=(a,b)=>{a=clean(a);b=clean(b);return !!a&&!!b&&(a===b||(Math.min(a.length,b.length)>4&&(a.includes(b)||b.includes(a))))};
function findHighlight(match){
 if(!match||!highlights.length)return null;
 const home=match.home?.name||match.homeTeam?.name||match.home_name||'';
 const away=match.away?.name||match.awayTeam?.name||match.away_name||'';
 if(!home||!away)return null;
 const target=Date.parse(match.date||match.time||'');
 const candidates=highlights.filter(item=>{
  const teams=String(item.title||'').split(/\s[-–—]\s/);
  if(teams.length<2)return false;
  if(!((teamMatch(home,teams[0])&&teamMatch(away,teams[1]))||(teamMatch(home,teams[1])&&teamMatch(away,teams[0]))))return false;
  const d=Date.parse(item.date||'');
  // Never attach an old or undated highlight to a current fixture.
  return Number.isFinite(target)&&Number.isFinite(d)&&Math.abs(target-d)<36*60*60*1000;
 });
 return candidates.sort((a,b)=>Math.abs((Date.parse(a.date)||0)-(target||0))-Math.abs((Date.parse(b.date)||0)-(target||0)))[0]||null;
}
function embedUrl(item){
 const html=item?.videos?.find(v=>v.embed)?.embed||'';
 const match=html.match(/<iframe[^>]+src=['"]([^'"]+)['"]/i);
 if(!match)return '';
 try{const url=new URL(match[1]);return url.hostname==='www.scorebat.com'&&url.pathname.startsWith('/embed/v/')?url.href:''}catch(e){return ''}
}
function ensureModal(){
 let modal=document.getElementById('sloomScorebatMatchModal');if(modal)return modal;
 modal=document.createElement('div');modal.id='sloomScorebatMatchModal';modal.className='sloom-scorebat-modal';modal.hidden=true;
 modal.innerHTML='<div class="sloom-scorebat-panel" role="dialog" aria-modal="true" aria-label="ملخص المباراة"><div class="sloom-scorebat-head"><strong>ملخص المباراة · ScoreBat</strong><button type="button" class="sloom-scorebat-close" aria-label="إغلاق">×</button></div><div class="sloom-scorebat-video"></div><a class="sloom-scorebat-source" target="_blank" rel="noopener noreferrer">فتح الفيديو في ScoreBat</a></div>';
 modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
 modal.querySelector('.sloom-scorebat-close').addEventListener('click',closeModal);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
 document.body.appendChild(modal);return modal;
}
function closeModal(){const modal=document.getElementById('sloomScorebatMatchModal');if(!modal)return;modal.hidden=true;modal.querySelector('.sloom-scorebat-video').replaceChildren()}
function openModal(item){
 const src=embedUrl(item);if(!src)return;
 const modal=ensureModal(),frame=document.createElement('iframe');
 frame.src=src;frame.title='ScoreBat match highlights';frame.allow='autoplay; fullscreen; picture-in-picture';frame.allowFullscreen=true;frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';
 modal.querySelector('.sloom-scorebat-video').replaceChildren(frame);
 const link=modal.querySelector('.sloom-scorebat-source');link.href=item.source_url||'https://www.scorebat.com/';modal.hidden=false;
}
function decorate(root=document){
 root.querySelectorAll('.sloom-match-card').forEach(card=>{
  if(card.dataset.scorebatChecked==='1')return;
  const info=card.__sloomMatchInfo;if(!info?.match)return;
  card.dataset.scorebatChecked='1';
  const item=findHighlight(info.match),src=embedUrl(item);if(!item||!src)return;
  const footer=card.querySelector('.sloom-match-footer');if(!footer)return;
  const button=document.createElement('button');button.type='button';button.className='sloom-scorebat-watch';button.textContent='▶ شاهد الملخص';
  button.setAttribute('aria-label','شاهد ملخص المباراة من ScoreBat');
  button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();openModal(item)});
  footer.insertBefore(button,footer.firstChild);
 });
}
async function init(){
 try{const response=await fetch(DATA_URL,{cache:'no-store'});if(!response.ok)throw new Error('ScoreBat feed unavailable');const data=await response.json();highlights=Array.isArray(data.response)?data.response:[];loaded=true;decorate();observer=new MutationObserver(()=>decorate());observer.observe(document.getElementById('leagues')||document.body,{childList:true,subtree:true});}
 catch(error){console.warn('[SLOOM ScoreBat cards]',error)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();