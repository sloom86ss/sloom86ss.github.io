/* SLOOM 365 SPORT — accurate competition and club rails from the football data feed. */
(()=>{'use strict';
const safeImage=value=>{try{const u=new URL(value,location.href);return u.protocol==='https:'?u.href:''}catch(_){return ''}};
const AR={
'Arsenal':'أرسنال','Manchester City':'مانشستر سيتي','Manchester United':'مانشستر يونايتد','Liverpool':'ليفربول','Chelsea':'تشيلسي','Tottenham Hotspur':'توتنهام','Tottenham':'توتنهام','Newcastle United':'نيوكاسل يونايتد','Aston Villa':'أستون فيلا','West Ham United':'وست هام يونايتد','Brighton and Hove Albion':'برايتون','Brighton':'برايتون','Everton':'إيفرتون','Fulham':'فولهام','Brentford':'برينتفورد','Crystal Palace':'كريستال بالاس','Nottingham Forest':'نوتنغهام فورست','Wolverhampton Wanderers':'وولفرهامبتون','Wolves':'وولفرهامبتون','Leicester City':'ليستر سيتي','Bournemouth':'بورنموث','Ipswich Town':'إيبسويتش تاون','Southampton':'ساوثهامبتون',
'Real Madrid':'ريال مدريد','Barcelona':'برشلونة','Atletico Madrid':'أتلتيكو مدريد','Atlético Madrid':'أتلتيكو مدريد','Girona':'جيرونا','Sevilla':'إشبيلية','Real Sociedad':'ريال سوسيداد','Athletic Club':'أتلتيك بلباو','Valencia':'فالنسيا','Villarreal':'فياريال','Real Betis':'ريال بيتيس',
'AC Milan':'ميلان','Inter':'إنتر ميلان','Inter Milan':'إنتر ميلان','Juventus':'يوفنتوس','Napoli':'نابولي','Roma':'روما','Lazio':'لاتسيو','Atalanta':'أتالانتا','Fiorentina':'فيورنتينا','Bayern Munich':'بايرن ميونخ','Borussia Dortmund':'بوروسيا دورتموند','RB Leipzig':'لايبزيغ','Bayer Leverkusen':'باير ليفركوزن','Eintracht Frankfurt':'آينتراخت فرانكفورت','Paris Saint-Germain':'باريس سان جيرمان','PSG':'باريس سان جيرمان','Marseille':'مارسيليا','Monaco':'موناكو','Lyon':'ليون','Lille':'ليل',
'Al Hilal':'الهلال','Al Nassr':'النصر','Al Ittihad':'الاتحاد','Al Ahli':'الأهلي','Al Shabab':'الشباب','Al Qadsiah':'القادسية','Al Fateh':'الفتح','Al Ettifaq':'الاتفاق','Al Taawoun':'التعاون','Al Raed':'الرائد','Al Fayha':'الفيحاء','Abha':'أبها','Al Sadd':'السد','Al Duhail':'الدحيل','Al Rayyan':'الريان','Al Ain':'العين','Shabab Al Ahli':'شباب الأهلي','Sharjah':'الشارقة',
'Hamburg SV':'هامبورغ','Schalke 04':'شالكه','1. FC Union Berlin':'يونيون برلين','Ajax':'أياكس','PSV':'آيندهوفن','Feyenoord':'فينورد','Porto':'بورتو','Benfica':'بنفيكا','Sporting CP':'سبورتينغ لشبونة','Celtic':'سيلتيك','Rangers':'رينجرز','Galatasaray':'غلطة سراي','Fenerbahce':'فنربخشة','Fenerbahçe':'فنربخشة','Besiktas':'بشكتاش','Beşiktaş':'بشكتاش','Flamengo':'فلامنغو','Palmeiras':'بالميراس','Boca Juniors':'بوكا جونيورز','River Plate':'ريفر بليت','Urawa Red Diamonds':'أوراوا ريد دايموندز'
};
const arabic=(team)=>team?.name_ar||AR[team?.name]||team?.short_name_ar||AR[team?.short_name]||team?.name||team?.short_name||'';
const makeImage=(src,alt,cls)=>{const img=document.createElement('img');img.src=src;img.alt=alt;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.className=cls||'';img.onerror=()=>{img.hidden=true};return img};
const init=()=>{
 const area=document.querySelector('.sloom-main-match-area'),leaguesRoot=document.getElementById('leagues');
 if(!area||!leaguesRoot||document.getElementById('sloomFootbleuToolbar'))return;
 const toolbar=document.createElement('div');toolbar.id='sloomFootbleuToolbar';
 const leagueRail=document.createElement('nav');leagueRail.id='sloomFootbleuLeagues';leagueRail.setAttribute('aria-label','الدوريات والبطولات');
 const clubRail=document.createElement('nav');clubRail.id='sloomFootbleuClubs';clubRail.setAttribute('aria-label','شعارات الأندية');
 const actions=document.createElement('div');actions.id='sloomFootbleuActions';
 const install=document.createElement('button');install.type='button';install.className='sloom-rail-action';install.setAttribute('aria-label','تنزيل التطبيق');install.title='تنزيل التطبيق';install.textContent='⇩';
 const notify=document.createElement('button');notify.type='button';notify.className='sloom-rail-action';notify.setAttribute('aria-label','تنبيهات المباريات');notify.title='تنبيهات المباريات';notify.textContent='♧';
 actions.append(install,notify);toolbar.append(leagueRail,clubRail,actions);
 area.insertBefore(toolbar,area.querySelector('.section-head')?.nextSibling||area.firstChild);
 const clickExisting=id=>{const el=document.getElementById(id);if(el)el.click();else if(id==='installApp'&&'serviceWorker'in navigator)alert('يمكن تثبيت الموقع من قائمة المتصفح إذا كان مؤهلاً.')};
 install.addEventListener('click',()=>clickExisting('installApp'));notify.addEventListener('click',()=>clickExisting('enableNotifications'));
 const renderFromData=data=>{
  const entries=Object.entries(data?.leagues||{});
  const registry=entries.map(([id,l])=>({id,name:l.name||id,logo:safeImage(l.logo||l.league_logo),matches:l.matches||[],teams:l.teams||[]}));
  const allButton=document.createElement('button');allButton.type='button';allButton.className='sloom-league-rail-item sloom-all-leagues';allButton.textContent='كل الدوريات';allButton.addEventListener('click',()=>{[...leaguesRoot.querySelectorAll('.league')].forEach(el=>el.hidden=false);leagueRail.querySelectorAll('button').forEach(x=>x.classList.toggle('is-selected',x===allButton));});
  leagueRail.replaceChildren(allButton,...registry.slice(0,30).map(item=>{
   const b=document.createElement('button');b.type='button';b.className='sloom-league-rail-item';b.title=item.name;b.setAttribute('aria-label',item.name);
   if(item.logo)b.append(makeImage(item.logo,'شعار '+item.name,'sloom-competition-emblem'));
   else{const fallback=document.createElement('span');fallback.className='sloom-league-emblem-fallback';fallback.textContent='🏆';fallback.setAttribute('aria-label','شعار البطولة غير متوفر من المصدر');b.append(fallback)}
   const label=document.createElement('span');label.textContent=item.name;label.dir='auto';b.append(label);
   b.addEventListener('click',()=>{const all=[...leaguesRoot.querySelectorAll('.league')];const target=all.find(el=>{const h=el.querySelector('.league-title b')||el.querySelector('h2,h3,.league-title,strong');const title=(h?.textContent||'').replace(/\\s+/g,' ').trim();const wanted=String(item.name||'').replace(/\\s+/g,' ').trim();return !!title&&!!wanted&&(title===wanted||title.includes(wanted)||wanted.includes(title))});if(!target)return;all.forEach(el=>el.hidden=el!==target);leagueRail.querySelectorAll('button').forEach(x=>x.classList.toggle('is-selected',x===b));target.scrollIntoView({behavior:'smooth',block:'start'});});
   return b;
  }));
  const clubs=new Map();
  registry.forEach(league=>{
   league.teams.forEach(t=>{const src=safeImage(t.logo);if(src&&t.name)clubs.set(t.id||t.name,{src,name:arabic(t),original:t.name})});
   league.matches.forEach(m=>['home','away'].forEach(side=>{const t=m[side]||{},src=safeImage(t.logo);if(src&&t.name)clubs.set(t.id||t.name,{src,name:arabic(t),original:t.name})}));
  });
  const list=[...clubs.values()].slice(0,48);
  clubRail.replaceChildren(...list.map(item=>{
   const b=document.createElement('button');b.type='button';b.className='sloom-club-rail-item';b.title=item.original;b.setAttribute('aria-label',item.name);
   b.append(makeImage(item.src,'شعار '+item.name,'sloom-club-emblem'));
   const label=document.createElement('span');label.textContent=item.name;label.dir='auto';b.append(label);
   b.addEventListener('click',()=>{const directory=[...document.querySelectorAll('#teamsDirectory [data-club]')];const profile=directory.find(el=>el.dataset.club===item.original)||directory.find(el=>el.textContent.trim()===item.name);if(profile){profile.click();return;}const target=[...document.querySelectorAll('#leagues .match,[data-team-id]')].find(el=>el.textContent.includes(item.original)||el.getAttribute('data-team-id')===item.original);target?.scrollIntoView({behavior:'smooth',block:'center'});});
   return b;
  }));
  clubRail.hidden=!list.length;
 };
 const load=async()=>{try{const res=await fetch('./data.json?rails='+Date.now(),{cache:'no-store'});if(!res.ok)throw Error('data');renderFromData(await res.json())}catch(_){leagueRail.replaceChildren();clubRail.replaceChildren()}};
 load();window.setInterval(load,5*60*1000);
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();