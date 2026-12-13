import "@/components/ui/aether-departments.css";
import "@/components/aether/matchday-departments.css";
import {AetherMark} from "@/components/ui/aether-brand";
import "@/components/ui/future-console.css";
import "@/components/ui/console-layout.css";
import { createFileRoute, useNavigate, Outlet, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authReturnUrl } from '@/lib/auth-navigation';
import { startGoogleLogin,beginNativeEmailFlow,cancelNativeEmailFlow } from '@/lib/native-google-auth';
import { Button } from '@/components/ui/button';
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
    <main className="md26-auth cc95-auth reboot-auth cc-mobile-auth cc-fc-auth cc86-auth ae-access" data-aether="access"><aside className="reboot-auth-art nx-access-art"><header><TrophyBrand/><small>MATCHDAY / WORLD</small></header><div><small>CLUB CHAMPIONS</small><h2>O FUTEBOL<br/><em>É SEU.</em></h2><p>Seu progresso. Sua história.</p></div><button type="button" onClick={()=>void navigate({to:"/"})}>Voltar ao jogo ›</button></aside>
      <form className="reboot-auth-form nx-access-form" onSubmit={submit}>
        <nav className="nx-access-tabs" aria-label="Acesso à conta"><button type="button" aria-pressed={mode==="signin"} onClick={()=>{setMode("signin");setMsg(null);}}>Entrar</button><button type="button" aria-pressed={mode==="signup"} onClick={()=>{setMode("signup");setMsg(null);}}>Cadastrar</button><button type="button" aria-pressed={mode==="forgot"} onClick={()=>{setMode("forgot");setMsg(null);}}>Recuperar</button></nav><span className="reboot-auth-tag">CONTA CLUBE CAMPEÃO</span>
        <h1 className="auth-title">{mode === "signup" ? "Crie sua conta" : mode === "forgot" ? "Recuperar senha" : "Bem-vindo de volta"}</h1>
        <p className="auth-sub">{mode === "signup" ? "Crie seu acesso para manter suas carreiras e recompensas protegidas." : mode === "forgot" ? "Informe seu e-mail para receber o link de redefinição." : "Entre para sincronizar seu progresso e continuar de onde parou."}</p>
        <input className="auth-input" type="email" required aria-label="E-mail" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        {mode !== "forgot" && (
          <input className="auth-input" type="password" required minLength={6} aria-label="Senha" placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
        )}
        <Button className="auth-btn" disabled={busy || !ready} type="submit">
          {busy ? "Aguarde…" : mode === "signup" ? "Criar conta" : mode === "forgot" ? "Enviar link" : "Entrar"}
        </Button>
        {(msg || sessionError) && <p className="auth-msg" role="alert">{msg || sessionError}</p>}
        {mode !== "forgot" && (
          <>
            <div className="auth-divider">ou</div>
            <Button type="button" variant="outline" className="auth-btn-ghost" disabled={busy || !ready} onClick={() => social()}>Continuar com Google</Button>
          </>
        )}
        <div className="auth-switch-row">
          <button type="button" className="auth-link" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setMsg(null); }}>
            {mode === "signup" ? "Já tenho conta" : "Criar conta"}
          </button>
          <button type="button" className="auth-link" onClick={() => { setMode(mode === "forgot" ? "signin" : "forgot"); setMsg(null); }}>
            {mode === "forgot" ? "Voltar" : "Esqueci a senha"}
          </button>
        </div>
      </form>
    </main>
  );
}

function TrophyBrand(){return <div className="ae-access-mark"><AetherMark size={48}/><b>CLUB CHAMPIONS</b></div>;}
