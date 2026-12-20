(()=>{'use strict';
const KEY='sloom365-language';
const dict={
'الرئيسية':'Home','مباريات اليوم':'Today','مباريات الغد':'Tomorrow','ترتيب الأندية':'Club standings','الأندية والمنتخبات':'Clubs & national teams','الأخبار':'News','ملخصات برشلونة · ScoreBat':'Barcelona highlights · ScoreBat',
'تنزيل التطبيق':'Install app','تفعيل التنبيهات':'Enable notifications','مباريات الأمس':'Yesterday','المباريات والنتائج':'Matches & results','كرة القدم العالمية':'World football',
'المباريات المباشرة الآن':'Live matches now','جارٍ التحقق…':'Checking…','إشعارات المباريات':'Match alerts','الأهداف · نهاية الشوط الأول · نهاية المباراة':'Goals · Half-time · Full-time',
'ستظهر هنا التنبيهات عند رصد أحداث جديدة.':'Alerts appear here when new match events are detected.',
'اختر فريقك المفضل لوصول إشعارات الأهداف حتى عند إغلاق الموقع':'Choose your favourite team to receive goal alerts, even when the site is closed',
'اختر النادي أو المنتخب':'Choose a club or national team','تفعيل إشعارات الفريق':'Enable team alerts',
'مجاني — اختر فريقك ثم فعّل التنبيهات.':'Free — choose your team, then enable alerts.',
'ملعب SLOOM':'SLOOM Stadium','الأخبار الرياضية':'Sports news','شريط أخبار كرة القدم':'Football news ticker',
'الأخبار العاجلة وآخر الأخبار الرياضية — سلوم 365 سبورت':'Breaking and latest sports news — SLOOM 365 SPORT',
'جارٍ تحميل آخر الأخبار الرياضية…':'Loading the latest sports news…',
'المباريات':'Matches','فريقي المفضل':'My team','التشكيلات':'Lineups','شات سلوم AI':'SLOOM AI',
'اختر لغة الموقع':'Choose site language','العربية':'Arabic','الإنجليزية':'English','حفظ':'Save','إغلاق':'Close',
'اختر مباراة من القائمة لعرض تفاصيلها ومصادرها الرسمية المتاحة':'Select a match to view its details and available official sources',
'استعراض المباريات':'Browse matches','لا يتم تشغيل بث غير موثّق أو روابط غير رسمية':'Unverified streams and unofficial links are not played',
'شاشة العرض الرئيسية':'Main display screen','مركز المباريات':'Match centre',
'بحث':'Search','ابحث عن النادي...':'Search for a club...','اختر ناديك':'Choose your club',
'اختر ناديك مباشرة من شعاره، ثم اصنع تشكيلتك بالطريقة التي تريدها.':'Choose your club by its crest, then build your lineup your way.',
'العودة للمباريات':'Back to matches','ابحث عن لاعب...':'Search for a player...','إضافة':'Add','حفظ التشكيلة':'Save lineup','مشاركة':'Share','مسح التشكيلة':'Clear lineup',
'تشكيلتك الخاصة':'Your lineup','خطة اللعب':'Formation','تغيير النادي':'Change club',
'آخر أخبار كرة القدم':'Latest football news','أخبار عربية من مصادر رياضية موثوقة، مرتبة من الأحدث إلى الأقدم. لا نعرض الأخبار التي تجاوز عمرها 12 ساعة.':'Arabic news from trusted sports sources, newest first. Stories older than 12 hours are not shown.',
'ابحث في عناوين الأخبار...':'Search news headlines...','ابحث في الأخبار':'Search news','تصنيفات الأخبار':'News categories','الكل':'All','أخبار':'News','انتقالات':'Transfers',
'جارٍ تحميل الأخبار...':'Loading news...','جارٍ تحميل أحدث الأخبار...':'Loading the latest news...','المحتوى من المصادر الأصلية؛ اضغط على الخبر لقراءة التقرير كاملاً لدى الناشر.':'Content is from original sources. Open a story to read the full report from its publisher.',
'اختر لاعباً لإضافته إلى التشكيلة.':'Choose a player to add to the lineup.','تشكيلة النادي':'Club lineup','إضافة لاعب يدوياً':'Add a player manually',
'تم حفظ التشكيلة على هذا الجهاز.':'Lineup saved on this device.','لا توجد قائمة لاعبين منشورة حالياً.':'No published player roster is currently available.',
'الأندية المتاحة:':'Available clubs:','اختر لاعباً من القائمة.':'Choose a player from the list.'
};
const attrMap={'aria-label':{'القائمة الرئيسية':'Main navigation','التنقل الرئيسي':'Main navigation','شريط أخبار كرة القدم':'Football news ticker','اختيار يوم المباريات':'Choose match day','اختر لغة الموقع':'Choose site language'}};
function apply(lang){
 const en=lang==='en';document.documentElement.lang=en?'en':'ar';document.documentElement.dir=en?'ltr':'rtl';document.body.classList.toggle('sloom-language-en',en);
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let node;
 while((node=walker.nextNode())){const parent=node.parentElement;if(!parent||parent.closest('script,style,textarea,input,select,option,[data-no-translate]'))continue;
 const raw=node.nodeValue.trim();if(!raw)continue;
 if(en&&dict[raw]){if(!node.__sloomAr)node.__sloomAr=raw;node.nodeValue=node.nodeValue.replace(raw,dict[raw]);}
 else if(!en&&node.__sloomAr){node.nodeValue=node.nodeValue.replace(node.nodeValue.trim(),node.__sloomAr);}
 }
 document.querySelectorAll('[aria-label]').forEach(el=>{const ar=el.getAttribute('data-sloom-ar-label')||el.getAttribute('aria-label');if(en&&attrMap['aria-label'][ar]){el.dataset.sloomArLabel=ar;el.setAttribute('aria-label',attrMap['aria-label'][ar]);}else if(!en&&el.dataset.sloomArLabel)el.setAttribute('aria-label',el.dataset.sloomArLabel);});
 document.querySelectorAll('[data-sloom-language-option]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sloomLanguageOption===lang)));
 const toggle=document.getElementById('sloomLanguageToggle');if(toggle)toggle.textContent=en?'🌐 English':'🌐 اللغة';
 try{localStorage.setItem(KEY,lang)}catch(_){}
}
function init(){
 const toggle=document.getElementById('sloomLanguageToggle'),menu=document.getElementById('sloomLanguageMenu');if(!toggle||!menu)return;
 toggle.addEventListener('click',()=>{const open=menu.hidden;menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));});
 menu.querySelectorAll('[data-sloom-language-option]').forEach(b=>b.addEventListener('click',()=>{apply(b.dataset.sloomLanguageOption);menu.hidden=true;toggle.setAttribute('aria-expanded','false');}));
 let saved='ar';try{saved=localStorage.getItem(KEY)||'ar'}catch(_){}apply(saved);
 let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;const lang=document.documentElement.lang==='en'?'en':'ar';if(lang==='en')apply('en')})}).observe(document.getElementById('home')||document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();