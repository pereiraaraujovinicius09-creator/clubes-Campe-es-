import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Game } from "@/components/game/game";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { getActiveSlot } from "@/lib/game/career-slots";

export const Route = createFileRoute("/career")({
  head: () => ({ meta: [{ title: "Carreira | Clube Campeão World" }] }),
  component: CareerPage,
});

function CareerPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (ready && !getActiveSlot(user?.id ?? null)) navigate({ to: "/career-select" });
  }, [ready, navigate, user?.id]);
  if (!ready) return <div className="g-loading"><div className="g-spinner" /></div>;
  const slot = getActiveSlot(user?.id ?? null);
  if (!slot) return null;
  return <>
    <Game key={user?.id ?? "guest"} slotId={slot} userId={user?.id ?? null} />
    <div className="account-chip">
      {user ? <button title="Desconectar da conta" onClick={() => supabase.auth.signOut()}>Desconectar</button> : <a href="/auth" title="Entre para salvar na nuvem">Conectar conta</a>}
    </div>
  </>;
}
