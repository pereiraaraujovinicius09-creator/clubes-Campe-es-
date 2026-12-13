import { createFileRoute, useNavigate, Outlet, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authReturnUrl } from '@/lib/auth-navigation';
import { startGoogleLogin,beginNativeEmailFlow,cancelNativeEmailFlow } from '@/lib/native-google-auth';
import {Panel} from '@/components/tactical-console/primitives';
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar | Clube Campeão World" },
      { name: "description", content: "Entre ou crie sua conta para salvar sua carreira no Clube Campeão World." },
      { property: "og:title", content: "Entrar | Clube Campeão World" },
      { property: "og:description", content: "Entre ou crie sua conta para salvar sua carreira." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthLayout,
});

type Mode = "signin" | "signup" | "forgot";

export function AuthLayout() {
  const pathname = useLocation({ select: location => location.pathname });
  return <>{pathname === '/auth' && <AuthPage />}<Outlet /></>;
}

export function AuthPage() {
  const navigate = useNavigate();
  const { user, ready, error: sessionError, recovery } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => { if (ready && user) void navigate({ to: recovery ? '/reset-password' : '/', replace: true }); }, [ready, user, recovery, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) setMsg("E-mail ou senha incorretos. Confira os dados ou use “Esqueci a senha” para recuperar seu acesso.");
      } else if (mode === "signup") {
        beginNativeEmailFlow('signup');
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: authReturnUrl(window.location.origin) } });
        if (error) {cancelNativeEmailFlow();setMsg(error.message);}
        else if (!data.session) setMsg("Confira seu e-mail e confirme o cadastro pelo link enviado antes de entrar.");
      } else {
        beginNativeEmailFlow('recovery');
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: authReturnUrl(window.location.origin, true) });
        if(error)cancelNativeEmailFlow();
        setMsg(error ? error.message : "Se houver uma conta com esse e-mail, enviamos um link para redefinir a senha.");
      }
    } catch {
      setMsg("Falha de conexão. Verifique sua internet e tente novamente.");
    } finally { setBusy(false); }
  };

  const social = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await startGoogleLogin();
    } catch {
      setMsg("Não foi possível iniciar o acesso Google. Confira sua conexão e tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return <main className="tc-entry"><header className="tc-entry-header"><h1>CLUB CHAMPIONS / CONTA</h1><button onClick={()=>void navigate({to:"/"})}>Voltar</button></header><div className="tc-entry-main"><Panel title="Sua carreira, sua conta"><div className="tc-brand-hero"><small>TACTICAL CONSOLE</small><h2>Domine o jogo.</h2><p>Entre para sincronizar os seus saves.</p></div><button onClick={social} disabled={busy||!ready}>Continuar com Google</button></Panel><Panel title={mode==="signin"?"Entrar":mode==="signup"?"Criar conta":"Recuperar senha"}><div className="tc-switch">{(["signin","signup","forgot"] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>{setMode(m);setMsg(null);}}>{m==="signin"?"Entrar":m==="signup"?"Cadastro":"Recuperar"}</button>)}</div><form className="tc-form" onSubmit={submit}><label>E-mail<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>{mode!=="forgot"&&<label>Senha<input type="password" required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="signup"?"new-password":"current-password"}/></label>}<button className="tc-primary" disabled={busy||!ready}>{busy?"Processando…":mode==="forgot"?"Enviar recuperação":mode==="signup"?"Cadastrar":"Entrar"}</button></form>{(msg||sessionError)&&<p role="status">{msg??sessionError}</p>}</Panel></div></main>;
}
