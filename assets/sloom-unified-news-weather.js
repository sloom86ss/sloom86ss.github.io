/* SLOOM 365 SPORT — single weather-only ticker, smooth 120-second loop. */
(()=>{'use strict';
const cities=[
 {name:'مسقط',lat:23.5880,lon:58.3829},{name:'البريمي',lat:24.2509,lon:55.7931},
 {name:'الرياض',lat:24.7136,lon:46.6753},{name:'دبي',lat:25.2048,lon:55.2708},
 {name:'القاهرة',lat:30.0444,lon:31.2357},{name:'لندن',lat:51.5072,lon:-0.1276},
 {name:'مدريد',lat:40.4168,lon:-3.7038},{name:'طوكيو',lat:35.6762,lon:139.6503}
];
const condition=code=>code===0?'صحو':code<=3?'غائم جزئياً':code<=48?'ضباب':code<=67?'أمطار':code<=77?'ثلوج':code<=82?'زخات مطر':code<=86?'ثلوج':code>=95?'عواصف رعدية':'طقس متغير';
const fetchCity=async city=>{
 const url='https://api.open-meteo.com/v1/forecast?latitude='+city.lat+'&longitude='+city.lon+'&current=temperature_2m,weather_code&timezone=auto';
 const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw new Error('weather unavailable');
 const data=await response.json(),current=data.current||{};
 if(typeof current.temperature_2m!=='number')throw new Error('temperature unavailable');
 return{name:city.name,temp:Math.round(current.temperature_2m),condition:condition(current.weather_code)};
};
let weatherItems=[];
async function refreshWeather(){
 const results=await Promise.allSettled(cities.map(fetchCity));
 weatherItems=results.filter(x=>x.status==='fulfilled').map(x=>x.value);
}
function ensureTicker(){
 const section=document.getElementById('newsTicker'),track=document.getElementById('tickerTrack'),label=section?.querySelector('.ticker-label');
 if(!section||!track||!label)return;
 label.textContent='🌤️ الطقس';
 label.setAttribute('aria-label','حالة الطقس');
 const items=weatherItems.length?weatherItems:cities.slice(0,2).map(c=>({name:c.name,temp:null,condition:'جاري التحديث'}));
 const signature=items.map(x=>x.name+':'+x.temp+':'+x.condition).join('|');
 if(track.dataset.weatherSignature!==signature||!track.querySelector('.sloom-weather-item')){
  track.replaceChildren();
  const fragment=document.createDocumentFragment();
  items.forEach(item=>{
   const span=document.createElement('span');span.className='sloom-weather-item';span.dir='rtl';
   span.textContent='🌤️ '+item.name+' · '+(item.temp===null?'جاري التحديث':item.temp+'°')+' · '+item.condition;
   fragment.appendChild(span);
  });
  Array.from(fragment.children).forEach(node=>track.appendChild(node));
  Array.from(track.children).forEach(node=>track.appendChild(node.cloneNode(true)));
  track.dataset.weatherSignature=signature;
 }
 track.style.animation='sloomUnifiedTicker 120s linear infinite';
}
async function init(){
 await refreshWeather().catch(()=>{});
 ensureTicker();
 window.setInterval(ensureTicker,1500);
 window.setInterval(async()=>{await refreshWeather().catch(()=>{});ensureTicker();},15*60*1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();