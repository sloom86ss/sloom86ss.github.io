/* SLOOM365SPORT — home layout and fresh headline ticker */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const move=(node,after)=>{if(node&&after&&node!==after)after.insertAdjacentElement('afterend',node)};
function arrange(){
 const header=document.querySelector('.sloom-header-top'),screen=$('sloom-video-screen'),ticker=$('newsTicker'),matches=document.querySelector('.sloom-main-match-area'),soon=$('liveBoard');
 if(header&&screen)move(screen,header);
 if(screen&&ticker)move(ticker,screen);
 if(ticker&&matches)move(matches,ticker);
 if(matches&&soon)move(soon,matches);
 const nav=document.getElementById('sloomMainMenu');
 if(nav&&!nav.querySelector('a[href="./ai.html"]')){const ai=document.createElement('a');ai.href='./ai.html';ai.textContent='سلوم AI';nav.appendChild(ai)}
 if(!document.getElementById('sloom-stadium-fab')){const fab=document.createElement('button');fab.id='sloom-stadium-fab';fab.className='sloom-stadium-fab';fab.type='button';fab.textContent='🏟️ ملعب SLOOM SPORT';fab.setAttribute('aria-label','العودة إلى أعلى ملعب سلوم سبورت');fab.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));document.body.appendChild(fab)}

 nav?.querySelectorAll('a[href="#news"]').forEach(a=>a.href='./news.html');
 document.querySelectorAll('a[href="#news"]').forEach(a=>a.href='./news.html');
 const oldTitle=document.querySelector('.sloom-header-top .brand h1');if(oldTitle)oldTitle.textContent='سلوم سبورت';
 const oldSub=document.querySelector('.sloom-header-top .brand small');if(oldSub)oldSub.textContent='SLOOM365SPORT';
 const tickerLabel=ticker?.querySelector('.ticker-label');if(tickerLabel)tickerLabel.textContent='أخبار الكرة';
}
function safeUrl(value){try{const u=new URL(value,location.href);return u.protocol==='https:'?u.href:''}catch(_){return''}}
function freshItems(data){const now=Date.now(),all=Array.isArray(data.news_sources)?data.news_sources:[];const unique=new Map();all.forEach(item=>{const t=Date.parse(item.published||'');const link=safeUrl(item.link);if(!link||!item.headline||!Number.isFinite(t)||now-t<0||now-t>12*60*60*1000)return;if(!unique.has(link))unique.set(link,item)});return [...unique.values()].sort((a,b)=>Date.parse(b.published)-Date.parse(a.published))}
async function renderTicker(){
 const track=$('tickerTrack');if(!track)return;
 try{const r=await fetch('./data.json?sloom-news-ticker='+Date.now(),{cache:'no-store'});if(!r.ok)return;const data=await r.json();const items=freshItems(data).slice(0,18);if(!items.length)return;
 items.forEach(item=>{const link=safeUrl(item.link);if(!link||track.querySelector('[data-news-url="'+CSS.escape(link)+'"]'))return;const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.dataset.newsUrl=link;a.textContent=(item.headline||'').trim();a.title=(item.source||'مصدر الخبر')+' · '+new Date(item.published).toLocaleString('ar-OM');track.appendChild(a)});
 if(track.children.length>1){[...track.children].forEach(n=>track.appendChild(n.cloneNode(true)));track.classList.add('ticker-loop-ready')}
 }catch(_){}
}
function init(){arrange();renderTicker();if('MutationObserver'in window){const target=$('tickerTrack');if(target){new MutationObserver(()=>{if(!target.children.length)renderTicker()}).observe(target,{childList:true})}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();