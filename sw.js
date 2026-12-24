"use strict";
const CACHE="unoapp-b1v32";
const SCOPE=new URL(self.registration.scope);
const ROOT=SCOPE.pathname;
const INDEX=new URL("index.html",SCOPE).href;
const ASSETS=["manifest.json","uno-reverse-pack.jpg","sounds/index.json"];
const OPTIONAL_SOUNDS=["sounds/Paula_Big_Loser.mp3","sounds/Paula_Lost_Again_Loser.mp3","sounds/Paula_Uno_Master.mp3","sounds/Sorry%20to%20see%20you%20lose%2C%20Don.mp3"];
const buildMarker=/<meta\s+name=["']unoapp-build["']\s+content=["']b\d+v\d+["']\s*\/?\s*>/i;
async function isUnoShell(response){
  return !!response && response.ok && /text\/html/i.test(response.headers.get("content-type")||"") &&
    buildMarker.test(await response.clone().text());
}
async function freshAsset(cache,path){
  const url=new URL(path,SCOPE).href;
  const response=await fetch(url,{cache:"no-store"});
  if(!response.ok)throw new Error("Missing UnoApp asset: "+path);
  await cache.put(url,response);
}
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const shell=await fetch(INDEX,{cache:"no-store"});
    if(!await isUnoShell(shell))throw new Error("Expected UnoApp HTML, not another application");
    await cache.put(INDEX,shell.clone());
    await cache.put(SCOPE.href,shell);
    await Promise.all(ASSETS.map(path=>freshAsset(cache,path)));
    await Promise.allSettled(OPTIONAL_SOUNDS.map(path=>freshAsset(cache,path)));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    // Other apps share this origin. Never delete their caches or IndexedDB.
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>/^unoapp-b\d+v\d+$/i.test(k)&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
async function navigation(request){
  const cache=await caches.open(CACHE);
  try{
    const response=await fetch(request,{cache:"no-store"});
    if(await isUnoShell(response)){
      // Fixed canonical keys, not unbounded query-string entries.
      await cache.put(INDEX,response.clone());
      await cache.put(SCOPE.href,response.clone());
      return response;
    }
  }catch(error){}
  const fallback=await cache.match(INDEX);
  if(await isUnoShell(fallback))return fallback;
  return new Response("UnoApp is unavailable. Connect to the internet and reload the UnoApp address.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
}
self.addEventListener("fetch",event=>{
  const request=event.request;
  const url=new URL(request.url);
  // A worker may receive subresource requests outside its navigation scope.
  if(request.method!=="GET"||url.origin!==SCOPE.origin||!url.pathname.startsWith(ROOT))return;
  const relative=url.pathname.slice(ROOT.length);
  if(relative===""||relative==="index.html"){
    event.respondWith(navigation(request));
    return;
  }
  // Do not interfere with the service worker update script or unrelated resources.
  if(relative==="sw.js")return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const refresh=relative==="sounds/index.json"||relative==="manifest.json";
    if(refresh){
      try{
        const response=await fetch(request,{cache:"no-store"});
        if(response.ok)await cache.put(new URL(relative,SCOPE).href,response.clone());
        if(response.ok)return response;
      }catch(error){}
      return (await cache.match(new URL(relative,SCOPE).href))||Response.error();
    }
    const cached=await cache.match(request);
    if(cached)return cached;
    const response=await fetch(request);
    if(response.ok&&(relative.startsWith("sounds/")||relative==="uno-reverse-pack.jpg")){
      await cache.put(request,response.clone());
    }
    return response;
  })());
});
