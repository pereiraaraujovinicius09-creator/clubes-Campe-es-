import "@/components/ui/aether-departments.css";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Link } from '@tanstack/react-router';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha | Clube Campeão World" },
      { name: "description", content: "Defina uma nova senha para sua conta do Clube Campeão World." },
      { property: "og:title", content: "Nova senha | Clube Campeão World" },
      { property: "og:description", content: "Defina uma nova senha para sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

export function ResetPassword() {
  const navigate = useNavigate();
  const { ready, user, recovery } = useAuth();
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || !user || !recovery) return;
    setBusy(true); setMsg(null);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) setMsg('Não foi possível redefinir a senha. Solicite um novo link se ele expirou.');
      else { setMsg('Senha atualizada.'); await navigate({ to: '/', replace: true }); }
    } catch { setMsg('Falha de conexão. Tente novamente.'); }
    finally { setBusy(false); }
  };
  return (
    <main className="reboot-auth reboot-auth-single ae-access" data-aether="access">
      <form className="reboot-auth-form" onSubmit={submit}>
        <h1 className="auth-title">Definir nova senha</h1>
        {ready && (!user || !recovery) ? <><p className="auth-msg" role="alert">Abra o link de recuperação enviado ao seu e-mail. Se ele expirou, solicite outro.</p><Link to="/auth" className="auth-link">Solicitar novo link</Link></> : <><input className="auth-input" type="password" required minLength={6} placeholder="Nova senha" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        <Button className="auth-btn" disabled={busy || !ready} type="submit">{busy ? "Salvando…" : "Salvar senha"}</Button></>}
        {msg && <p className="auth-msg">{msg}</p>}
      </form>
    </main>
  );
}
