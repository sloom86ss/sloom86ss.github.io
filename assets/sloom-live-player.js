/* SLOOM 365 SPORT — internal live-match page.
   Only curated, explicitly authorized sources are displayed.
   Configure sources in data/sloom-live-sources.json after rights are verified. */
(function(){
  'use strict';
  const CONFIG_URL='./data/sloom-live-sources.json';
  const BROADCASTERS_URL='./data/sloom-broadcasters.json';
  let configPromise=null,overlay=null,activeFrame=null,externalWindowTimer=null,currentMatchInfo=null;
  let openSequence=0,previousBodyOverflow=null;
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
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','صفحة المباراة وخيارات المشاهدة والناقلين الرسميين');
    overlay.innerHTML='<div class="sloom-live-page__inner" dir="rtl"><header class="sloom-live-page__header"><button type="button" class="sloom-live-page__back">← العودة</button><div><b>سلوم 365 سبورت</b><small>مشاهدة المباراة</small></div><span class="sloom-live-page__live">● مباشر</span></header><div class="sloom-live-page__teams" dir="ltr"><div class="sloom-live-page__team sloom-live-page__home" data-side="home"><small class="sloom-live-page__side">المضيف</small><span class="team-logo"></span><b class="team-name">الفريق الأول</b></div><div class="sloom-live-page__score" dir="ltr" aria-label="نتيجة المضيف ثم الضيف">— : —</div><div class="sloom-live-page__team sloom-live-page__away" data-side="away"><small class="sloom-live-page__side">الضيف</small><span class="team-logo"></span><b class="team-name">الفريق الثاني</b></div></div><div class="sloom-live-page__competition"></div><div class="sloom-live-page__match-meta" aria-live="polite"></div><section class="sloom-live-page__facts" aria-label="معلومات المباراة"><div class="sloom-live-page__venue"><span>الملعب</span><b>غير متوفر</b></div></section><section class="sloom-live-page__events" aria-live="polite"><h3>أحداث المباراة</h3><ol class="sloom-live-page__event-list"><li class="is-empty">لا تتوفر أحداث مسجلة لهذه المباراة حالياً.</li></ol></section><section class="sloom-live-page__statistics"><h3>إحصائيات المباراة</h3><div class="sloom-live-page__statistics-list"><p class="is-empty">الإحصائيات غير متوفرة حالياً.</p></div></section><section class="sloom-live-page__lineups"><h3>التشكيلات</h3><div class="sloom-live-page__lineups-grid"><div><b>الفريق الأول</b><ul class="home-lineup"><li class="is-empty">التشكيلة غير متوفرة.</li></ul></div><div><b>الفريق الثاني</b><ul class="away-lineup"><li class="is-empty">التشكيلة غير متوفرة.</li></ul></div></div></section><div class="sloom-live-page__broadcast" hidden></div><section class="sloom-live-page__directory"><h3>دليل الناقلين الرسميين حسب البلد والبطولة</h3><div class="sloom-live-page__directory-filters"><label>بلد أو منطقة المشاهدة<select class="sloom-live-page__country"><option value="">اختر البلد أو المنطقة</option></select></label><label>البطولة<select class="sloom-live-page__competition-select"><option value="">اختر البطولة</option></select></label></div><div class="sloom-live-page__directory-results"><p>اختر البلد والبطولة لعرض الناقلين الرسميين.</p></div><small class="sloom-live-page__directory-date"></small></section><section class="sloom-live-page__free-platforms"><h3>منصات رسمية مجانية — مباريات مختارة</h3><p>هذه منصات رسمية تعرض بعض المباريات مجاناً فقط. ليست كل مباراة متاحة، وقد تختلف المشاهدة حسب البلد والحقوق. تحقق من صفحة الحدث قبل الموعد.</p><div class="sloom-live-page__free-platform-list"><span>جارٍ تحميل المنصات الرسمية…</span></div></section><section class="sloom-live-page__external"><button type="button" class="sloom-live-page__external-trigger" aria-expanded="false">مواقع مشاهدة خارجية <span>☰</span></button><p class="sloom-live-page__external-countdown" aria-live="polite">تظهر روابط المشاهدة قبل موعد المباراة بـ30 دقيقة.</p><div class="sloom-live-page__external-panel" hidden><button type="button" class="sloom-live-page__external-close" aria-label="إغلاق">×</button><h3>روابط المباراة الخارجية</h3><div class="sloom-live-page__match-external-list"><span>تظهر روابط المباراة المعتمدة هنا عند توفرها.</span></div><h3>أدلة ومنصات عامة</h3><p>تفتح هذه الروابط خارج سلوم 365 سبورت. لا نستضيف البث ولا نضمن توفر كل مباراة. تحقق من حقوق المشاهدة في بلدك، ولا تثبّت ملفات APK من مصادر غير موثوقة.</p><a href="https://www.dazn.com/fifaplus" target="_blank" rel="noopener noreferrer"><b>FIFA+ على DAZN</b><span>مباريات مجانية مختارة حسب البلد والحقوق</span><small>فتح الموقع الرسمي ↗</small></a><a href="https://www.uefa.tv/" target="_blank" rel="noopener noreferrer"><b>UEFA.tv</b><span>محتوى ومباريات مختارة؛ بعض المحتوى مقيد جغرافياً</span><small>فتح الموقع الرسمي ↗</small></a><a href="https://www.football4free.com/en/" target="_blank" rel="noopener noreferrer"><b>Football4Free</b><span>دليل لاكتشاف خيارات المشاهدة؛ تحقق من الناقل الرسمي لكل مباراة</span><small>فتح الدليل الخارجي ↗</small></a><a href="https://www.uefa.com/uefachampionsleague/news/0253-0d82037aaedd-f371c464f919-1000--where-to-watch-the-uefa-champions-league-tv-broadcast-partne/" target="_blank" rel="noopener noreferrer"><b>دليل ناقلي UEFA</b><span>اعرف الناقل الرسمي حسب الدولة والبطولة</span><small>فتح دليل الحقوق ↗</small></a></div></section><div class="sloom-live-page__player" aria-live="polite"><div class="sloom-live-page__empty"><b>مصادر المشاهدة</b><span>جارٍ تحميل المصادر…</span></div></div><div class="sloom-live-page__servers"><h3>خيارات المشاهدة المتاحة</h3><div class="sloom-live-page__server-list"></div></div><p class="sloom-live-page__notice">تظهر هنا فقط مصادر البث التي تم التحقق من حقوقها. قد يفتح الناقل الرسمي خارج الموقع إذا لم يسمح بالتضمين.</p><button type="button" class="sloom-live-page__highlights">العودة إلى شاشة الملخصات</button></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('.sloom-live-page__back').addEventListener('click',closePage);
    overlay.querySelector('.sloom-live-page__highlights').addEventListener('click',()=>{
      const home=currentMatchInfo?.match?.home?.name||'';
      const away=currentMatchInfo?.match?.away?.name||'';
      closePage();
      window.setTimeout(()=>{
        document.getElementById('sloom-video-screen')?.scrollIntoView({behavior:'smooth',block:'start'});
        window.sloomOpenHighlightsForMatch?.(home,away);
      },350);
    });
    const externalTrigger=overlay.querySelector('.sloom-live-page__external-trigger');
    const externalPanel=overlay.querySelector('.sloom-live-page__external-panel');
    const externalClose=overlay.querySelector('.sloom-live-page__external-close');
    externalTrigger.addEventListener('click',()=>{externalPanel.hidden=false;externalTrigger.setAttribute('aria-expanded','true');});
    externalClose.addEventListener('click',()=>{externalPanel.hidden=true;externalTrigger.setAttribute('aria-expanded','false');});

    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden)closePage();});
    return overlay;
  }
  function setTeam(node,team){
    const logo=safeHttps(team?.logo),box=node.querySelector('.team-logo');box.replaceChildren();
    if(logo){const img=document.createElement('img');img.src=logo;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();box.appendChild(img);}
    node.querySelector('.team-name').textContent=text(team?.name||'الفريق');
  }
  function renderAdvancedMatchData(root,match){
    const statsRoot=root.querySelector('.sloom-live-page__statistics-list');
    if(statsRoot){
      statsRoot.replaceChildren();
      const raw=match?.statistics??match?.stats;
      const stats=Array.isArray(raw)?raw:(raw&&typeof raw==='object'?Object.entries(raw).map(([name,value])=>({name,...(value&&typeof value==='object'?value:{home:value})})):[]);
      const valid=stats.filter(s=>s&&typeof s==='object'&&(s.name||s.label||s.displayName)&&(
        s.home!==undefined||s.away!==undefined||s.homeValue!==undefined||s.awayValue!==undefined||
        s.homeDisplay!==undefined||s.awayDisplay!==undefined||s.displayValue!==undefined
      ));
      if(!valid.length){const p=document.createElement('p');p.className='is-empty';p.textContent='الإحصائيات غير متوفرة من مصدر البيانات لهذه المباراة حالياً.';statsRoot.appendChild(p);}
      valid.forEach(stat=>{
        const home=stat.home??stat.homeValue??stat.homeDisplay??'—';
        const away=stat.away??stat.awayValue??stat.awayDisplay??'—';
        const row=document.createElement('div');row.className='sloom-live-page__stat-row';
        const values=document.createElement('div');values.className='sloom-live-page__stat-values';
        const hv=document.createElement('b');hv.textContent=text(home);
        const label=document.createElement('span');label.textContent=text(stat.name||stat.label||stat.displayName);
        const av=document.createElement('b');av.textContent=text(away);
        values.append(hv,label,av);row.appendChild(values);
        const hn=Number.parseFloat(text(home).replace('%','')),an=Number.parseFloat(text(away).replace('%',''));
        if(Number.isFinite(hn)&&Number.isFinite(an)&&hn>=0&&an>=0&&(hn+an)>0){
          const bar=document.createElement('div');bar.className='sloom-live-page__stat-bar';
          const left=document.createElement('i'),right=document.createElement('i');
          left.style.width=(hn/(hn+an)*100)+'%';right.style.width=(an/(hn+an)*100)+'%';
          bar.append(left,right);row.appendChild(bar);
        }
        statsRoot.appendChild(row);
      });
    }
    const lineups=match?.lineups;
    const homeList=root.querySelector('.sloom-live-page__lineups .home-lineup');
    const awayList=root.querySelector('.sloom-live-page__lineups .away-lineup');
    const fill=(list,items)=>{
      if(!list)return;list.replaceChildren();
      const players=Array.isArray(items)?items:(Array.isArray(items?.players)?items.players:[]);
      if(!players.length){const li=document.createElement('li');li.className='is-empty';li.textContent='التشكيلة غير متوفرة من مصدر البيانات.';list.appendChild(li);return;}
      players.forEach(player=>{
        const li=document.createElement('li');
        const shirt=text(player?.jersey||player?.shirtNumber||player?.number||'').trim();
        const name=text(player?.athlete?.displayName||player?.player?.name||player?.name||player?.displayName||'').trim();
        const position=text(player?.position?.abbreviation||player?.position?.name||player?.position||'').trim();
        li.textContent=[shirt,name,position].filter(Boolean).join(' · ')||'لا تتوفر بيانات اللاعب';
        list.appendChild(li);
      });
    };
    if(Array.isArray(lineups)){fill(homeList,lineups[0]);fill(awayList,lineups[1]);}
    else if(lineups&&typeof lineups==='object'){fill(homeList,lineups.home||lineups.homeTeam);fill(awayList,lineups.away||lineups.awayTeam);}
    else {fill(homeList,[]);fill(awayList,[]);}
    const names=root.querySelectorAll('.sloom-live-page__lineups-grid>div>b');
    if(names[0])names[0].textContent=text(match?.home?.name||'الفريق الأول');
    if(names[1])names[1].textContent=text(match?.away?.name||'الفريق الثاني');
  }
  function renderMatchDetails(root,match){
    const venue=root.querySelector('.sloom-live-page__venue b');
    if(venue)venue.textContent=text(match?.venue||'غير متوفر');
    const list=root.querySelector('.sloom-live-page__event-list');
    if(!list)return;
    list.replaceChildren();
    const events=Array.isArray(match?.events)?match.events:[];
    if(!events.length){
      const item=document.createElement('li');item.className='is-empty';
      item.textContent='لا تتوفر أحداث مسجلة من مصدر البيانات لهذه المباراة حالياً.';
      list.appendChild(item);return;
    }
    events.forEach(event=>{
      if(!event||typeof event!=='object')return;
      const item=document.createElement('li');
      const minute=text(event.minute||event.clock?.displayValue||event.time||'').trim();
      const kind=text(event.type?.text||event.type?.name||event.type||'حدث').trim();
      const detail=text(event.detail||event.text||event.description||event.athlete?.displayName||'').trim();
      const team=text(event.team?.displayName||event.team?.name||event.teamName||'').trim();
      const label=[kind,detail,team].filter(Boolean).join(' · ');
      const time=document.createElement('time');time.textContent=minute||'—';
      const content=document.createElement('span');content.textContent=label||'حدث المباراة';
      item.append(time,content);list.appendChild(item);
    });
    if(!list.children.length){const item=document.createElement('li');item.className='is-empty';item.textContent='لا تتوفر أحداث مسجلة من مصدر البيانات لهذه المباراة حالياً.';list.appendChild(item);}
  }
  function viewerTerritoryCode(){
    let zone='';
    try{zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(_){}
    const map={
      'Europe/Berlin':'DE','Europe/Vienna':'AT','Europe/Zurich':'CH',
      'Europe/London':'GB','Europe/Madrid':'ES','Europe/Rome':'IT',
      'Europe/Paris':'FR','Europe/Amsterdam':'NL','Europe/Brussels':'BE',
      'Europe/Stockholm':'SE','Europe/Oslo':'NO','Europe/Copenhagen':'DK',
      'Europe/Helsinki':'FI','Europe/Istanbul':'TR','Asia/Riyadh':'MENA',
      'Asia/Dubai':'AE','Asia/Muscat':'OM','Asia/Tbilisi':'GE','Asia/Baku':'AZ','Asia/Yerevan':'AM','Asia/Qatar':'MENA',
      'Africa/Cairo':'MENA','Africa/Casablanca':'MENA'
    };
    return map[zone]||'';
  }
  async function renderBroadcasterGuide(root,info,sequence){
    const country=root.querySelector('.sloom-live-page__country');
    const competition=root.querySelector('.sloom-live-page__competition-select');
    const results=root.querySelector('.sloom-live-page__directory-results');
    country.innerHTML='<option value="">اختر البلد أو المنطقة</option>';
    competition.innerHTML='<option value="">اختر البطولة</option>';
    results.textContent='جارٍ تحميل دليل الناقلين الرسميين…';
    try{
      const response=await fetch(BROADCASTERS_URL,{cache:'no-store'});
      if(!response.ok)throw new Error('directory unavailable');
      const data=await response.json();if(root.hidden||sequence!==openSequence)return;const entries=Array.isArray(data.entries)?data.entries:[],matchOverrides=Array.isArray(data.matchOverrides)?data.matchOverrides:[];
      const unique=(field)=>[...new Map(entries.map(x=>[x[field],x[field]])).keys()].filter(Boolean).sort((a,b)=>a.localeCompare(b,'ar'));
      unique('territory').forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;country.appendChild(option);});
      const fillCompetitions=()=>{
        const selected=competition.value;
        competition.replaceChildren();
        const first=document.createElement('option');first.value='';first.textContent='اختر البطولة';competition.appendChild(first);
        const available=unique('competition').filter(name=>entries.some(x=>x.territory===country.value&&x.competition===name));
        available.forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;competition.appendChild(option);});
        if(available.includes(selected))competition.value=selected;
      };
      const draw=()=>{
        results.replaceChildren();
        if(!country.value||!competition.value){const p=document.createElement('p');p.textContent='اختر البلد أو المنطقة ثم البطولة لعرض الناقلين الرسميين.';results.appendChild(p);return;}
        const matches=entries.filter(x=>x.territory===country.value&&x.competition===competition.value);
        if(!matches.length){const p=document.createElement('p');p.textContent='لا تتوفر لدينا بيانات موثقة لهذه المنطقة والبطولة حتى الآن.';results.appendChild(p);return;}
        const match=info?.match||{},matchId=text(match.id||''),home=text(match.home?.name||'الفريق الأول'),away=text(match.away?.name||'الفريق الثاني'),kickoff=match.date||match.time;let when='';if(kickoff){const parsed=new Date(kickoff);if(!Number.isNaN(parsed.getTime()))when=' — الموعد: '+new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',hourCycle:'h12'}).format(parsed)+' بتوقيت عُمان';}
        const rawKey=text(info?.leagueKey||'');const normalizedKey=rawKey.startsWith('soccer/')?rawKey.slice(7):rawKey;
        const exact=matchOverrides.find(x=>text(x.matchId)===matchId&&text(x.territoryCode)===text(matches[0]?.territoryCode)&&text(x.competitionKey)===normalizedKey&&text(x.status)==='verified');
        const scope=document.createElement('p');scope.className='sloom-live-page__directory-scope';scope.textContent='المباراة المحددة: '+home+' × '+away+when+'. '+(exact?'تم العثور على سجل ناقل مرتبط بهذه المباراة تحديداً في المنطقة المختارة.':'لم نعثر في دليل سلوم على تأكيد مرتبط برقم هذه المباراة تحديداً؛ المعلومات والروابط التالية تخص حقوق البطولة وجداول الناقلين عموماً. افتح الجدول الرسمي وتأكد من اسم الفريقين وموعد اللقاء قبل المشاهدة.');results.appendChild(scope);
        if(exact){const verified=document.createElement('article');verified.className='sloom-live-page__directory-card sloom-live-page__match-confirmed';const heading=document.createElement('b');heading.textContent='تأكيد خاص بهذه المباراة';verified.appendChild(heading);const provider=document.createElement('span');provider.textContent='الناقل: '+((exact.broadcasters||[]).join('، ')||'الناقل الرسمي');verified.appendChild(provider);if(exact.channel){const channel=document.createElement('small');channel.className='sloom-live-page__match-channel';channel.textContent='القناة: '+text(exact.channel);verified.appendChild(channel);}const label=document.createElement('span');label.className='sloom-live-page__availability '+(exact.freeStatus==='free-all'?'is-free':exact.freeStatus==='free-selected'?'is-selected':'is-unknown');label.textContent=exact.freeStatus==='free-all'?'مجاني رسمياً':exact.freeStatus==='free-selected'?'مجاني إذا كانت المباراة ضمن الاختيارات':'تحقق من الاشتراك والسعر';verified.appendChild(label);if(safeHttps(exact.scheduleUrl)){const a=document.createElement('a');a.href=safeHttps(exact.scheduleUrl);a.target='_blank';a.rel='noopener noreferrer';a.textContent='افتح جدول هذه المباراة لدى الناقل ↗';verified.appendChild(a);}if(safeHttps(exact.sourceUrl)){const a=document.createElement('a');a.href=safeHttps(exact.sourceUrl);a.target='_blank';a.rel='noopener noreferrer';a.textContent='مصدر التحقق ↗';verified.appendChild(a);}if(exact.verificationNote){const note=document.createElement('small');note.className='sloom-live-page__match-verification-note';note.textContent=text(exact.verificationNote);verified.appendChild(note);}const stamp=document.createElement('small');stamp.textContent='آخر تحقق: '+text(exact.verifiedAt||'غير محدد');verified.appendChild(stamp);results.appendChild(verified);}
        matches.forEach(entry=>{
          const card=document.createElement('article');card.className='sloom-live-page__directory-card';
          const title=document.createElement('b');title.textContent=(entry.broadcasters||[]).join('، ');card.appendChild(title);
          const rights=document.createElement('span');rights.textContent=entry.rights||'حقوق البث حسب الناقل';card.appendChild(rights);
          const status=document.createElement('span');status.className='sloom-live-page__availability '+(entry.freeStatus==='free-all'?'is-free':entry.freeStatus==='free-selected'?'is-selected':entry.freeStatus==='free-highlights'?'is-highlights':'is-unknown');status.textContent=entry.freeStatus==='free-highlights'?'ملخصات فقط — لا يوجد بث مباشر من هذا السجل':entry.freeStatus==='free-all'?'مجاني رسمياً في هذه المنطقة':entry.freeStatus==='free-selected'?'مجاني لمباريات مختارة فقط':'قد يتطلب اشتراكاً — لم تتأكد مجانية هذه المباراة';card.appendChild(status);
          const detail=document.createElement('small');detail.className='sloom-live-page__availability-note';detail.textContent=entry.freeStatus==='free-selected'?'افتح جدول الناقل وتأكد أن هذه المباراة محددة ضمن العرض المجاني.':entry.freeStatus==='free-all'?'قد تُطبق قيود جغرافية أو يتطلب الدخول بحساب مجاني.':entry.freeStatus==='free-highlights'?'هذا الخيار للملخصات ولا يفتح المباراة كاملة مباشرة.':'الناقل رسمي، لكن السعر وتوفر المباراة يعتمدان على جدول وباقة بلدك.';card.appendChild(detail);
          if(entry.season){const season=document.createElement('small');season.textContent='فترة الحقوق: '+entry.season;card.appendChild(season);}
          const note=document.createElement('p');note.textContent=entry.accessNote||'';card.appendChild(note);
          const scheduleLinks=Array.isArray(entry.scheduleLinks)?[...entry.scheduleLinks]:[];if(entry.scheduleUrl)scheduleLinks.unshift({url:entry.scheduleUrl,label:entry.scheduleLabel||'تحقق من جدول الناقل الرسمي'});scheduleLinks.forEach(item=>{const scheduleUrl=safeHttps(item.url);if(!scheduleUrl)return;const schedule=document.createElement('a');schedule.href=scheduleUrl;schedule.target='_blank';schedule.rel='noopener noreferrer';schedule.textContent=text(item.label||'افتح جدول الناقل الرسمي')+' ↗';card.appendChild(schedule);});
          const watchLinks=Array.isArray(entry.watchLinks)?entry.watchLinks:[];const seenWatchUrls=new Set();watchLinks.forEach(item=>{const target=safeHttps(item.url);if(!target||seenWatchUrls.has(target))return;seenWatchUrls.add(target);const link=document.createElement('a');link.className='sloom-live-page__watch-link';link.href=target;link.target='_blank';link.rel='noopener noreferrer';link.textContent=text(item.label||'افتح منصة الناقل')+' ↗';card.appendChild(link);});
          const watchUrl=safeHttps(entry.watchUrl);
          if(watchUrl&&!seenWatchUrls.has(watchUrl)){const link=document.createElement('a');link.href=watchUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent='انتقل إلى منصة الناقل ↗';card.appendChild(link);}
          const guideUrl=safeHttps(entry.watchGuideUrl);
          if(guideUrl){const guide=document.createElement('a');guide.href=guideUrl;guide.target='_blank';guide.rel='noopener noreferrer';guide.textContent='طريقة مشاهدة المباراة ونطاق التغطية ↗';card.appendChild(guide);}
          const url=safeHttps(entry.officialRightsUrl);
          if(url){const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='مصدر تأكيد الحقوق ↗';card.appendChild(link);}
          results.appendChild(card);
        });
      };
      country.onchange=()=>{fillCompetitions();draw();};competition.onchange=draw;
      const preferredTerritory=viewerTerritoryCode();
      if(preferredTerritory){
        const territoryOption=[...country.options].find(option=>entries.some(x=>x.territory===option.value&&x.territoryCode===preferredTerritory));
        if(territoryOption)country.value=territoryOption.value;
      }
      const territoryHint=document.createElement('small');territoryHint.className='sloom-live-page__territory-hint';territoryHint.textContent=country.value?'تم اقتراح المنطقة اعتماداً على المنطقة الزمنية للجهاز؛ غيّرها يدوياً إذا كنت تشاهد من بلد آخر.':'اختر بلد المشاهدة يدوياً لعرض الناقلين المناسبين.';country.parentElement.appendChild(territoryHint);
      fillCompetitions();
      const rawCompetitionKey=text(info?.leagueKey||'');
      const matchCompetitionKey=rawCompetitionKey.startsWith('soccer/')?rawCompetitionKey.slice(7):rawCompetitionKey;
      if(matchCompetitionKey){
        const matchingEntry=entries.find(x=>x.territory===country.value&&text(x.competitionKey||'')===matchCompetitionKey);
        if(matchingEntry)competition.value=matchingEntry.competition;
      }
      draw();
      const stamp=root.querySelector('.sloom-live-page__directory-date');if(stamp)stamp.textContent=data.lastVerified?'آخر مراجعة للدليل: '+data.lastVerified:'';
    }catch(_){if(!root.hidden&&sequence===openSequence)results.textContent='تعذر تحميل دليل الناقلين حالياً. حاول لاحقاً.';}
  }
  async function renderFreePlatforms(root,sequence){
    const list=root.querySelector('.sloom-live-page__free-platform-list');
    if(!list)return;
    list.replaceChildren();
    try{
      const response=await fetch('./data/broadcasts.json',{cache:'no-store'});
      if(!response.ok)throw new Error('free platform directory unavailable');
      const data=await response.json();if(root.hidden||sequence!==openSequence)return;
      const providers=(Array.isArray(data.providers)?data.providers:[]).filter(p=>p&&p.kind==='official_free_selected_live'&&p.status==='verified_platform'&&safeHttps(p.url));
      if(!providers.length){const note=document.createElement('span');note.textContent='لا توجد منصات مجانية موثقة حالياً.';list.appendChild(note);return;}
      providers.forEach(provider=>{
        const card=document.createElement('article');card.className='sloom-live-page__free-platform-card';
        const title=document.createElement('b');title.textContent=text(provider.name);card.appendChild(title);
        const description=document.createElement('span');description.textContent=text(provider.coverage||'مباريات مختارة حسب البلد والحقوق.');card.appendChild(description);
        const link=document.createElement('a');link.href=safeHttps(provider.url);link.target='_blank';link.rel='noopener noreferrer';link.textContent='افتح المنصة الرسمية ↗';card.appendChild(link);
        list.appendChild(card);
      });
    }catch(_){if(root.hidden||sequence!==openSequence)return;const note=document.createElement('span');note.textContent='تعذر تحميل قائمة المنصات الرسمية حالياً.';list.appendChild(note);}
  }
  function stopPlayer(){
    if(activeFrame){activeFrame.src='about:blank';activeFrame.remove();activeFrame=null;}
    const player=overlay?.querySelector('.sloom-live-page__player');
    if(player)player.innerHTML='<div class="sloom-live-page__empty"><b>اختر طريقة المشاهدة</b><span>سيظهر البث هنا عند توفر مصدر مصرح به.</span></div>';
  }
  function closePage(){
    if(!overlay||overlay.hidden)return;
    openSequence++;
    stopPlayer();if(externalWindowTimer){clearInterval(externalWindowTimer);externalWindowTimer=null;}overlay.hidden=true;document.body.classList.remove('sloom-live-page-open');if(typeof window.sloomSetScrollLock==='function'){window.sloomSetScrollLock('live-match',false);}else if(previousBodyOverflow!==null){document.body.style.overflow=previousBodyOverflow;previousBodyOverflow=null;}
  }
  function isYouTubeSource(source){
    for(const value of [source?.embedUrl,source?.officialUrl]){try{const host=new URL(value).hostname.toLowerCase();if(['youtube.com','www.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com','youtu.be','www.youtu.be'].includes(host))return true;}catch(_){}}
    return false;
  }
  function playSource(source){
    if(source?.authorized!==true)return;
    if(isYouTubeSource(source)&&currentMatchInfo?.match?.status!=='in')return;
    const embedUrl=source?.embeddable===true?safeHttps(source?.embedUrl):null;
    const officialUrl=safeHttps(source?.officialUrl);
    if(embedUrl){
      stopPlayer();
      const player=overlay.querySelector('.sloom-live-page__player');player.replaceChildren();
      const providerName=text(source.providerName||source.label||'الناقل الخارجي').trim();
      const attribution=document.createElement('div');attribution.className='sloom-live-page__source-attribution';
      const attributionLabel=document.createElement('span');attributionLabel.textContent='مصدر البث الخارجي';
      const attributionName=document.createElement('b');attributionName.textContent=providerName;
      attribution.append(attributionLabel,attributionName);player.appendChild(attribution);
      const frame=document.createElement('iframe');frame.src=embedUrl;frame.title=providerName+' — بث المباراة';
      frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.loading='lazy';
      frame.referrerPolicy='strict-origin-when-cross-origin';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-forms');
      player.appendChild(frame);activeFrame=frame;
    }else if(officialUrl){
      // Open the rights-holder page directly from the user's click; never proxy its stream.
      window.open(officialUrl,'_blank','noopener,noreferrer');
    }else return;
    overlay.querySelectorAll('.sloom-live-page__server').forEach(button=>button.classList.toggle('active',button.dataset.sourceId===text(source.id)));
  }
  function updateExternalAvailability(root,match){
    const trigger=root.querySelector('.sloom-live-page__external-trigger');
    const panel=root.querySelector('.sloom-live-page__external-panel');
    const countdown=root.querySelector('.sloom-live-page__external-countdown');
    const kickoffValue=match?.date||match?.time;
    const kickoff=kickoffValue?new Date(kickoffValue).getTime():NaN;
    const now=Date.now(),windowStart=kickoff-30*60*1000;
    const available=Number.isFinite(kickoff)&&now>=windowStart&&match?.status!=='post';
    trigger.hidden=!available;
    if(!available)panel.hidden=true;
    if(!Number.isFinite(kickoff)){
      countdown.textContent='موعد المباراة غير متاح؛ لن نعرض روابطاً بتوقيت غير مؤكد.';
    }else if(now<windowStart){
      const remaining=windowStart-now,h=Math.floor(remaining/3600000),m=Math.floor((remaining%3600000)/60000);
      countdown.textContent='تُفتح روابط المواقع الخارجية قبل البداية بـ30 دقيقة. يتبقى '+(h?h+' ساعة و':'')+m+' دقيقة لظهورها.';
    }else if(match?.status==='post'){
      countdown.textContent='انتهت المباراة؛ روابط المشاهدة المباشرة مخفية.';
    }else{
      countdown.textContent='روابط المشاهدة الخارجية متاحة الآن — قبل المباراة بنصف ساعة أو أثناءها.';
    }
  }
  async function open(info){
    const sequence=++openSequence;
    currentMatchInfo=info||null;
    const root=ensureOverlay(),g=info?.match||{},home=g.home||{},away=g.away||{};
    stopPlayer();setTeam(root.querySelector('.sloom-live-page__home'),home);setTeam(root.querySelector('.sloom-live-page__away'),away);
    root.querySelector('.sloom-live-page__score').textContent=text(home.score??'—')+' : '+text(away.score??'—');
    root.querySelector('.sloom-live-page__competition').textContent=text(info?.league||'مباراة');
    const matchMeta=root.querySelector('.sloom-live-page__match-meta');
    const kickoff=g.date||g.time;
    let kickoffLabel='موعد المباراة غير متاح';
    if(kickoff){const parsed=new Date(kickoff);if(!Number.isNaN(parsed.getTime()))kickoffLabel=new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h12'}).format(parsed)+' · توقيت عُمان';}
    matchMeta.textContent=kickoffLabel+(g.id?' · رقم المباراة: '+text(g.id):'');
    renderMatchDetails(root,g);
    renderAdvancedMatchData(root,g);
    const statusNode=root.querySelector('.sloom-live-page__live');
    const statusLabel=g.status==='in'?'● مباشر':g.status==='post'?'● انتهت':'◷ لم تبدأ';
    statusNode.textContent=statusLabel;
    statusNode.classList.toggle('is-upcoming',g.status!=='in'&&g.status!=='post');
    statusNode.classList.toggle('is-ended',g.status==='post');
    const broadcast=root.querySelector('.sloom-live-page__broadcast');
    const broadcastName=text(g.broadcast||'').trim();
    broadcast.hidden=!broadcastName;
    broadcast.textContent=broadcastName?'القنوات المذكورة في بيانات المباراة: '+broadcastName+' — قد تختلف حسب بلد المشاهد ولا تعني توفر بث مجاني.':'';
    if(root.hidden){if(typeof window.sloomSetScrollLock==='function'){window.sloomSetScrollLock('live-match',true);}else previousBodyOverflow=document.body.style.overflow;}root.hidden=false;document.body.classList.add('sloom-live-page-open');document.body.style.overflow='hidden';
    renderBroadcasterGuide(root,info,sequence);
    renderFreePlatforms(root,sequence);
    updateExternalAvailability(root,g);
    if(externalWindowTimer)clearInterval(externalWindowTimer);
    externalWindowTimer=setInterval(()=>{if(!root.hidden)updateExternalAvailability(root,g);},15000);

    const list=root.querySelector('.sloom-live-page__server-list');list.replaceChildren();
    root.querySelector('.sloom-live-page__player').innerHTML='<div class="sloom-live-page__empty"><b>جارٍ فحص المصادر</b><span>نعرض فقط روابط الناقلين المصرح بها.</span></div>';
    const config=await loadConfig();if(root.hidden||sequence!==openSequence)return;
    const id=matchKey(info),entry=(Array.isArray(config.matches)?config.matches:[]).find(item=>text(item.matchId)===id);
    const sources=(entry&&Array.isArray(entry.sources)?entry.sources:[]).filter(s=>s&&s.authorized===true&&(!isYouTubeSource(s)||g.status==='in')&&((s.embeddable===true&&safeHttps(s.embedUrl))||safeHttps(s.officialUrl)));
    const matchExternalList=root.querySelector('.sloom-live-page__match-external-list');
    matchExternalList.replaceChildren();
    const externalSlotLabels={primary:'الرابط الأساسي',backup1:'الاحتياطي الأول',backup2:'الاحتياطي الثاني'};
    const externalLinks=(entry&&Array.isArray(entry.externalLinks)?entry.externalLinks:[])
      .filter(link=>link&&link.authorized===true&&externalSlotLabels[link.slot]&&safeHttps(link.url))
      .sort((a,b)=>Object.keys(externalSlotLabels).indexOf(a.slot)-Object.keys(externalSlotLabels).indexOf(b.slot)).slice(0,3);
    if(externalLinks.length){
      externalLinks.forEach((link,index)=>{
        const anchor=document.createElement('a');anchor.href=safeHttps(link.url);anchor.target='_blank';anchor.rel='noopener noreferrer';
        const name=document.createElement('b');name.textContent=text(link.providerName||link.name||('موقع المشاهدة '+(index+1)));
        const detail=document.createElement('span');detail.textContent=text(link.description||'يفتح موقع الناقل الخارجي مباشرة');
        const order=document.createElement('small');order.textContent=externalSlotLabels[link.slot];
        anchor.append(name,detail,order);matchExternalList.appendChild(anchor);
      });
    }else{
      const note=document.createElement('span');note.textContent='لا يوجد رابط مشاهدة مباشر مؤكد لهذه المباراة حتى الآن. قد تظهر الروابط الرسمية قبل البداية بقليل، كما أن التوفر يعتمد على بلد المشاهدة.';matchExternalList.appendChild(note);const competitionPages={'eng.1':'premier-league','esp.1':'la-liga','ita.1':'serie-a','ger.1':'bundesliga','fra.1':'ligue-1','uefa.champions':'champions-league','uefa.europa':'europa-league'};const competitionKey=text(entry&& (entry.competitionKey||entry.leagueKey||entry.competitionId));const page=competitionPages[competitionKey];const guide=document.createElement('a');guide.href=page?'https://www.football4free.com/en/'+page+'/':'https://www.football4free.com/en/';guide.target='_blank';guide.rel='noopener noreferrer';guide.className='sloom-live-page__guide-link';guide.textContent=page?'تحقق من البث المجاني المرخص لهذه البطولة في Football4Free':'تحقق من المباريات المجانية المرخصة في Football4Free';matchExternalList.appendChild(guide);
    }
    if(!sources.length){
      root.querySelector('.sloom-live-page__player').innerHTML='<div class="sloom-live-page__empty"><b>لا يتوفر مصدر مشاهدة مصرح به ومتحقق لهذه المباراة حالياً</b><span>لم نضف أي سيرفر غير متحقق من حقوقه. يمكنك العودة إلى شاشة الملخصات ومتابعة تفاصيل المباراة.</span></div>';
      list.innerHTML='<div class="sloom-live-page__no-servers"><span>لا توجد خيارات مشاهدة مصرح بها لهذه المباراة حالياً.</span><a class="sloom-live-page__guide-link" href="https://www.dazn.com/fifaplus" target="_blank" rel="noopener noreferrer">🌍 FIFA+ على DAZN — مباريات مجانية مختارة</a><a class="sloom-live-page__guide-link" href="https://www.uefa.com/uefachampionsleague/news/0253-0d82037aaedd-f371c464f919-1000--where-to-watch-the-uefa-champions-league-tv-channels-live-streams/" target="_blank" rel="noopener noreferrer">🏆 ناقلو دوري أبطال أوروبا حسب الدولة — UEFA</a><a class="sloom-live-page__guide-link" href="https://www.premierleague.com/en/media/broadcasters" target="_blank" rel="noopener noreferrer">⚽ ناقلو الدوري الإنجليزي حسب الدولة — Premier League</a><a class="sloom-live-page__guide-link" href="https://www.dfb.de/maenner/wettbewerbe/dfb-pokal/tv-partner" target="_blank" rel="noopener noreferrer">🇩🇪 كأس ألمانيا: جدول الشركاء والناقلين الرسميين — DFB</a><a class="sloom-live-page__guide-link" href="https://www.football4free.com/en/" target="_blank" rel="noopener noreferrer">🔎 دليل إضافي للعثور على ناقل حسب بلدك</a><small>أمثلة من الحقوق الرسمية الحالية: دوري الأبطال في ألمانيا عبر DAZN وPrime Video، وZDF للملخصات؛ وفي منطقة الشرق الأوسط وشمال أفريقيا عبر beIN. الدوري الإنجليزي في ألمانيا عبر Sky Deutschland، وفي المنطقة عبر beIN. FIFA+ مجاني لمباريات مختارة فقط. تحقق من صفحة الناقل لتوفر المباراة واللغة والاشتراك في بلدك.</small></div>';return;
    }
    sources.forEach((source,index)=>{
      const button=document.createElement('button');button.type='button';button.className='sloom-live-page__server';button.dataset.sourceId=text(source.id||index);
      const label=text(source.providerName||source.label||(source.embeddable===true?'السيرفر '+(index+1):'الناقل الرسمي '+(index+1)));
      button.appendChild(document.createTextNode(label));
      const meta=[source.quality,...(Array.isArray(source.languages)?source.languages:[]),source.embeddable===true?'داخل الموقع':'فتح موقع الناقل'].filter(Boolean).join(' · ');
      if(meta){const small=document.createElement('small');small.textContent=meta;button.appendChild(small);}
      button.addEventListener('click',()=>playSource(source));list.appendChild(button);
    });
    root.querySelector('.sloom-live-page__player').innerHTML='<div class="sloom-live-page__empty"><b>اختر طريقة المشاهدة</b><span>قد يعمل المصدر داخل سلوم أو يفتح صفحة الناقل الرسمي حسب شروطه.</span></div>';
  }
  window.updateSloomLiveMatchData=(leagues)=>{
    if(!overlay||overlay.hidden||!currentMatchInfo)return false;
    const currentId=matchKey(currentMatchInfo);
    if(!currentId)return false;
    let latest=null,latestLeague='',latestKey='';
    Object.entries(leagues||{}).some(([key,league])=>{
      const found=(league?.matches||[]).find(item=>text(item.id)===currentId);
      if(found){latest=found;latestLeague=league.name||key;latestKey=key;return true;}
      return false;
    });
    if(!latest)return false;
    currentMatchInfo={...currentMatchInfo,match:latest,league:latestLeague||currentMatchInfo.league,leagueKey:latestKey||currentMatchInfo.leagueKey};
    const home=latest.home||{},away=latest.away||{};
    setTeam(overlay.querySelector('.sloom-live-page__home'),home);
    setTeam(overlay.querySelector('.sloom-live-page__away'),away);
    overlay.querySelector('.sloom-live-page__score').textContent=text(home.score??'—')+' : '+text(away.score??'—');
    overlay.querySelector('.sloom-live-page__competition').textContent=text(currentMatchInfo.league||'مباراة');
    const statusNode=overlay.querySelector('.sloom-live-page__live');
    const detail=[latest.status_short,latest.status_detail,latest.detail,latest.clock].filter(Boolean).join(' ').toLowerCase();
    const halftime=/half\s*[- ]?time|halftime|\bht\b|interval|استراحة|بين الشوطين/i.test(detail);
    const postponed=/postpon|cancel|abandon|تأجيل|ملغاة|إلغاء/i.test(detail);
    const suspended=/suspend|delay|توقف|معلقة/i.test(detail);
    const statusLabel=latest.status==='in'?(halftime?'● استراحة بين الشوطين':'● مباشر'+(latest.clock?' · '+text(latest.clock):'')):latest.status==='post'?'● انتهت':postponed?'◷ مؤجلة أو ملغاة':suspended?'◷ متوقفة مؤقتاً':'◷ لم تبدأ';
    statusNode.textContent=statusLabel;
    statusNode.classList.toggle('is-upcoming',latest.status!=='in'&&latest.status!=='post');
    statusNode.classList.toggle('is-ended',latest.status==='post');
    const kickoff=latest.date||latest.time;
    let kickoffLabel='موعد المباراة غير متاح';
    if(kickoff){const parsed=new Date(kickoff);if(!Number.isNaN(parsed.getTime()))kickoffLabel=new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h12'}).format(parsed)+' · توقيت عُمان';}
    const meta=overlay.querySelector('.sloom-live-page__match-meta');
    meta.textContent=kickoffLabel+(latest.id?' · رقم المباراة: '+text(latest.id):'');
    renderMatchDetails(overlay,latest);
    renderAdvancedMatchData(overlay,latest);
    const broadcast=overlay.querySelector('.sloom-live-page__broadcast');
    const broadcastName=text(latest.broadcast||'').trim();
    broadcast.hidden=!broadcastName;
    broadcast.textContent=broadcastName?'القنوات المذكورة في بيانات المباراة: '+broadcastName+' — قد تختلف حسب بلد المشاهد ولا تعني توفر بث مجاني.':'';
    updateExternalAvailability(overlay,latest);
    return true;
  };
  window.openSloomLiveMatchPage=open;window.closeSloomLiveMatchPage=closePage;
})();