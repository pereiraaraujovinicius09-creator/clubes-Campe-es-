import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { Capacitor, CapacitorHttp, registerPlugin } from '@capacitor/core';
import { Route as root } from '../src/routes/__root';
import { Route as home } from '../src/routes/index';
import { Route as career } from '../src/routes/career';
import { Route as select } from '../src/routes/career-select';
import { Route as auth } from '../src/routes/auth';
import { Route as callback } from '../src/routes/auth.callback';
import { Route as reset } from '../src/routes/reset-password';
import '../src/styles.css';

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
window.fetch = async (input, init) => {
  const request = new Request(input, init);
  const u = new URL(request.url);
  if (u.origin === location.origin && u.pathname.startsWith('/api/football/')) {
    u.protocol='https:';u.host='clubchampions.vercel.app';u.port='';
    if (Capacitor.isNativePlatform() && request.method === 'GET') {
      const response = await CapacitorHttp.get({url:u.href,headers:Object.fromEntries(request.headers.entries()),responseType:'text'});
      const body=typeof response.data==='string'?response.data:JSON.stringify(response.data);
      return new Response(body,{status:response.status,headers:{'content-type':'application/json'}});
    }
    return originalFetch(new Request(u.href,request));
  }
  return originalFetch(input,init);
};
const router = createRouter({routeTree:tree,context:{queryClient:new QueryClient()},scrollRestoration:true,defaultPreloadStaleTime:0});
createRoot(document.getElementById('root')!).render(<RouterProvider router={router}/>);
