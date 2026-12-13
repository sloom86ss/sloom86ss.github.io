/* SLOOM 365 SPORT — black-and-gold navigation and private utility panels. */
(()=>{'use strict';
const init=()=>{
 const toggle=document.getElementById('sloomMenuToggle'),menu=document.getElementById('sloomMainMenu');
 const closeMenu=()=>{if(menu&&toggle){menu.classList.remove('is-open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','فتح القائمة')}};
 if(toggle&&menu&&!toggle.dataset.referenceBound){
  toggle.dataset.referenceBound='1';
  const setOpen=open=>{menu.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'إغلاق القائمة':'فتح القائمة');};
  toggle.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();setOpen(!menu.classList.contains('is-open'));});
  menu.addEventListener('click',e=>{
   const link=e.target.closest('a');if(!link)return;
   const panel=link.dataset.sloomPanel||'';
   if(panel)document.body.dataset.sloomUtilityPanel=panel;
   else delete document.body.dataset.sloomUtilityPanel;
   closeMenu();
  });
  document.addEventListener('click',e=>{if(menu.classList.contains('is-open')&&!menu.contains(e.target)&&!toggle.contains(e.target))closeMenu();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
 }
 if(menu){
  const addLink=(href,label,panel)=>{
   if(menu.querySelector('a[href="'+href+'"]'))return;
   const a=document.createElement('a');a.href=href;a.textContent=label;
   if(panel)a.dataset.sloomPanel=panel;
   menu.appendChild(a);
  };
  const matchLink=menu.querySelector('a[href="#matches"]');if(matchLink)matchLink.textContent='📋 تفاصيل المباريات';else addLink('#matches','📋 تفاصيل المباريات','');
  addLink('#sloomMatchAlerts','🔔 إشعارات المباريات','alerts');
  addLink('#sloomLivePriority','🔴 المباريات المباشرة','match-details');
 }
 if(!document.querySelector('.sloom-reference-bottom-nav')){
  const nav=document.createElement('nav');nav.className='sloom-reference-bottom-nav';nav.setAttribute('aria-label','التنقل الرئيسي');
  const items=[
   {label:'الرئيسية',icon:'⌂',href:'#home'},
   {label:'المباريات',icon:'⚽',href:'#matches'},
   {label:'الأخبار',icon:'📰',href:'#news'}
  ];
  const activate=href=>{nav.querySelectorAll('a').forEach(a=>{const active=a.getAttribute('href')===href;a.classList.toggle('is-active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})};
  items.forEach((item,i)=>{
   const a=document.createElement('a');a.href=item.href;
   a.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';
   if(i===0){a.classList.add('is-active');a.setAttribute('aria-current','page')}
   a.addEventListener('click',()=>{activate(item.href);delete document.body.dataset.sloomUtilityPanel;closeMenu();});
   nav.appendChild(a);
  });
  window.addEventListener('hashchange',()=>{const href=items.find(item=>item.href===location.hash)?.href;if(href)activate(href)});
  const sections=items.map(item=>({item,el:document.querySelector(item.href)})).filter(x=>x.el);
  if('IntersectionObserver'in window&&sections.length){
   const observer=new IntersectionObserver(entries=>{
    const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
    if(visible){const match=sections.find(x=>x.el===visible.target);if(match)activate(match.item.href)}
   },{rootMargin:'-18% 0px -62% 0px',threshold:[0,.15,.35,.6]});
   sections.forEach(x=>observer.observe(x.el));
  }
  document.body.appendChild(nav);
 }
 if(toggle&&!toggle.querySelector('.sloom-menu-alert-dot')){
  const dot=document.createElement('span');dot.className='sloom-menu-alert-dot';dot.hidden=true;dot.setAttribute('aria-label','إشعارات جديدة');toggle.appendChild(dot);
 }
 const list=document.getElementById('sloomMatchAlertsList');
 const dot=toggle?.querySelector('.sloom-menu-alert-dot');
 const syncDot=()=>{
  if(!dot||!list)return;
  const hasAlerts=!!list.querySelector('.sloom-match-alert');
  const opened=document.body.dataset.sloomUtilityPanel==='alerts';
  dot.hidden=!hasAlerts||opened;
 };
 if(list&&dot){new MutationObserver(syncDot).observe(list,{childList:true,subtree:true,characterData:true});syncDot();}
 const alertsLink=menu?.querySelector('a[data-sloom-panel="alerts"]');
 alertsLink?.addEventListener('click',()=>{if(dot)dot.hidden=true;});
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();