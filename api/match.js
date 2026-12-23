export default async function handler(req,res){
 res.setHeader("Cache-Control","public, s-maxage=120, stale-while-revalidate=180");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({error:"استخدم GET."});}
 const raw=String(req.query?.event||"").trim().replace(/^api-football-/,"");
 if(!/^[0-9]{1,15}$/.test(raw))return res.status(400).json({error:"معرّف المباراة غير صالح."});
 const key=String(process.env.API_FOOTBALL_KEY||"").trim();
 if(!key)return res.status(503).json({error:"تفاصيل المباراة غير متاحة: مفتاح API-Football غير مضبوط على الخادم."});
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),14000);
 const headers={"x-apisports-key":key,"Accept":"application/json"};
 const get=async(endpoint)=>{
  const response=await fetch("https://v3.football.api-sports.io/"+endpoint,{signal:controller.signal,headers});
  if(!response.ok)throw new Error("API-Football HTTP "+response.status);
  const payload=await response.json();
  if(payload.errors&&Object.keys(payload.errors).length)throw new Error("API-Football rejected request");
  return Array.isArray(payload.response)?payload.response:[];
 };
 try{
  const id=encodeURIComponent(raw);
  const [fixtures,events,lineups,statistics]=await Promise.all([
   get("fixtures?id="+id),
   get("fixtures/events?fixture="+id).catch(()=>[]),
   get("fixtures/lineups?fixture="+id).catch(()=>[]),
   get("fixtures/statistics?fixture="+id).catch(()=>[])
  ]);
  const item=fixtures[0];
  if(!item)return res.status(404).json({error:"لا توجد تفاصيل لهذه المباراة في API-Football."});
  const fixture=item.fixture||{},teams=item.teams||{},goals=item.goals||{},league=item.league||{},status=fixture.status||{};
  return res.status(200).json({
   event:"api-football-"+raw,provider:"API-Football",
   league:{id:league.id||null,name:league.name||"",logo:league.logo||""},
   date:fixture.date||null,venue:fixture.venue?.name||"",
   status:status.long||status.short||"",status_short:status.short||"",elapsed:status.elapsed??null,
   home:{name:teams.home?.name||"",logo:teams.home?.logo||"",score:goals.home??null},
   away:{name:teams.away?.name||"",logo:teams.away?.logo||"",score:goals.away??null},
   events,lineups,statistics,
   note:"تُعرض فقط الحقول التي أعادها API-Football؛ لا يتم تخمين الأحداث أو التشكيلات أو الإحصائيات."
  });
 }catch(error){
  return res.status(error.name==="AbortError"?504:502).json({error:error.message==="API-Football HTTP 429"?"تم بلوغ حد الطلبات مؤقتاً؛ حاول لاحقاً.":"تعذر جلب تفاصيل المباراة من API-Football حالياً."});
 }finally{clearTimeout(timer);}
}
