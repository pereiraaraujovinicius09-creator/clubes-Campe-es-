import {describe,it,expect,vi} from 'vitest';
vi.mock('@/integrations/supabase/client',()=>({supabase:{}}));
import {NATIVE_AUTH_REDIRECT,parseNativeGoogleCallback} from './native-google-auth';
describe('native Google callback',()=>{
 it('accepts the exact registered callback and code',()=>expect(parseNativeGoogleCallback(NATIVE_AUTH_REDIRECT+'?code=abc')).toEqual({code:'abc',error:false}));
 it('rejects localhost, unrelated hosts and paths',()=>{
  for(const u of ['https://localhost/auth/callback?code=x','com.clubecampeao.world://evil/callback?code=x','com.clubecampeao.world://auth/other?code=x','com.clubecampeao.world://user@auth/callback?code=x'])expect(parseNativeGoogleCallback(u)).toBeNull();
 });
 it('recognizes cancellation',()=>expect(parseNativeGoogleCallback(NATIVE_AUTH_REDIRECT+'?error=access_denied')?.error).toBe(true));
});
