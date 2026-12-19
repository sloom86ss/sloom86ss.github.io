/* SLOOM KORA 365 — resilient offline shell */
const CACHE_NAME="sloom365-shell-v36";
const SHELL=["/","/index.html","/sloom360.html","/ai.html","/manifest.webmanifest","/news.html","/assets/sloom-black-gold.css","/assets/sloom-layout-v2.js","/assets/sloom-news-page.js","/assets/sloom-hero-redesign.css","/assets/sloom-live-player.css","/assets/sloom-hero-redesign.js","/assets/sloom-mobile-navigation.js","/chat.js","/assets/sloom360-logo.svg","/assets/sloom-icon-192.svg","/assets/sloom-icon-512.svg"];

self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await Promise.allSettled(SHELL.map(async path=>{
   try{const response=await fetch(path,{cache:"reload"});if(response.ok)await cache.put(path,response);}catch(_){}
  }));
  await self.skipWaiting();
 })());
});

self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("sloom365-shell-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});

self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin||url.pathname.endsWith("/data.json"))return;

 // Always prefer the current network version for pages and executable/style assets.
 const isPage=request.mode==="navigate";
 const isCode=/\.(?:js|css)(?:$|\?)/i.test(url.pathname);
 if(isPage||isCode){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request,{cache:"no-store"});
    if(response&&response.ok){
     const cache=await caches.open(CACHE_NAME);
     cache.put(request,response.clone()).catch(()=>{});
    }
    return response;
   }catch(error){
    const cached=await caches.match(request);
    if(cached)return cached;
    if(isPage){
     const shell=await caches.match("/index.html");
     if(shell)return shell;
    }
    return new Response("الاتصال غير متاح حالياً. أعد المحاولة بعد قليل.",{
     status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}
    });
   }
  })());
  return;
 }

 // Cache-first only for static media; fall back to the network.
 event.respondWith((async()=>{
  const cached=await caches.match(request);
  if(cached)return cached;
  try{
   const response=await fetch(request);
   if(response&&response.ok){const cache=await caches.open(CACHE_NAME);cache.put(request,response.clone()).catch(()=>{});}
   return response;
  }catch(error){
   return new Response("",{status:503,statusText:"Offline"});
  }
 })());
});
