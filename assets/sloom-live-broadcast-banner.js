/* SLOOM 365 SPORT — show a live broadcast notice only when match data names a broadcaster. */
(()=>{'use strict';
 const DATA='./data.json', SOURCES='./data/sloom-live-sources.json';
 const safeHttps=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null}catch(_){return null}};
 const text=value=>String(value??'').trim();
 const flatten=data=>Object.values(data?.leagues||{}).flatMap(league=>(Array.isArray(league?.matches)?league.matches:[]).map(match=>({...match,leagueName:league.name||''})));
 let banner=null,lastKey='';
 function ensure(){
  if(banner)return banner;
  banner=document.createElement('aside');banner.className='sloom-live-broadcast-banner';banner.hidden=true;
  banner.setAttribute('aria-live','polite');banner.setAttribute('aria-label','معلومات ناقل المباراة المباشرة');
  const matchArea=document.querySelector('.sloom-main-match-area');
  if(matchArea){const heading=matchArea.querySelector('.section-head');if(heading)heading.insertAdjacentElement('afterend',banner);else matchArea.prepend(banner);}
  else document.body.appendChild(banner);return banner;
 }
 async function refresh(){
  try{
   const [dataResponse,sourceResponse]=await Promise.all([
    fetch(DATA+'?broadcast='+Date.now(),{cache:'no-store'}),
    fetch(SOURCES+'?broadcast='+Date.now(),{cache:'no-store'}).catch(()=>null)
   ]);
   if(!dataResponse.ok)throw new Error('match data unavailable');
   const data=await dataResponse.json();
   const sourceData=sourceResponse?.ok?await sourceResponse.json():{matches:[]};
   const active=flatten(data).filter(match=>(match.status==='in'||match.status==='live')&&text(match.broadcast));
   const match=active.sort((a,b)=>Date.parse(a.date||a.time||0)-Date.parse(b.date||b.time||0))[0];
   const root=ensure();
   if(!match){root.hidden=true;lastKey='';return;}
   const entry=(Array.isArray(sourceData.matches)?sourceData.matches:[]).find(item=>text(item.matchId)===text(match.id));
   const link=(Array.isArray(entry?.externalLinks)?entry.externalLinks:[]).find(item=>item?.authorized===true&&safeHttps(item.url));
   const broadcaster=text(match.broadcast);
   const channel=text(match.broadcast_regions?.find(region=>text(region.name)===broadcaster)?.name||broadcaster);
   const key=[match.id,broadcaster,link?.url||''].join('|');
   if(key===lastKey)return;
   lastKey=key;root.replaceChildren();
   const pulse=document.createElement('span');pulse.className='sloom-live-broadcast-pulse';pulse.textContent='●';
   const copy=document.createElement('span');copy.className='sloom-live-broadcast-copy';
   const title=document.createElement('b');title.textContent='بث مباشر الآن';
   const detail=document.createElement('small');detail.textContent=(match.home?.name||'الفريق الأول')+' × '+(match.away?.name||'الفريق الثاني')+' — الناقل المسجل: '+channel+' (قد يختلف حسب بلدك)';
   copy.append(title,detail);root.append(pulse,copy);
   if(link){
    const action=document.createElement('a');action.href=safeHttps(link.url);action.target='_blank';action.rel='noopener noreferrer';action.textContent='فتح الناقل الرسمي ↗';root.appendChild(action);
   }else{
    const note=document.createElement('small');note.className='sloom-live-broadcast-note';note.textContent='تفاصيل الناقل';root.appendChild(note);
   }
   root.hidden=false;
  }catch(_){if(banner)banner.hidden=true}
 }
 const style=document.createElement('style');
 style.textContent='.sloom-live-broadcast-banner[hidden]{display:none!important}.sloom-live-broadcast-banner{position:fixed;z-index:9989;left:10px;right:10px;bottom:calc(72px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:9px;max-width:720px;margin-inline:auto;padding:9px 11px;border:1px solid #d6ad55;border-radius:13px;background:linear-gradient(110deg,#291a38f5,#120d1cf7);box-shadow:0 7px 24px #0009;color:#fff;font-family:Cairo,Arial,sans-serif}.sloom-live-broadcast-pulse{color:#ff526b;font-size:15px;animation:sloom-live-pulse 1.2s infinite}.sloom-live-broadcast-copy{display:grid;gap:2px;min-width:0;flex:1}.sloom-live-broadcast-copy b{font-size:12px;color:#ffe1a0}.sloom-live-broadcast-copy small{font-size:9px;line-height:1.6;color:#e3d7eb}.sloom-live-broadcast-banner>a{flex:0 0 auto;padding:7px 9px;border:1px solid #b68b43;border-radius:9px;background:#332342;color:#ffe5a8;text-decoration:none;font-size:10px;font-weight:900}.sloom-live-broadcast-note{font-size:9px;color:#d6c5e2;white-space:nowrap}@keyframes sloom-live-pulse{50%{opacity:.35}}@media(min-width:760px){.sloom-live-broadcast-banner{bottom:14px}}@media(max-width:390px){.sloom-live-broadcast-banner{left:6px;right:6px;padding:8px;gap:6px}.sloom-live-broadcast-copy small{font-size:8px}.sloom-live-broadcast-banner>a{font-size:9px;padding:6px}}@media(prefers-reduced-motion:reduce){.sloom-live-broadcast-pulse{animation:none}}';
 document.head.appendChild(style);
 const start=()=>{refresh();window.setInterval(refresh,30000)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();