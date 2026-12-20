import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { Capacitor, CapacitorHttp, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Dialog } from '@capacitor/dialog';
import { installPlatformServices } from '../src/lib/platform-services';
import { finishNativeGoogleLogin, setNativeGoogleBrowser,nativeRecoveryPending } from '../src/lib/native-google-auth';
import { toast } from 'sonner';
import { Route as root } from '../src/routes/__root';
import { Route as home } from '../src/routes/index';
import { Route as career } from '../src/routes/career';
import { Route as select } from '../src/routes/career-select';
import { Route as auth } from '../src/routes/auth';
import { Route as callback } from '../src/routes/auth.callback';
import { Route as reset } from '../src/routes/reset-password';
import '../src/styles.css';
import '../src/components/aether/shock-polish.css';

// Keep the original route components and game logic. Only the HTTP server routes
// are excluded from the device bundle. Requests to those routes use production.
const a = auth.update({id:'/auth',path:'/auth',getParentRoute:()=>root} as any);
const tree = root.addChildren([
  home.update({id:'/',path:'/',getParentRoute:()=>root} as any),
  career.update({id:'/career',path:'/career',getParentRoute:()=>root} as any),
  select.update({id:'/career-select',path:'/career-select',getParentRoute:()=>root} as any),
  reset.update({id:'/reset-password',path:'/reset-password',getParentRoute:()=>root} as any),
  a.addChildren([callback.update({id:'/callback',path:'/callback',getParentRoute:()=>a} as any)]),
]);
if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('GodotReplay')) {
  const plugin=registerPlugin<{open(options:{payload:string}):Promise<void>}>('GodotReplay');
  (window as Window & {ccwGodotReplay?:(payload:string)=>Promise<void>}).ccwGodotReplay=payload=>plugin.open({payload});
}
const originalFetch = window.fetch.bind(window);
const API_ORIGIN='https://clubchampions.vercel.app';
window.fetch = async (input,init) => {
 const raw=typeof input==='string'?input:input instanceof URL?input.href:input.url;
 const u=new URL(raw,window.location.href);
 if(u.origin!==location.origin||!u.pathname.startsWith('/api/football/'))return originalFetch(input,init);
 const method=init?.method??(input instanceof Request?input.method:'GET');
 const target=new URL(u.pathname+u.search,API_ORIGIN);
 if(!Capacitor.isNativePlatform()||method.toUpperCase()!=='GET')return originalFetch(target.href,init);
 const headers=new Headers(input instanceof Request?input.headers:undefined);
 new Headers(init?.headers).forEach((value,key)=>headers.set(key,value));
 const signal=init?.signal??(input instanceof Request?input.signal:undefined);
 if(signal?.aborted)throw new DOMException('Request aborted','AbortError');
 const request=CapacitorHttp.get({url:target.href,headers:Object.fromEntries(headers.entries()),responseType:'text',connectTimeout:15000,readTimeout:20000});
 let abort: (()=>void)|undefined;
 try{
  const result=signal?await Promise.race([request,new Promise<never>((_,reject)=>{abort=()=>reject(new DOMException('Request aborted','AbortError'));signal.addEventListener('abort',abort,{once:true});})]):await request;
  const body=typeof result.data==='string'?result.data:JSON.stringify(result.data);
  return new Response([204,205,304].includes(result.status)?null:body,{status:result.status,headers:{'content-type':'application/json'}});
 }finally{if(abort)signal?.removeEventListener('abort',abort);}
};
const router = createRouter({routeTree:tree,context:{queryClient:new QueryClient()},scrollRestoration:true,defaultPreloadStaleTime:0});
if(Capacitor.isNativePlatform()){
  setNativeGoogleBrowser(url=>Browser.open({url}));
  installPlatformServices({
   confirm:async(title,message)=>(await Dialog.confirm({title,message,okButtonTitle:'Confirmar',cancelButtonTitle:'Cancelar'})).value,
   prompt:async(title,message,value)=>{const result=await Dialog.prompt({title,message,inputText:value,okButtonTitle:'Confirmar',cancelButtonTitle:'Cancelar'});return result.cancelled?null:result.value;},
   openExternal:async url=>{await Browser.open({url});},
  });
  let backBusy=false;
  void App.addListener('backButton',async()=>{
   if(backBusy)return;
   if(!window.dispatchEvent(new Event('ccw-android-back',{cancelable:true})))return;
   const current=router.state.location.pathname;
   if(current!=='/'){await router.navigate({to:'/',replace:true});return;}
   backBusy=true;try{if((await Dialog.confirm({title:'Sair do jogo',message:'Deseja fechar o Clube Campeão World?',okButtonTitle:'Sair',cancelButtonTitle:'Continuar'})).value)await App.exitApp();}finally{backBusy=false;}
  });
  void App.addListener('appStateChange',({isActive})=>window.dispatchEvent(new Event(isActive?'ccw-app-resume':'ccw-app-pause')));
  const receive=async (url:string)=>{
    try{
      const handled=await finishNativeGoogleLogin(url);
      if(handled){
        await Browser.close().catch(()=>{});
        await router.navigate({to:nativeRecoveryPending()?'/reset-password':'/',replace:true});
      }
    }catch{
      await Browser.close().catch(()=>{});
      await router.navigate({to:'/auth',replace:true});
      toast.error('Não foi possível concluir o acesso. Confira o link de retorno ou solicite um novo acesso.');
    }
  };
  // Register before checking a cold launch, so callbacks are not lost.
  void App.addListener('appUrlOpen', ({url})=>{void receive(url);}).then(async()=>{
    const launch=await App.getLaunchUrl();
    if(launch?.url) await receive(launch.url);
  }).catch(()=>toast.error('Não foi possível preparar o retorno do login.'));
}
// The router may first commit an empty tree. Keep the cold-start art on top
// until the game has rendered its first real screen.
const rootNode = document.getElementById("root")!;
const boot = rootNode.querySelector(".aether-boot");
if (boot) {
  rootNode.after(boot);
  const painted = new MutationObserver(() => {
    if (!rootNode.childElementCount) return;
    painted.disconnect();
    boot.remove();
  });
  painted.observe(rootNode, {childList: true});
}
createRoot(rootNode).render(<RouterProvider router={router}/>);
