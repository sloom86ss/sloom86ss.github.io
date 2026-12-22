/* SLOOM KORA 365 — shared ScoreBat archive player */
(function(){
  'use strict';
  const root=document.querySelector('#sloom-video-screen .sloom-summary-screen');
  if(!root)return;
  root.innerHTML='<div class="sloom-archive-ui" dir="rtl"><div class="sloom-archive-controls"><label>ملخصات النادي<select id="sloomArchiveClub"><option value="barcelona">برشلونة فقط</option><option value="all">كل الملخصات المتاحة</option></select></label><label>المباراة الحالية<select id="sloomArchiveMatch"><option>جارٍ تحميل الأرشيف…</option></select></label><label>الملخص<select id="sloomArchiveVideo" disabled><option>جارٍ التحميل</option></select></label></div><p class="sloom-archive-match-note" aria-live="polite"></p><div class="sloom-archive-player" id="sloomArchivePlayer"><span>جارٍ تحميل فيديوهات الملخصات…</span></div></div>';
  const clubSelect=root.querySelector('#sloomArchiveClub');
  const matchSelect=root.querySelector('#sloomArchiveMatch');
  const videoSelect=root.querySelector('#sloomArchiveVideo');
  const player=root.querySelector('#sloomArchivePlayer');
  let autoplayEnabled=true;
  let autoplayTimer=null;
  const autoplayButton=document.createElement('button');
  autoplayButton.type='button';
  autoplayButton.className='sloom-archive-autoplay';
  autoplayButton.setAttribute('aria-pressed','true');
  autoplayButton.textContent='▶ التشغيل التلقائي: مفعّل (بدون صوت)';
  autoplayButton.addEventListener('click',()=>{
    autoplayEnabled=!autoplayEnabled;
    autoplayButton.setAttribute('aria-pressed',String(autoplayEnabled));
    autoplayButton.textContent=autoplayEnabled?'▶ التشغيل التلقائي: مفعّل (بدون صوت)':'Ⅱ التشغيل التلقائي: متوقف';
    if(matches.length&&matchSelect.value!=='')showVideo();
  });
  root.querySelector('.sloom-archive-controls')?.appendChild(autoplayButton);
  const autoStyle=document.createElement('style');
  autoStyle.textContent='.sloom-auto-finished-highlight{display:grid;gap:8px;margin:12px 0;padding:13px;border:1px solid #b58a27;border-radius:14px;background:linear-gradient(135deg,#17140d,#080808);color:#f7f1e3}.sloom-auto-finished-highlight>b{color:#f0d98a;font:900 13px Cairo,Arial,sans-serif}.sloom-auto-finished-highlight>strong{font:900 14px/1.8 Cairo,Arial,sans-serif}.sloom-auto-finished-highlight>small{color:#c9bd9e;font:700 10px/1.7 Cairo,Arial,sans-serif}.sloom-auto-finished-highlight>button{min-height:42px;border:1px solid #d4af37;border-radius:10px;background:linear-gradient(135deg,#f0d98a,#b58a27);color:#17130a;font:900 12px Cairo,Arial,sans-serif}';
  document.head.appendChild(autoStyle);
  let matches=[];
  let latestArchiveKey='';
  let refreshInFlight=false;
  let lastAutoHighlightKey='';
  function normalizeTeam(value){
    return String(value||'').toLocaleLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g,'')
      .replace(/\b(fc|cf|afc|sc|club|football club)\b/g,' ')
      .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  }
  function isBarcelonaMatch(item){
    const text=normalizeTeam([
      item?.title,item?.summary_text,item?.homeTeam,item?.awayTeam,
      item?.home?.name,item?.away?.name,item?.home?.short_name,item?.away?.short_name
    ].filter(Boolean).join(' '));
    return /(^| )barcelona( |$)|(^| )barca( |$)/.test(text);
  }
  function renderMatchOptions(preferredIndex){
    const preferred=Number.isInteger(preferredIndex)?String(preferredIndex):matchSelect.value;
    matchSelect.replaceChildren();
    const hasBarcelonaMatches=matches.some(isBarcelonaMatch);
    const showAll=clubSelect.value==='all'||!hasBarcelonaMatches;
    matches.forEach((match,index)=>{
      if(!showAll&&!isBarcelonaMatch(match))return;
      const option=document.createElement('option');
      option.value=String(index);
      const date=match.date?new Date(match.date):null;
      const dateText=date&&!Number.isNaN(date.getTime())?' — '+date.toLocaleDateString('ar',{year:'numeric',month:'short',day:'numeric'}):'';
      option.textContent=(match.title||'مباراة')+' — '+(match.competition||'')+dateText;
      matchSelect.appendChild(option);
    });
    if(matchSelect.options.length){
      matchSelect.value=[...matchSelect.options].some(option=>option.value===preferred)?preferred:matchSelect.options[0].value;
    }else{
      const option=document.createElement('option');
      option.value='';
      option.textContent='لا توجد ملخصات متاحة في موجز ScoreBat الحالي';
      matchSelect.appendChild(option);
    }
    return matchSelect.value!=='';
  }
  clubSelect.addEventListener('change',()=>{
    const hasMatches=renderMatchOptions();
    if(hasMatches)fillVideos();
    else{
      videoSelect.replaceChildren();
      videoSelect.disabled=true;
      player.replaceChildren();
      player.classList.add('is-empty');
      player.textContent='لا توجد ملخصات لهذا الاختيار في الأرشيف الحالي.';
    }
    const note=root.querySelector('.sloom-archive-match-note');
    if(note)note.textContent=clubSelect.value==='all'||!matches.some(isBarcelonaMatch)?'عرض أحدث الملخصات المتاحة من ScoreBat.':'ملخصات برشلونة فقط من ScoreBat، مرتبة من الأحدث إلى الأقدم.';
  });
  function findOfficialHighlight(match){
    const home=[match?.home?.name,match?.home?.short_name].filter(Boolean).map(normalizeTeam);
    const away=[match?.away?.name,match?.away?.short_name].filter(Boolean).map(normalizeTeam);
    if(!home.length||!away.length)return null;
    return matches.find(item=>{
      if(!isBarcelonaMatch(item)||!Array.isArray(item.videos)||!item.videos.length)return false;
      const title=normalizeTeam([item.title,item.summary_text,item.homeTeam,item.awayTeam].filter(Boolean).join(' '));
      return home.some(name=>name.length>2&&title.includes(name))&&away.some(name=>name.length>2&&title.includes(name));
    })||null;
  }
  function renderAutoFinishedHighlight(match,highlight){
    const archiveRoot=document.querySelector('#sloom-video-screen .sloom-summary-screen');
    if(!archiveRoot)return;
    let card=document.getElementById('sloomAutoFinishedHighlight');
    if(!card){
      card=document.createElement('section');
      card.id='sloomAutoFinishedHighlight';
      card.className='sloom-auto-finished-highlight';
      card.setAttribute('aria-live','polite');
      archiveRoot.insertAdjacentElement('afterbegin',card);
    }
    const home=match.home?.name||'الفريق الأول',away=match.away?.name||'الفريق الثاني';
    const key=String(match.id||'')+'|'+String(highlight.video_id||'');
    if(lastAutoHighlightKey===key)return;
    lastAutoHighlightKey=key;
    card.innerHTML='';
    const heading=document.createElement('b');
    heading.textContent='🎬 ملخص المباراة الأخيرة';
    const teams=document.createElement('strong');
    teams.textContent=home+'  '+String(match.home?.score??'—')+' : '+String(match.away?.score??'—')+'  '+away;
    const source=document.createElement('small');
    source.textContent='المصدر: '+String(highlight.source||'القناة الرسمية')+' — يفتح الملخص من قسم الأرشيف';
    const button=document.createElement('button');
    button.type='button';
    button.textContent='▶ مشاهدة الملخص';
    button.addEventListener('click',()=>{
      document.getElementById('sloom-video-screen')?.scrollIntoView({behavior:'smooth',block:'start'});
      window.setTimeout(()=>window.sloomOpenHighlightsForMatch?.(home,away),350);
    });
    card.append(heading,teams,source,button);
  }
  async function checkRecentlyFinishedMatches(){
    try{
      const response=await fetch('./data.json?highlights='+Date.now(),{cache:'no-store'});
      if(!response.ok)return;
      const data=await response.json();
      const leagues=data.leagues||data;
      const now=Date.now();
      const completed=Object.values(leagues).flatMap(league=>(league.matches||[]).map(match=>({...match,leagueName:league.name||match.league||''})))
        .filter(match=>{const endedAt=Date.parse(match.date||match.time||'');const age=now-endedAt;return isBarcelonaMatch(match)&&match.status==='post'&&Number.isFinite(endedAt)&&age>=0&&age<48*60*60*1000;})
        .sort((a,b)=>Date.parse(b.date||b.time)-Date.parse(a.date||a.time));
      for(const match of completed){
        const highlight=findOfficialHighlight(match);
        if(highlight){renderAutoFinishedHighlight(match,highlight);break;}
      }
    }catch(_){}
  }
  let pendingMatchRequest=null;
  let playSequence=0;
  let activeFailureHandler=null;
  let tickerObserver=null;
  let tickerRenderQueued=false;
  let archiveVisible=false;
  let waitingForVisibility=false;
  if('IntersectionObserver' in window){
    const visibilityObserver=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        archiveVisible=true;
        visibilityObserver.disconnect();
        if(waitingForVisibility){waitingForVisibility=false;showVideo();}
      }
    },{rootMargin:'120px 0px',threshold:0.01});
    visibilityObserver.observe(document.getElementById('sloom-video-screen')||root);
  }else{archiveVisible=true;}

  function renderHighlightsTicker(){
    const track=document.getElementById('tickerTrack');
    if(!track||!matches.length)return;
    track.querySelectorAll('.sloom-highlight-ticker-item').forEach(node=>node.remove());
    const grouped=new Map();
    matches.forEach((match,index)=>{
      if(!isBarcelonaMatch(match))return;
      const league=String(match.competition||'دوريات عالمية').trim();
      if(!grouped.has(league))grouped.set(league,[]);
      if(grouped.get(league).length<2)grouped.get(league).push({match,index});
    });
    const picks=[...grouped.values()].flat().sort((a,b)=>new Date(b.match.date||0)-new Date(a.match.date||0)).slice(0,30);
    const created=[];
    picks.forEach(({match,index})=>{
      const item=document.createElement('span');
      item.className='sloom-highlight-ticker-item';
      const link=document.createElement('a');
      link.className='sloom-highlight-ticker-link';
      link.href='#sloom-video-screen';
      link.dataset.matchIndex=String(index);
      link.textContent='🎬 '+(match.summary_text||('ملخص: '+(match.title||'مباراة')))+' — '+(match.competition||'دوري عالمي');
      link.setAttribute('aria-label','افتح ملخص المباراة '+(match.title||''));
      item.appendChild(link);
      track.appendChild(item);
      created.push(item);
    });
    created.forEach(node=>track.appendChild(node.cloneNode(true)));
    track.classList.add('ticker-loop-ready');
  }

  function observeHighlightsTicker(){
    const track=document.getElementById('tickerTrack');
    if(!track||tickerObserver)return;
    tickerObserver=new MutationObserver(()=>{
      if(tickerRenderQueued)return;
      tickerRenderQueued=true;
      requestAnimationFrame(()=>{
        tickerRenderQueued=false;
        renderHighlightsTicker();
      });
    });
    tickerObserver.observe(track,{childList:true});
    renderHighlightsTicker();
  }

  document.addEventListener('click',event=>{
    const link=event.target.closest('.sloom-highlight-ticker-link');
    if(!link)return;
    event.preventDefault();
    const index=Number(link.dataset.matchIndex);
    if(!Number.isInteger(index)||!matches[index])return;
    clubSelect.value='barcelona';
    renderMatchOptions(index);
    matchSelect.value=String(index);
    fillVideos();
    const videoScreen=document.getElementById('sloom-video-screen');
    videoScreen?.scrollIntoView({behavior:'smooth',block:'start'});
  });

  function getMatchKey(match){
    const id=String(match?.video_id||match?.source_url||'').match(/matchview\/(\d+)/i);
    return id?'match:'+id[1]:[match?.title||'',match?.competition||'',match?.date||''].join('|');
  }

  function getVideoKey(video){
    let src=String(video?.url||'').trim();
    if(!src){
      const embed=String(video?.embed||'');
      const doc=new DOMParser().parseFromString(embed,'text/html');
      src=doc.querySelector('iframe')?.getAttribute('src')||'';
      if(!src && /^https:\/\//i.test(embed))src=embed;
    }
    const path=src.match(/^https:\/\/(?:www\.)?scorebat\.com(\/embed\/v\/[^?#]+)/i);
    return path?path[1]:String(video?.title||'');
  }

  function deduplicateMatches(items){
    const grouped=new Map();
    (Array.isArray(items)?items:[]).forEach(item=>{
      if(!item||!Array.isArray(item.videos)||!item.videos.length)return;
      const key=getMatchKey(item);
      if(!grouped.has(key))grouped.set(key,{...item,videos:[]});
      const target=grouped.get(key);
      const videoMap=new Map(target.videos.map(video=>[getVideoKey(video),video]));
      item.videos.forEach(video=>{
        const videoKey=getVideoKey(video);
        if(videoKey)videoMap.set(videoKey,video);
      });
      target.videos=[...videoMap.values()];
      if(item.title)target.title=item.title;
      if(item.competition)target.competition=item.competition;
      if(item.date)target.date=item.date;
      if(item.source_url)target.source_url=item.source_url;
    });
    return [...grouped.values()];
  }

  function getVideoUrl(video){
    let src=String(video?.url||'').trim();
    if(!src){
      const embed=String(video?.embed||'');
      const doc=new DOMParser().parseFromString(embed,'text/html');
      src=doc.querySelector('iframe')?.getAttribute('src')||'';
      if(!src && /^https:\/\//i.test(embed))src=embed;
    }
    try{
      const u=new URL(src);
      if(u.protocol!=='https:')return null;
      const allowedScoreBat=['scorebat.com','www.scorebat.com'];
      if(allowedScoreBat.includes(u.hostname))return u.href;
      // YouTube is intentionally disabled in the archive; live sources are handled separately.
      return null;
    }catch(e){return null;}
  }

  function advanceVideo(){
    const matchIndex=Number(matchSelect.value);
    const videoIndex=Number(videoSelect.value);
    const currentMatch=matches[matchIndex];
    if(currentMatch&&videoIndex+1<(currentMatch.videos||[]).length){
      videoSelect.value=String(videoIndex+1);
      showVideo();
      return;
    }
    const visibleIndexes=[...matchSelect.options].map(option=>Number(option.value)).filter(Number.isInteger);
    const currentPosition=visibleIndexes.indexOf(matchIndex);
    if(currentPosition>=0&&currentPosition+1<visibleIndexes.length){
      matchSelect.value=String(visibleIndexes[currentPosition+1]);
      fillVideos();
      return;
    }
    // Cycle within the selected club filter.
    if(visibleIndexes.length){
      matchSelect.value=String(visibleIndexes[0]);
      fillVideos();
    }
  }

  function showVideo(){
    const sequence=++playSequence;
    const match=matches[Number(matchSelect.value)];
    if(!match)return;
    const video=(match.videos||[])[Number(videoSelect.value)];
    const url=getVideoUrl(video);
    if(activeFailureHandler){window.removeEventListener('message',activeFailureHandler);activeFailureHandler=null;}
    player.replaceChildren();
    if(!url){player.classList.add('is-empty');player.textContent='لا يتوفر رابط فيديو لهذا الملخص حالياً.';return;}
    player.classList.remove('is-empty');
    if(!archiveVisible){
      waitingForVisibility=true;
      player.textContent='سيبدأ تشغيل الملخص تلقائياً عند ظهور شاشة الملخصات.';
      return;
    }
    if(autoplayTimer){window.clearTimeout(autoplayTimer);autoplayTimer=null;}
    player.textContent=autoplayEnabled?'جارٍ تجهيز الملخص للتشغيل التلقائي الصامت…':'اضغط تشغيل داخل الفيديو لبدء المشاهدة.';
    // Short, visibility-gated delay protects initial page rendering without a long blank player wait.
    autoplayTimer=window.setTimeout(()=>{
      autoplayTimer=null;
      if(sequence!==playSequence||!player.isConnected)return;
      if(document.hidden){waitingForVisibility=true;player.textContent='سيُجهّز الملخص عند العودة إلى صفحة الأرشيف.';return;}
      const iframe=document.createElement('iframe');
      iframe.id='sloomArchiveIframe';
      const playerUrl=new URL(url);
      const isYouTube=(playerUrl.hostname==='youtube-nocookie.com'||playerUrl.hostname==='www.youtube-nocookie.com');
      if(isYouTube)playerUrl.searchParams.set('playsinline','1');
      if(autoplayEnabled){
        playerUrl.searchParams.set('autoplay','1');
        playerUrl.searchParams.set('mute','1');
      }else{
        playerUrl.searchParams.set('autoplay','0');
      }
      const playerOrigin=playerUrl.origin;
      const showPlaybackFallback=()=>{
        if(!iframe.isConnected)return;
        iframe.remove();
        player.replaceChildren();
        player.classList.add('is-empty');
        const message=document.createElement('p');
        message.textContent='تعذّر تشغيل التضمين داخل الصفحة حالياً. يمكنك فتح الملخص من مصدر ScoreBat.';
        const link=document.createElement('a');
        let fallbackUrl=String(match.source_url||match.video_id||url);
        try{const fallback=new URL(fallbackUrl);if(fallback.protocol!=='https:'||!/(^|\\.)scorebat\\.com$/i.test(fallback.hostname))fallbackUrl=url;}catch(_){fallbackUrl=url;}
        link.href=fallbackUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent='فتح الملخص على ScoreBat';
        link.style.cssText='display:inline-flex;margin:8px auto;padding:9px 14px;border:1px solid #d9b66b;border-radius:9px;color:#f4d995;font-weight:800;text-decoration:none';
        player.append(message,link);
      };
      activeFailureHandler=(event)=>{
        if(event.origin!==playerOrigin||event.source!==iframe.contentWindow)return;
        let message;
        try{message=typeof event.data==='string'?JSON.parse(event.data):event.data;}catch(e){return;}
        if(!message||message.type!=='scorebat-playback-failed')return;
        if(!['provider-error','timeout'].includes(message.reason))return;
        window.removeEventListener('message',activeFailureHandler);
        activeFailureHandler=null;
        showPlaybackFallback();
      };
      window.addEventListener('message',activeFailureHandler);
      iframe.addEventListener('error',showPlaybackFallback,{once:true});
      iframe.src=playerUrl.href;
      iframe.title=video.title||'ملخص المباراة';
      iframe.allow='autoplay; fullscreen; picture-in-picture';
      iframe.allowFullscreen=true;
      iframe.loading='eager';
      iframe.referrerPolicy='strict-origin-when-cross-origin';
      iframe.style.cssText='width:100%;height:100%;min-height:0;aspect-ratio:auto;border:0;display:block';
      player.appendChild(iframe);
      // Keep the display moving through the archive automatically while the page is visible.
      if(autoplayEnabled){
        autoplayTimer=window.setTimeout(()=>{
          autoplayTimer=null;
          if(sequence===playSequence&&!document.hidden)advanceVideo();
        },6*60*1000);
      }
    },900);

  }

  function cancelPendingPlayback(){
    playSequence++;
    if(autoplayTimer){window.clearTimeout(autoplayTimer);autoplayTimer=null;}
    if(activeFailureHandler){
      window.removeEventListener('message',activeFailureHandler);
      activeFailureHandler=null;
    }
  }

  function fillVideos(){
    cancelPendingPlayback();
    const match=matches[Number(matchSelect.value)];
    videoSelect.replaceChildren();
    (match?.videos||[]).forEach((video,index)=>{
      const option=document.createElement('option');
      option.value=String(index);
      option.textContent=video.title||('ملخص '+(index+1));
      videoSelect.appendChild(option);
    });
    videoSelect.disabled=!match?.videos?.length;
    if(match?.videos?.length){videoSelect.value='0';player.replaceChildren();player.classList.remove('is-empty');showVideo();}
    else {player.replaceChildren();player.classList.add('is-empty');player.textContent='لا توجد فيديوهات متاحة لهذه المباراة حالياً.';}
  }

  fetch('./data/scorebat-highlights.json?ts='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():{response:[]}).then(scorebat=>{
    const scorebatFeed=Array.isArray(scorebat)?scorebat:(Array.isArray(scorebat.response)?scorebat.response:[]);
    matches=deduplicateMatches(scorebatFeed);
    matches.sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
    const hasBarcelonaMatches=matches.some(isBarcelonaMatch);
    const barcelonaOnly=clubSelect.querySelector('option[value="barcelona"]');
    if(barcelonaOnly){
      barcelonaOnly.disabled=!hasBarcelonaMatches;
      if(!hasBarcelonaMatches)barcelonaOnly.textContent='برشلونة فقط — لا تتوفر حالياً';
    }
    if(!hasBarcelonaMatches)clubSelect.value='all';
    const clubAll=clubSelect.querySelector('option[value="all"]');
    if(clubAll)clubAll.textContent=hasBarcelonaMatches?'كل الملخصات المتاحة':'كل الملخصات المتاحة — لا توجد برشلونة حالياً';
    const archiveNote=root.querySelector('.sloom-archive-match-note');
    if(archiveNote)archiveNote.textContent=hasBarcelonaMatches?'ملخصات برشلونة من ScoreBat، مرتبة من الأحدث إلى الأقدم.':'لا تتوفر ملخصات برشلونة في موجز ScoreBat الحالي؛ نعرض الملخصات المتاحة بدلاً من ترك الشاشة فارغة.';
    renderMatchOptions();
    if(matches.length&&matchSelect.value!==''){fillVideos();observeHighlightsTicker();if(pendingMatchRequest)window.sloomOpenHighlightsForMatch(pendingMatchRequest.homeName,pendingMatchRequest.awayName);}
    else {player.classList.add('is-empty');player.textContent='لا توجد ملخصات متاحة حالياً.';}
    latestArchiveKey=matches[0]?getMatchKey(matches[0]):'';
  }).catch(()=>{
    matchSelect.innerHTML='<option>الأرشيف غير متاح حالياً</option>';
    videoSelect.innerHTML='<option>لا توجد قائمة ملخصات</option>';
    videoSelect.disabled=true;
    player.classList.add('is-empty');player.textContent='تعذر تحميل الأرشيف حالياً. حاول لاحقاً.';
  });


  // Poll the public feeds while the archive remains open. Newest official highlights
  // are inserted and played in the dedicated archive player, without adding match-detail cards.
  async function refreshArchiveForNewHighlights(){
    if(refreshInFlight||document.hidden)return;
    refreshInFlight=true;
    try{
      const response=await fetch('./data/scorebat-highlights.json?refresh='+Date.now(),{cache:'no-store'});
      const scorebat=response.ok?await response.json():{response:[]};
      const scorebatFeed=Array.isArray(scorebat)?scorebat:(Array.isArray(scorebat.response)?scorebat.response:[]);
      const updated=deduplicateMatches(scorebatFeed)
        .sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
      if(!updated.length)return;
      const newestKey=getMatchKey(updated[0]);
      const previousKeys=new Set(matches.map(getMatchKey));
      const added=updated.some(item=>!previousKeys.has(getMatchKey(item)));
      matches=updated;
      renderHighlightsTicker();
      if(added&&newestKey!==latestArchiveKey){
        latestArchiveKey=newestKey;
        const selected=matchSelect.value;
        renderMatchOptions(selected&&selected!==''?Number(selected):undefined);
        if(matchSelect.value!=='')fillVideos();
        const note=root.querySelector('.sloom-archive-match-note');
        if(note)note.textContent='وصل ملخص جديد — اختر الفيديو يدوياً للمشاهدة.';
      }
    }catch(_){}
    finally{refreshInFlight=false;}
  }
  window.setInterval(refreshArchiveForNewHighlights,120000);


  window.sloomOpenHighlightsForMatch=(homeName,awayName)=>{
    pendingMatchRequest={homeName,awayName};
    if(!matches.length)return false;
    const normalize=value=>String(value||'').toLocaleLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g,'')
      .replace(/\b(fc|cf|afc|sc|club|football club)\b/g,' ')
      .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    const home=normalize(homeName),away=normalize(awayName);
    if(!home||!away)return false;
    const index=matches.findIndex(match=>{
      const title=normalize([match.title,match.summary_text,match.homeTeam,match.awayTeam,match.home?.name,match.away?.name].filter(Boolean).join(' '));
      return (title.includes(home)&&title.includes(away));
    });
    if(index>=0){
      clubSelect.value='all';
      renderMatchOptions(index);
      matchSelect.value=String(index);
      fillVideos();
      pendingMatchRequest=null;
      const note=root.querySelector('.sloom-archive-match-note');
      if(note)note.textContent='تم العثور على ملخص المباراة المختارة.';
      return true;
    }
    const note=root.querySelector('.sloom-archive-match-note');
    if(note)note.textContent='لم نعثر على ملخص مطابق لهذه المباراة في الأرشيف الحالي؛ يمكنك اختيار ملخص آخر من القائمة.';
    return false;
  };
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){
      refreshArchiveForNewHighlights();
      if(archiveVisible&&waitingForVisibility&&matches.length){waitingForVisibility=false;showVideo();}
    }
  });
  matchSelect.addEventListener('change',fillVideos);
  videoSelect.addEventListener('change',showVideo);
})();