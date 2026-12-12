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
  items.forEach((item,i)=>{const a=document.createElement('a');a.href=item.href;a.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';if(i===0)a.classList.add('is-active');a.addEventListener('click',()=>{nav.querySelectorAll('a').forEach(x=>x.classList.remove('is-active'));a.classList.add('is-active');});nav.appendChild(a);});
  document.body.appendChild(nav);
 }
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();