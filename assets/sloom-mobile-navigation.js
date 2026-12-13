/* SLOOM 365 SPORT — five reference-style bottom destinations. */
(()=>{'use strict';const init=()=>{
 if(document.querySelector('.sloom-mobile-bottom-nav'))return;
 const nav=document.createElement('nav');nav.className='sloom-mobile-bottom-nav';nav.setAttribute('aria-label','التنقل الرئيسي');
 const items=[
  {label:'المباريات',icon:'⚽',href:'#matches'},
  {label:'الأخبار',icon:'📰',href:'#news'},
  {label:'فريقي',icon:'★',href:'#teamsDirectory'},
  {label:'التنبيهات',icon:'🔔',href:'#sloom-header-notify'},
  {label:'المزيد',icon:'☰',href:'#standingsTables'}
 ];
 items.forEach((item,i)=>{const a=document.createElement('a');a.href=item.href;a.innerHTML='<span class="nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span>';if(i===0)a.classList.add('is-active');if(item.href==='#sloom-header-notify')a.addEventListener('click',e=>{e.preventDefault();document.getElementById('enableNotifications')?.click();});nav.appendChild(a)});
 document.body.appendChild(nav);
};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();