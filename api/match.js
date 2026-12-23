export default async function handler(req,res){
 res.setHeader("Cache-Control","private, no-store");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({error:"استخدم GET."});}
 const raw=String(req.query?.event||"").trim().replace(/^api-football-/,"");
 if(!/^\d{1,15}$/.test(raw))return res.status(400).json({error:"معرّف المباراة غير صالح."});
 const key=String(process.env.API_FOOTBALL_KEY||"").trim();
 if(!key)return res.status(503).json({error:"تفاصيل المباراة غير متاحة: مفتاح API-Football غير مضبوط على الخادم."});
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const url="https://v3.football.api-sports.io/fixtures?id="+encodeURIComponent(raw);
  const response=await fetch(url,{signal:controller.signal,headers:{"x-apisports-key":key,"Accept":"application/json"}});
  if(!response.ok)return res.status(response.status===404?404:502).json({error:"تعذر جلب تفاصيل المباراة من API-Football."});
  const payload=await response.json();
  if(payload.errors&&Object.keys(payload.errors).length)return res.status(502).json({error:"أعاد API-Football خطأ في طلب تفاصيل المباراة."});
  const item=(payload.response||[])[0];
  if(!item)return res.status(404).json({error:"لا توجد تفاصيل لهذه المباراة في API-Football."});
  const fixture=item.fixture||{},teams=item.teams||{},goals=item.goals||{},league=item.league||{},status=fixture.status||{};
  return res.status(200).json({
   event:"api-football-"+raw,provider:"API-Football",
   league:{id:league.id||null,name:league.name||"",logo:league.logo||""},
   date:fixture.date||null,venue:fixture.venue?.name||"",
   status:status.long||status.short||"",status_short:status.short||"",
   elapsed:status.elapsed??null,home:{name:teams.home?.name||"",logo:teams.home?.logo||"",score:goals.home??null},
   away:{name:teams.away?.name||"",logo:teams.away?.logo||"",score:goals.away??null},
   note:"تُعرض فقط الحقول التي أعادها API-Football؛ تفاصيل الأحداث والتشكيلات لا تُخمن عند غيابها."
  });
 }catch(error){return res.status(error.name==="AbortError"?504:502).json({error:"تعذر جلب تفاصيل المباراة حالياً."});}
 finally{clearTimeout(timer);}
}
