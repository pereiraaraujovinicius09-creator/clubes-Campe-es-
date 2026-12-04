import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Game } from "@/components/game/game";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { getActiveSlot } from "@/lib/game/career-slots";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Clube Campeão World | Gestão de futebol" },
      { name: "description", content: "Gerencie seu clube por várias temporadas, dispute ligas e mata-matas e acompanhe transferências e evolução dos jogadores." },
      { property: "og:title", content: "Clube Campeão World | Gestão de futebol" },
      { property: "og:description", content: "Gerencie seu clube por várias temporadas, dispute ligas e mata-matas e acompanhe transferências e evolução dos jogadores." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!ready) return;
    const slot = getActiveSlot();
    if (!slot) {
      navigate({ to: "/career-select" });
    }
  }, [ready, navigate]);

  if (!ready) return <div className="g-loading"><div className="g-spinner" /></div>;
  const slot = getActiveSlot();
  if (!slot) return null;

  return (
    <>
      <Game key={user?.id ?? "guest"} slotId={slot} userId={user?.id ?? null} />
      <div className="account-chip">
        {user ? (
          <button onClick={() => supabase.auth.signOut()}>Sair</button>
        ) : (
          <Link to="/auth" title="Entre para salvar na nuvem">Entrar</Link>
        )}
      </div>
    </>
  );
}
