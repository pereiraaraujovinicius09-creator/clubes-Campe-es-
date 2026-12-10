import { supabase } from '@/integrations/supabase/client';
import { authReturnUrl,NATIVE_CALLBACK } from './auth-navigation';
export const NATIVE_AUTH_REDIRECT=NATIVE_CALLBACK;
const flowKey='ccw-native-auth-flow';
export function beginNativeEmailFlow(flow:'signup'|'recovery'){if(import.meta.env.MODE==='android'||openBrowser){localStorage.setItem(pendingKey,String(Date.now()));localStorage.setItem(flowKey,flow);lastCode='';}}
export function cancelNativeEmailFlow(){localStorage.removeItem(pendingKey);localStorage.removeItem(flowKey);}
export function nativeRecoveryPending(){return sessionStorage.getItem('ccw-native-recovery')==='1';}
export function clearNativeRecovery(){sessionStorage.removeItem('ccw-native-recovery');}
const pendingKey='ccw-native-oauth-start';
let openBrowser:((url:string)=>Promise<unknown>)|undefined;
let exchanging=false;
let lastCode='';
export function setNativeGoogleBrowser(open:(url:string)=>Promise<unknown>){openBrowser=open;}
export function parseNativeGoogleCallback(raw:string){
 try{
  const u=new URL(raw);
  if(u.protocol!=='com.clubecampeao.world:'||u.hostname!=='auth'||u.pathname!=='/callback'||u.username||u.password||u.port)return null;
  return {code:u.searchParams.get('code'),error:u.searchParams.has('error')||new URLSearchParams(u.hash.slice(1)).has('error')};
 }catch{return null;}
}
export async function startGoogleLogin(){
 if(!openBrowser){
  const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:authReturnUrl(window.location.origin)}});
  if(error)throw error;
  return;
 }
 localStorage.setItem(pendingKey,String(Date.now()));
 localStorage.setItem(flowKey,'google');
 lastCode='';
 try{
  const {data,error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:NATIVE_AUTH_REDIRECT,skipBrowserRedirect:true}});
  if(error||!data.url)throw error??new Error('Missing Google URL');
  await openBrowser(data.url);
 }catch(e){cancelNativeEmailFlow();throw e;}
}
export async function finishNativeGoogleLogin(raw:string){
 const cb=parseNativeGoogleCallback(raw);
 if(!cb||exchanging||cb.code&&cb.code===lastCode)return false;
 const started=Number(localStorage.getItem(pendingKey)||0),flow=localStorage.getItem(flowKey)??'google';
 if(!started||Date.now()-started>(flow==='google'?30*60*1000:24*60*60*1000))throw new Error('Solicitação expirada. Abra o acesso novamente.');
 if(cb.error||!cb.code){cancelNativeEmailFlow();throw new Error('OAuth callback rejected');}
 exchanging=true;
 lastCode=cb.code;
 try{
  const {data,error}=await supabase.auth.exchangeCodeForSession(cb.code);
  if(error||!data.session)throw error??new Error('Missing session');
  if(flow==='recovery'){sessionStorage.setItem('ccw-native-recovery','1');window.dispatchEvent(new Event('ccw-native-recovery'));}
  return true;
 }finally{cancelNativeEmailFlow();exchanging=false;}
}
