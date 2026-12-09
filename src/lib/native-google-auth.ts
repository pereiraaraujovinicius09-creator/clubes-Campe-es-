import { supabase } from '@/integrations/supabase/client';
import { authReturnUrl } from './auth-navigation';
export const NATIVE_AUTH_REDIRECT='com.clubecampeao.world://auth/callback';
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
 lastCode='';
 try{
  const {data,error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:NATIVE_AUTH_REDIRECT,skipBrowserRedirect:true}});
  if(error||!data.url)throw error??new Error('Missing Google URL');
  await openBrowser(data.url);
 }catch(e){localStorage.removeItem(pendingKey);throw e;}
}
export async function finishNativeGoogleLogin(raw:string){
 const cb=parseNativeGoogleCallback(raw);
 if(!cb||exchanging||cb.code&&cb.code===lastCode)return false;
 const started=Number(localStorage.getItem(pendingKey)||0);
 if(!started||Date.now()-started>30*60*1000)return false;
 if(cb.error||!cb.code){localStorage.removeItem(pendingKey);throw new Error('OAuth callback rejected');}
 exchanging=true;
 lastCode=cb.code;
 try{
  const {data,error}=await supabase.auth.exchangeCodeForSession(cb.code);
  if(error||!data.session)throw error??new Error('Missing session');
  return true;
 }finally{localStorage.removeItem(pendingKey);exchanging=false;}
}
