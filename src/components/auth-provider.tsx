import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { authCallbackError, clearAuthCallbackUrl } from '@/lib/auth-navigation';
import {nativeRecoveryPending,clearNativeRecovery} from '@/lib/native-google-auth';

type AuthState = { session: Session | null; user: User | null; ready: boolean; error: string | null; recovery: boolean; signOut: () => Promise<void> };
const AuthContext = createContext<AuthState | null>(null);

function withAuthTimeout<T>(promise: Promise<T>, label: string, ms = 12000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label)), ms);
    promise.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [state, setState] = useState<Omit<AuthState, 'signOut'>>({ session: null, user: null, ready: false, error: null, recovery: false });

  useEffect(() => {
    let disposed = false;
    let revision = 0;
    let identity: string | null = null;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const publish = (session: Session | null, user: User | null, error: string | null = null) => {
      if (disposed) return;
      if (identity !== (user?.id ?? null)) { queryClient.clear(); identity = user?.id ?? null; }
      setState(previous => ({ ...previous, session, user, ready: true, error }));
    };
    const validate = async () => {
      const current = ++revision;
      try {
        // getSession initializes the SDK and consumes OAuth/email callback URLs.
        const { data, error } = await withAuthTimeout(supabase.auth.getSession(), 'A conexão com o serviço de login demorou demais. Tente novamente.');
        if (disposed || current !== revision) return;
        if (error) { publish(null, null, 'Não foi possível recuperar a sessão. Tente novamente.'); return; }
        if (!data.session) { publish(null, null); return; }
        // Never derive account access from cached user metadata alone.
        const verified = await withAuthTimeout(supabase.auth.getUser(), 'Não foi possível validar sua conta. Verifique a conexão e tente novamente.');
        if (disposed || current !== revision) return;
        if (verified.error || !verified.data.user) { publish(null, null, 'Não foi possível validar sua sessão. Verifique a conexão ou entre novamente.'); return; }
        publish(data.session, verified.data.user);
      } catch {
        if (!disposed && current === revision) publish(null, null, 'Não foi possível conectar para validar sua sessão. Tente novamente.');
      }
    };
    const onRecovery=()=>setState(previous=>({...previous,recovery:true}));
    if(nativeRecoveryPending())onRecovery();
    window.addEventListener('ccw-native-recovery',onRecovery);
    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'USER_UPDATED') {clearNativeRecovery();setState(previous => ({ ...previous, recovery: false }));}
      if (event === 'PASSWORD_RECOVERY') setState(previous => ({ ...previous, recovery: true }));
      if (event === 'SIGNED_OUT') {clearNativeRecovery();
        revision++;
        void queryClient.cancelQueries(); queryClient.clear(); identity = null;
        publish(null, null);
        setState(previous => ({ ...previous, recovery: false }));
        void navigate({ to: '/auth', replace: true });
        return;
      }
      if (!['SIGNED_IN', 'USER_UPDATED', 'PASSWORD_RECOVERY'].includes(event)) return;
      // Auth SDK callbacks hold an internal lock: do not await other auth calls inside them.
      const timer = setTimeout(() => { timers.delete(timer); void validate(); }, 0);
      timers.add(timer);
    });
    const bootstrap = async () => {
      const url = new URL(window.location.href);
      if (authCallbackError(url.href)) { publish(null, null, 'O acesso não foi concluído. Solicite um novo link ou tente entrar novamente.'); clearAuthCallbackUrl(); return; }
      const tokenHash = url.searchParams.get('token_hash');
      const type = url.searchParams.get('type');
      if (tokenHash && (type === 'email' || type === 'signup' || type === 'recovery')) {
        const result = await withAuthTimeout(supabase.auth.verifyOtp({ token_hash: tokenHash, type }), 'A confirmação da conta demorou demais. Tente novamente.');
        if (result.error) { publish(null, null, 'Este link expirou ou já foi utilizado. Solicite um novo link.'); clearAuthCallbackUrl(); return; }
        if (type === 'recovery') setState(previous => ({ ...previous, recovery: true }));
      }
      await validate();
      if (!disposed) clearAuthCallbackUrl();
    };
    void bootstrap().catch(() => publish(null, null, 'Não foi possível concluir o acesso. Tente novamente.'));
    return () => { disposed = true; revision++; timers.forEach(clearTimeout); window.removeEventListener('ccw-native-recovery',onRecovery); subscription.subscription.unsubscribe(); };
  }, [queryClient, navigate]);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    const result = await supabase.auth.signOut({ scope: 'local' });
    if (result.error) throw result.error;
    setState({ session: null, user: null, ready: true, error: null, recovery: false });
    await navigate({ to: '/auth', replace: true });
  };
  return <AuthContext.Provider value={{ ...state, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider is required');
  return context;
}