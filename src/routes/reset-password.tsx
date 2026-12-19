import "@/components/aether/sharingan-access.css";
import {AetherMark} from "@/components/ui/aether-brand";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Link } from '@tanstack/react-router';
import { useAuth } from '@/hooks/useAuth';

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
    <main className="sg-access sg-access-reset" data-sharingan-screen="reset-password" data-aether="access"><header className="sg-access-top"><AetherMark size={24}/><b>CLUB CHAMPIONS <small>BLUE ECLIPSE</small></b><Link to="/auth">Voltar</Link></header><form className="sg-access-form" onSubmit={submit}><div className="sg-access-scroll"><small>SEGURANÇA DA CONTA</small><h1>Definir nova senha</h1>{ready&&(!user||!recovery)?<><p role="alert" className="sg-access-alert">Abra o link de recuperação enviado ao seu e-mail. Se ele expirou, solicite outro.</p><Link to="/auth">Solicitar novo link</Link></>:<label>Nova senha<input type="password" required minLength={6} aria-label="Nova senha" placeholder="Nova senha" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password"/></label>}{msg&&<p role="status">{msg}</p>}</div>{!(ready&&(!user||!recovery))&&<footer><button className="sg-access-primary" disabled={busy||!ready} type="submit">{busy?"Salvando…":"Salvar senha"}</button></footer>}</form></main>
  );
}
