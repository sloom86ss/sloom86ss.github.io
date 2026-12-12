/* SLOOM 365 SPORT — horizontal league shortcut rail inspired by supplied reference */
(()=>{'use strict';
const init=()=>{
 const matches=document.querySelector('.sloom-main-match-area');
 const leagues=document.getElementById('leagues');
 if(!matches||!leagues||document.getElementById('sloomFootbleuLeagues'))return;
 const rail=document.createElement('nav');rail.id='sloomFootbleuLeagues';rail.setAttribute('aria-label','أبرز الدوريات');
 const refresh=()=>{
  const groups=[...leagues.querySelectorAll('.league')];
  const seen=new Set();const items=[];
  groups.forEach((group,index)=>{
   const heading=group.querySelector('h2,h3,.league-title,strong');
   const title=(heading?.textContent||group.getAttribute('data-league')||'بطولة كرة القدم').trim();
   const key=title.toLocaleLowerCase('ar');
   if(seen.has(key))return;seen.add(key);
   const logo=group.querySelector('img');
   items.push({title,logo:logo?.getAttribute('src')||'',group});
  });
  if(!items.length)return;
  rail.replaceChildren(...items.slice(0,18).map(item=>{
   const button=document.createElement('button');button.type='button';button.title=item.title;
   if(item.logo){const img=document.createElement('img');img.src=item.logo;img.alt='';img.loading='lazy';button.append(img)}
   else{const mark=document.createElement('span');mark.className='league-mark';mark.textContent='🏆';button.append(mark)}
   const label=document.createElement('span');label.textContent=item.title;button.append(label);
   button.addEventListener('click',()=>{item.group.scrollIntoView({behavior:'smooth',block:'start'});});
   return button;
  }));
 };
 matches.insertBefore(rail,matches.querySelector('.section-head')?.nextSibling||matches.firstChild);
 const observer=new MutationObserver(refresh);observer.observe(leagues,{childList:true,subtree:true});
 refresh();setTimeout(refresh,1200);setTimeout(refresh,3500);
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();