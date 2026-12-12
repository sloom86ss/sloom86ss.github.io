/* SLOOM 365 SPORT — Highlightly archive renderer. Clips open at their original publisher. */
(()=>{'use strict';
 const host=document.getElementById('highlightlyArchiveFeed');
 if(!host)return;
 const safeUrl=value=>{try{const u=new URL(String(value||''));return u.protocol==='https:'?u.href:'';}catch(_){return'';}};
 const esc=value=>String(value||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const arabic={
  'Real Madrid':'ريال مدريد','Barcelona':'برشلونة','Manchester City':'مانشستر سيتي',
  'Manchester United':'مانشستر يونايتد','Liverpool':'ليفربول','Arsenal':'أرسنال',
  'Chelsea':'تشيلسي','Tottenham Hotspur':'توتنهام','Bayern Munich':'بايرن ميونخ',
  'Borussia Dortmund':'بوروسيا دورتموند','Inter':'إنتر ميلان','Inter Milan':'إنتر ميلان',
  'AC Milan':'ميلان','Juventus':'يوفنتوس','Napoli':'نابولي',
  'Paris Saint-Germain':'باريس سان جيرمان','Al Hilal':'الهلال','Al Nassr':'النصر',
  'Al Ittihad':'الاتحاد','Al Ahli':'الأهلي','Al Ahly':'الأهلي المصري'
 };
 const ar=name=>arabic[name]||name||'';
 const render=clips=>{
  host.replaceChildren();
  if(!Array.isArray(clips)||!clips.length){
   const empty=document.createElement('div');empty.className='empty';
   empty.textContent='لا توجد ملخصات متاحة من Highlightly حالياً. قد تتأخر المقاطع بحسب توفرها وحقوق النشر.';host.appendChild(empty);return;
  }
  clips.slice(0,40).forEach(clip=>{
   const url=safeUrl(clip.url);if(!url)return;
   const match=clip.match||{},home=ar(match.homeTeam?.name),away=ar(match.awayTeam?.name);
   const title=clip.title||([home,away].filter(Boolean).join(' × ')||'ملخص مباراة');
   const card=document.createElement('a');card.className='highlightly-card';
   card.href=url;card.target='_blank';card.rel='noopener noreferrer';
   const image=safeUrl(clip.imgUrl);
   const thumb=image?'<img loading="lazy" decoding="async" src="'+esc(image)+'" alt="">':'<div class="highlightly-thumb" aria-hidden="true">🎬</div>';
   const type=String(clip.type||'').toUpperCase()==='VERIFIED'?'مصدر موثّق':'مقطع غير موثّق';
   const teams=[home,away].filter(Boolean).join(' × ');
   card.innerHTML=thumb+'<div><b dir="auto">'+esc(teams||title)+'</b><small class="highlightly-type">'+esc(type)+'</small><small>'+esc(clip.channel||clip.source||'Highlightly')+'</small></div>';
   card.setAttribute('aria-label','فتح المقطع الأصلي: '+title);
   host.appendChild(card);
  });
 };
 const load=async()=>{
  try{
   const response=await fetch('./data.json?highlightly='+Date.now(),{cache:'no-store'});
   if(!response.ok)throw new Error('data unavailable');
   const data=await response.json();
   render(data.highlights||[]);
   const stamp=Date.parse(data.highlights_updated_at||'');
   if(Number.isFinite(stamp)){
    const note=document.createElement('small');note.style.cssText='grid-column:1/-1;color:var(--muted,#aaa);font-size:10px';
    note.textContent='آخر تحديث للمقاطع: '+new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Muscat'}).format(stamp)+' — توقيت عُمان';
    host.appendChild(note);
   }
  }catch(_){
   host.textContent='تعذر تحميل أرشيف Highlightly حالياً. ستتم إعادة المحاولة عند تحديث الصفحة.';
  }
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load();
})();