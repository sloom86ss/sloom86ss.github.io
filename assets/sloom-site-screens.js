/* SLOOM 365 SPORT — stable navigation recovery.
   Keep the original page sections in the document: do not move them into
   hidden screen wrappers. Native anchors remain usable if any enhancement fails. */
(()=>{'use strict';
 const init=()=>{
  const menu=document.getElementById('sloomMenuToggle');
  const panel=document.getElementById('sloomMainMenu');
  const closeMenu=()=>{
   if(!panel||!menu)return;
   panel.classList.remove('is-open');
   menu.setAttribute('aria-expanded','false');
  };
  menu?.addEventListener('click',()=>{
   const open=panel?.classList.toggle('is-open')||false;
   menu.setAttribute('aria-expanded',String(open));
  });
  document.querySelectorAll('.sloom-header-nav a,.sloom-mobile-bottom-nav a,.sloom-category-strip a,.sloom-quick-grid a').forEach(link=>{
   link.addEventListener('click',()=>{
    closeMenu();
    const href=link.getAttribute('href');
    if(!href||href.charAt(0)!=='#')return;
    document.querySelectorAll('.sloom-header-nav a,.sloom-mobile-bottom-nav a').forEach(item=>{
     item.classList.toggle('is-active',item.getAttribute('href')===href);
     item.classList.toggle('active',item.getAttribute('href')===href);
    });
   });
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
  document.addEventListener('click',event=>{
   if(!panel||!menu||!panel.classList.contains('is-open'))return;
   if(!panel.contains(event.target)&&!menu.contains(event.target))closeMenu();
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
 else init();
})();