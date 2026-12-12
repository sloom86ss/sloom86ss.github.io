/* SLOOM 365 SPORT — navigation aligned to the supplied FOOTBLEU reference frames. */
(()=>{'use strict';
const init=()=>{
 const toggle=document.getElementById('sloomMenuToggle'),menu=document.getElementById('sloomMainMenu');
 if(toggle&&menu&&!toggle.dataset.referenceBound){
  toggle.dataset.referenceBound='1';
  const setOpen=open=>{menu.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'إغلاق القائمة':'فتح القائمة');};
  toggle.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();setOpen(!menu.classList.contains('is-open'));});
  menu.addEventListener('click',e=>{if(e.target.closest('a'))setOpen(false);});
  document.addEventListener('click',e=>{if(menu.classList.contains('is-open')&&!menu.contains(e.target)&&!toggle.contains(e.target))setOpen(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setOpen(false);});
 }
 if(!document.querySelector('.sloom-reference-bottom-nav')){
  const nav=document.createElement('nav');nav.className='sloom-reference-bottom-nav';nav.setAttribute('aria-label','التنقل الرئيسي');
  const items=[
   {label:'إشعارات',icon:'♧',href:'#sloomNewsFeed'},
   {label:'مسابقات',icon:'🏆',href:'#standingsTables'},
   {label:'اليوم',icon:'⚡',href:'#matches'},
   {label:'مباشر',icon:'◎',href:'#liveBoard'},
   {label:'الرئيسية',icon:'⌂',href:'#home'}
  ];
  const activate=href=>{nav.querySelectorAll('a').forEach(a=>{const active=a.getAttribute('href')===href;a.classList.toggle('is-active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})};
  items.forEach((item,i)=>{const a=document.createElement('a');a.href=item.href;a.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';if(i===0){a.classList.add('is-active');a.setAttribute('aria-current','page')}a.addEventListener('click',()=>activate(item.href));nav.appendChild(a);});
  window.addEventListener('hashchange',()=>{const href=items.find(item=>item.href===location.hash)?.href;if(href)activate(href)});
  const sections=items.map(item=>({item,el:document.querySelector(item.href)})).filter(x=>x.el);
  if('IntersectionObserver'in window&&sections.length){const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(visible){const match=sections.find(x=>x.el===visible.target);if(match)activate(match.item.href)}},{rootMargin:'-18% 0px -62% 0px',threshold:[0,.15,.35,.6]});sections.forEach(x=>observer.observe(x.el))}
  document.body.appendChild(nav);
 }
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();