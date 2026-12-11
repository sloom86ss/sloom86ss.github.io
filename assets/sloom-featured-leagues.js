/* SLOOM SPORT — featured leagues carousel inspired by the supplied mobile reference. */
(()=>{'use strict';
 const featured=[
  ['soccer/uefa.champions','🏆','بطولة قارية'],
  ['soccer/eng.1','🏴','إنجلترا'],
  ['soccer/esp.1','🇪🇸','إسبانيا'],
  ['soccer/ita.1','🇮🇹','إيطاليا'],
  ['soccer/ger.1','🇩🇪','ألمانيا'],
  ['soccer/fra.1','🇫🇷','فرنسا'],
  ['soccer/ksa.1','🇸🇦','السعودية']
 ];
 const labels={
  'soccer/uefa.champions':'دوري أبطال أوروبا',
  'soccer/eng.1':'الدوري الإنجليزي الممتاز',
  'soccer/esp.1':'الدوري الإسباني',
  'soccer/ita.1':'الدوري الإيطالي',
  'soccer/ger.1':'الدوري الألماني',
  'soccer/fra.1':'الدوري الفرنسي',
  'soccer/ksa.1':'دوري روشن السعودي'
 };
 const root=()=>document.getElementById('sloomFeaturedLeaguesTrack');
 const isFresh=league=>{const updated=Date.parse(league?.updated_at||'');if(!Number.isFinite(updated)||league?.stale)return false;const age=Date.now()-updated;return age>=-2*60*1000&&age<=35*60*1000;};
 const isVerifiedLive=(match,league)=>{if(match?.status!=='in'||match.live_status_unverified||league?.stale)return false;const status=[match.status_short,match.status_detail,match.detail].filter(Boolean).join(' ').toLowerCase();if(/postpon(?:ed|ement)?|reschedul(?:ed|ing)?|cancel(?:led|ed)?|canceled|suspend(?:ed)?|temporarily stopped|abandoned|interrupted|مؤجل|تأجيل|ملغاة|ألغيت|إلغاء|متوقفة|توقفت|معلقة/.test(status))return false;const checked=Date.parse(match.live_checked_at||'');if(Number.isFinite(checked)){const age=Date.now()-checked;return age>=-2*60*1000&&age<=2*60*1000;}const updated=Date.parse(league?.updated_at||'');const age=Date.now()-updated;return Number.isFinite(updated)&&age>=-2*60*1000&&age<=7*60*1000;};
 const render=async()=>{
  const track=root();if(!track)return;
  try{
   const response=await fetch('./data.json?featuredLeagues='+Date.now(),{cache:'no-store'});
   if(!response.ok)throw new Error('league data unavailable');
   const data=await response.json(), leagues=data.leagues||{};
   const cards=featured.filter(([key])=>leagues[key]&&leagues[key].category==='football');
   track.replaceChildren();
   if(!cards.length){const empty=document.createElement('p');empty.className='sloom-featured-leagues-loading';empty.textContent='أبرز البطولات غير متاحة حالياً.';track.append(empty);return;}
   cards.forEach(([key,icon,country],index)=>{
    const league=leagues[key],matches=Array.isArray(league.matches)?league.matches:[];
    const fresh=isFresh(league),live=fresh&&matches.some(match=>isVerifiedLive(match,league));
    const card=document.createElement('button');card.type='button';card.className='sloom-featured-league-card'+(index===0?' is-featured':'');
    card.dataset.leagueKey=key;card.setAttribute('aria-label','عرض '+(labels[key]||league.name||'البطولة'));card.setAttribute('aria-pressed','false');
    const emblem=document.createElement('span');emblem.className='sloom-featured-league-emblem';emblem.setAttribute('aria-hidden','true');emblem.textContent=icon;
    const title=document.createElement('strong');title.textContent=labels[key]||league.name||key;
    const region=document.createElement('small');region.textContent=country;
    const status=document.createElement('span');status.className='sloom-featured-league-status'+(live?' is-live':'');
    status.textContent=!fresh?'بانتظار تحديث البيانات':live?'● مباشر الآن':matches.length?matches.length+' مباريات في الجدول':'تابع البطولة';
    card.append(emblem,title,region,status);
    card.addEventListener('click',()=>{
     track.querySelectorAll('.sloom-featured-league-card').forEach(node=>{
      const selected=node===card;
      node.classList.toggle('is-featured',selected);
      node.setAttribute('aria-pressed',String(selected));
     });
     // The main match renderer creates league-filter buttons asynchronously.
     // Wait briefly for that real filter instead of silently doing nothing on a fast tap.
     let attempts=0;
     const selectFilter=()=>{
      const filter=document.querySelector('#arabicLeagueNav [data-region="'+key+'"]');
      if(filter){filter.click();document.getElementById('matches')?.scrollIntoView({behavior:'smooth',block:'start'});return;}
      if(++attempts<20)window.setTimeout(selectFilter,150);
      else document.getElementById('matches')?.scrollIntoView({behavior:'smooth',block:'start'});
     };
     selectFilter();
    });
    track.append(card);
   });
  }catch(_){
   track.replaceChildren();const empty=document.createElement('p');empty.className='sloom-featured-leagues-loading';empty.textContent='تعذر تحميل قائمة البطولات حالياً.';track.append(empty);
  }
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();