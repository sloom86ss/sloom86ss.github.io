/* SLOOM KORA 365 — internal live-match page.
   Only curated, explicitly authorized embeddable sources are displayed.
   Configure sources in data/sloom-live-sources.json after rights are verified. */
(function(){
  'use strict';
  const CONFIG_URL='./data/sloom-live-sources.json';
  let configPromise=null,overlay=null,activeFrame=null;
  const text=(value)=>String(value??'');
  const safeHttps=(value)=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null;}catch(_){return null;}};
  const matchKey=(info)=>text(info?.match?.id||'').trim();
  function loadConfig(){
    if(!configPromise)configPromise=fetch(CONFIG_URL,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('config unavailable');return r.json();}).catch(()=>({matches:[]}));
    return configPromise;
  }
  function ensureOverlay(){
    if(overlay)return overlay;
    overlay=document.createElement('section');overlay.id='sloomLiveMatchPage';overlay.className='sloom-live-page';overlay.hidden=true;
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','مشاهدة المباراة مباشرة');
    overlay.innerHTML='<div class="sloom-live-page__inner" dir="rtl"><header class="sloom-live-page__header"><button type="button" class="sloom-live-page__back">← العودة</button><div><b>سلوم كورة 365</b><small>مشاهدة المباراة</small></div><span class="sloom-live-page__live">● مباشر</span></header><div class="sloom-live-page__teams"><div class="sloom-live-page__team sloom-live-page__home"><span class="team-logo"></span><b class="team-name">الفريق الأول</b></div><div class="sloom-live-page__score">— : —</div><div class="sloom-live-page__team sloom-live-page__away"><span class="team-logo"></span><b class="team-name">الفريق الثاني</b></div></div><div class="sloom-live-page__competition"></div><div class="sloom-live-page__player" aria-live="polite"><div class="sloom-live-page__empty"><b>مصادر المشاهدة</b><span>جارٍ تحميل المصادر…</span></div></div><div class="sloom-live-page__servers"><h3>سيرفرات المشاهدة المتاحة</h3><div class="sloom-live-page__server-list"></div></div><p class="sloom-live-page__notice">تظهر هنا فقط مصادر البث التي تم التحقق من السماح بتضمينها داخل الموقع. توفر البث يختلف حسب المباراة والدولة.</p><button type="button" class="sloom-live-page__highlights">العودة إلى شاشة الملخصات</button></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('.sloom-live-page__back').addEventListener('click',closePage);
    overlay.querySelector('.sloom-live-page__highlights').addEventListener('click',closePage);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden)closePage();});
    return overlay;
  }
  function setTeam(node,team){
    const logo=safeHttps(team?.logo),box=node.querySelector('.team-logo');box.replaceChildren();
    if(logo){const img=document.createElement('img');img.src=logo;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();box.appendChild(img);}
    node.querySelector('.team-name').textContent=text(team?.name||'الفريق');
  }
  function stopPlayer(){
    if(activeFrame){activeFrame.src='about:blank';activeFrame.remove();activeFrame=null;}
    const player=overlay?.querySelector('.sloom-live-page__player');
    if(player)player.innerHTML='<div class="sloom-live-page__empty"><b>اختر سيرفر المشاهدة</b><span>سيظهر البث هنا عند اختيار مصدر مصرح به.</span></div>';
  }
  function closePage(){
    if(!overlay||overlay.hidden)return;
    stopPlayer();overlay.hidden=true;document.body.classList.remove('sloom-live-page-open');document.body.style.overflow='';
  }
  function playSource(source){
    const url=safeHttps(source?.embedUrl);
    if(source?.authorized!==true||source?.embeddable!==true||!url)return;
    stopPlayer();
    const player=overlay.querySelector('.sloom-live-page__player');player.replaceChildren();
    const frame=document.createElement('iframe');frame.src=url;frame.title=text(source.label||'بث المباراة');
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.loading='lazy';
    frame.referrerPolicy='strict-origin-when-cross-origin';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-forms');
    player.appendChild(frame);activeFrame=frame;
    overlay.querySelectorAll('.sloom-live-page__server').forEach(button=>button.classList.toggle('active',button.dataset.sourceId===text(source.id)));
  }
  async function open(info){
    const root=ensureOverlay(),g=info?.match||{},home=g.home||{},away=g.away||{};
    stopPlayer();setTeam(root.querySelector('.sloom-live-page__home'),home);setTeam(root.querySelector('.sloom-live-page__away'),away);
    root.querySelector('.sloom-live-page__score').textContent=text(home.score??'—')+' : '+text(away.score??'—');
    root.querySelector('.sloom-live-page__competition').textContent=text(info?.league||'مباراة مباشرة');
    root.hidden=false;document.body.classList.add('sloom-live-page-open');document.body.style.overflow='hidden';
    const list=root.querySelector('.sloom-live-page__server-list');list.replaceChildren();
    root.querySelector('.sloom-live-page__player').innerHTML='<div class="sloom-live-page__empty"><b>جارٍ فحص المصادر</b><span>نعرض فقط الروابط المصرح بتضمينها.</span></div>';
    const config=await loadConfig();if(root.hidden)return;
    const id=matchKey(info),entry=(Array.isArray(config.matches)?config.matches:[]).find(item=>text(item.matchId)===id);
    const sources=(entry&&Array.isArray(entry.sources)?entry.sources:[]).filter(s=>s&&s.authorized===true&&s.embeddable===true&&safeHttps(s.embedUrl));
    if(!sources.length){
      root.querySelector('.sloom-live-page__player').innerHTML='<div class="sloom-live-page__empty"><b>لا يتوفر بث مدمج موثّق لهذه المباراة حالياً</b><span>لم نضف أي سيرفر غير متحقق من حقوقه. يمكنك العودة إلى شاشة الملخصات ومتابعة تفاصيل المباراة.</span></div>';
      list.innerHTML='<div class="sloom-live-page__no-servers">لا توجد سيرفرات مصرح بها لهذه المباراة حالياً.</div>';return;
    }
    sources.forEach((source,index)=>{
      const button=document.createElement('button');button.type='button';button.className='sloom-live-page__server';button.dataset.sourceId=text(source.id||index);
      button.appendChild(document.createTextNode(text(source.label||('السيرفر '+(index+1)))));
      const meta=[source.quality,...(Array.isArray(source.languages)?source.languages:[])].filter(Boolean).join(' · ');
      if(meta){const small=document.createElement('small');small.textContent=meta;button.appendChild(small);}
      button.addEventListener('click',()=>playSource(source));list.appendChild(button);
    });
    root.querySelector('.sloom-live-page__player').innerHTML='<div class="sloom-live-page__empty"><b>اختر سيرفر المشاهدة</b><span>اختر أحد المصادر المصرح بها لبدء التشغيل.</span></div>';
  }
  window.openSloomLiveMatchPage=open;window.closeSloomLiveMatchPage=closePage;
})();