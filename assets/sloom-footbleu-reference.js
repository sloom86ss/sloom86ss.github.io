/* SLOOM 365 SPORT — reference-style league and club logo rails + compact actions */
(()=>{'use strict';
const init=()=>{
 const area=document.querySelector('.sloom-main-match-area');
 const leagues=document.getElementById('leagues');
 if(!area||!leagues||document.getElementById('sloomFootbleuToolbar'))return;
 const toolbar=document.createElement('div');toolbar.id='sloomFootbleuToolbar';
 const leagueRail=document.createElement('nav');leagueRail.id='sloomFootbleuLeagues';leagueRail.setAttribute('aria-label','الدوريات');
 const clubRail=document.createElement('nav');clubRail.id='sloomFootbleuClubs';clubRail.setAttribute('aria-label','الأندية');
 const actions=document.createElement('div');actions.id='sloomFootbleuActions';
 const install=document.createElement('button');install.type='button';install.className='sloom-rail-action';install.setAttribute('aria-label','تنزيل التطبيق');install.title='تنزيل التطبيق';install.innerHTML='<span aria-hidden="true">⇩</span>';
 const notify=document.createElement('button');notify.type='button';notify.className='sloom-rail-action';notify.setAttribute('aria-label','تفعيل تنبيهات المباريات');notify.title='تنبيهات المباريات';notify.innerHTML='<span aria-hidden="true">♧</span>';
 actions.append(install,notify);toolbar.append(leagueRail,clubRail,actions);
 area.insertBefore(toolbar,area.querySelector('.section-head')?.nextSibling||area.firstChild);
 const clickExisting=(id)=>{const el=document.getElementById(id);if(el)el.click();else if(id==='installApp'&&'serviceWorker'in navigator)alert('خيار تثبيت التطبيق سيظهر من قائمة المتصفح إذا كان الموقع مؤهلاً.');};
 install.addEventListener('click',()=>clickExisting('installApp'));
 notify.addEventListener('click',()=>clickExisting('enableNotifications'));
 const imageInfo=(img)=>({src:img.currentSrc||img.getAttribute('src')||'',name:(img.getAttribute('alt')||img.getAttribute('title')||'').trim()});
 const render=()=>{
  const groups=[...leagues.querySelectorAll('.league')];
  const leagueItems=[];const leagueSeen=new Set();
  groups.forEach(group=>{
   const heading=group.querySelector('h2,h3,.league-title,strong');
   const title=(heading?.textContent||group.getAttribute('data-league')||'بطولة كرة القدم').trim();
   const key=title.toLocaleLowerCase('ar');if(leagueSeen.has(key))return;leagueSeen.add(key);
   const img=group.querySelector('img');leagueItems.push({title,src:img?imageInfo(img).src:'',target:group});
  });
  leagueRail.replaceChildren(...leagueItems.slice(0,24).map(item=>{
   const b=document.createElement('button');b.type='button';b.title=item.title;
   if(item.src){const img=document.createElement('img');img.src=item.src;img.alt='';img.loading='lazy';b.append(img)}
   else{const mark=document.createElement('span');mark.className='league-mark';mark.textContent='🏆';b.append(mark)}
   const label=document.createElement('span');label.textContent=item.title;b.append(label);
   b.addEventListener('click',()=>item.target.scrollIntoView({behavior:'smooth',block:'start'}));return b;
  }));
  const sources=[...document.querySelectorAll('#teamsDirectory img,.teams-directory img,.team-card img,.club-card img,#leagues .match img')];
  const clubSeen=new Set(),clubItems=[];
  sources.forEach(img=>{
   const info=imageInfo(img);if(!info.src||clubSeen.has(info.src))return;
   const target=img.closest('.team-card,.club-card,.match,.match-card,.match-item')||img.parentElement;
   const name=info.name||img.closest('[data-team]')?.getAttribute('data-team')||target?.textContent?.trim().slice(0,55)||'النادي';
   clubSeen.add(info.src);clubItems.push({src:info.src,name,target});
  });
  clubRail.replaceChildren(...clubItems.slice(0,40).map(item=>{
   const b=document.createElement('button');b.type='button';b.title=item.name;
   const img=document.createElement('img');img.src=item.src;img.alt=item.name;img.loading='lazy';b.append(img);
   const label=document.createElement('span');label.textContent=item.name;b.append(label);
   b.addEventListener('click',()=>item.target?.scrollIntoView({behavior:'smooth',block:'center'}));return b;
  }));
  clubRail.hidden=!clubItems.length;
 };
 const observer=new MutationObserver(render);observer.observe(leagues,{childList:true,subtree:true});
 const directory=document.getElementById('teamsDirectory');if(directory)observer.observe(directory,{childList:true,subtree:true});
 render();[800,1800,3500].forEach(ms=>setTimeout(render,ms));
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();