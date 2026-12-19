import "@/components/aether/sharingan-access.css";
import {AetherMark} from "@/components/ui/aether-brand";

import { createFileRoute, useNavigate, Outlet, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authReturnUrl } from '@/lib/auth-navigation';
import { startGoogleLogin,beginNativeEmailFlow,cancelNativeEmailFlow } from '@/lib/native-google-auth';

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

  return (
    <main className="sg-access" data-sharingan-screen="access" data-aether="access">
      <header className="sg-access-top"><AetherMark size={24}/><b>CLUB CHAMPIONS <small>BLUE ECLIPSE</small></b><button type="button" onClick={()=>void navigate({to:"/"})}>Voltar ao jogo</button></header>
      <div className="sg-access-grid"><aside className="sg-access-intro"><small>CONTA / 01</small><h2>Seu clube.<br/>Sua história.</h2><p>Carreiras e recompensas sincronizadas com sua conta.</p><div className="sg-access-mark"><AetherMark size={76}/></div></aside>
      <form className="sg-access-form" onSubmit={submit}><nav aria-label="Acesso à conta">{([["signin","Entrar"],["signup","Cadastrar"],["forgot","Recuperar"]] as const).map(([id,label])=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>{setMode(id);setMsg(null);}}>{label}</button>)}</nav>
      <div className="sg-access-scroll"><h1>{mode==="signup"?"Crie sua conta":mode==="forgot"?"Recuperar senha":"Bem-vindo de volta"}</h1><p>{mode==="signup"?"Proteja suas carreiras e recompensas.":mode==="forgot"?"Informe o e-mail para receber o link.":"Entre para sincronizar seu progresso."}</p>
      <label>E-mail<input type="email" required aria-label="E-mail" placeholder="Seu e-mail" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>
      {mode!=="forgot"&&<label>Senha<input type="password" required minLength={6} aria-label="Senha" placeholder="Sua senha" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="signup"?"new-password":"current-password"}/></label>}
      {(msg||sessionError)&&<p role="alert" className="sg-access-alert">{msg||sessionError}</p>}
      {mode!=="forgot"&&<button type="button" className="sg-google" disabled={busy||!ready} onClick={()=>void social()}>Continuar com Google</button>}
      </div><footer><button className="sg-access-primary" disabled={busy||!ready} type="submit">{busy?"Aguarde…":mode==="signup"?"Criar conta":mode==="forgot"?"Enviar link":"Entrar"}</button>{mode==="signin"&&<button type="button" onClick={()=>{setMode("forgot");setMsg(null);}}>Esqueci a senha</button>}</footer></form></div>
    </main>
  );
}
