import { createFileRoute, useNavigate, Outlet, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from '@/integrations/lovable';
import { authReturnUrl } from '@/lib/auth-navigation';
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

function AuthLayout() {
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
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: authReturnUrl(window.location.origin) } });
        if (error) setMsg(error.message);
        else if (!data.session) setMsg("Confira seu e-mail e confirme o cadastro pelo link enviado antes de entrar.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: authReturnUrl(window.location.origin, true) });
        setMsg(error ? error.message : "Se houver uma conta com esse e-mail, enviamos um link para redefinir a senha.");
      }
    } catch {
      setMsg("Falha de conexão. Verifique sua internet e tente novamente.");
    } finally { setBusy(false); }
  };

  const social = async (provider: 'google' | 'lovable') => {
    setBusy(true);
    setMsg(null);
    try {
      const { error } = await lovable.auth.signInWithOAuth(provider, { redirect_uri: authReturnUrl(window.location.origin) });
      if (error) setMsg("Não foi possível entrar com Google. Confira se esse acesso está habilitado e tente novamente.");
    } catch {
      setMsg("Não foi possível conectar agora. Confira sua internet e tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-shell">
      <form className="auth-card" onSubmit={submit}>
        <a className="auth-brand" href="/" aria-label="Voltar ao início"><span>CC</span><b>CLUBE CAMPEÃO <i>WORLD</i></b></a>
        <span className="auth-kicker">SUA JORNADA CONTINUA AQUI</span>
        <h1 className="auth-title">{mode === "signup" ? "Crie sua conta" : mode === "forgot" ? "Recuperar senha" : "Bem-vindo de volta"}</h1>
        <p className="auth-sub">{mode === "signup" ? "Crie seu acesso para manter suas carreiras e recompensas protegidas." : mode === "forgot" ? "Informe seu e-mail para receber o link de redefinição." : "Entre para sincronizar seu progresso e continuar de onde parou."}</p>
        <input className="auth-input" type="email" required placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        {mode !== "forgot" && (
          <input className="auth-input" type="password" required minLength={6} placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
        )}
        <Button className="auth-btn" disabled={busy || !ready} type="submit">
          {busy ? "Aguarde…" : mode === "signup" ? "Criar conta" : mode === "forgot" ? "Enviar link" : "Entrar"}
        </Button>
        {(msg || sessionError) && <p className="auth-msg" role="alert">{msg || sessionError}</p>}
        {mode !== "forgot" && (
          <>
            <div className="auth-divider">ou</div>
            <Button type="button" variant="outline" className="auth-btn-ghost" disabled={busy || !ready} onClick={() => social('google')}>Continuar com Google</Button>
            <Button type="button" variant="outline" className="auth-btn-ghost" disabled={busy || !ready} onClick={() => social('lovable')}>Entrar com Lovable</Button>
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
