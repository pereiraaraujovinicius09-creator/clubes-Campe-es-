import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Game } from "@/components/game/game";
import { ProgressLoading } from "@/components/ui/progress-loading";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useEffect } from "react";
import { getActiveSlot } from "@/lib/game/career-slots";

export const Route = createFileRoute("/career")({
  head: () => ({ meta: [{ title: "Carreira | Clube Campeão World" }, { name: "description", content: "Continue a gestão do seu clube no Clube Campeão World." }, { property: "og:title", content: "Carreira | Clube Campeão World" }, { property: "og:description", content: "Continue sua carreira de técnico." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: CareerPage,
});

export function CareerPage() {
  const { user, ready, error, signOut } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (ready && !getActiveSlot(user?.id ?? null)) navigate({ to: "/career-select" });
  }, [ready, navigate, user?.id]);
  if (!ready) return <ProgressLoading title="ABRINDO O MODO CARREIRA" description="Verificando sua sessão antes de entrar no jogo..." />;
  if (error) return <div className="g-loading"><div className="g-stack"><p>{error}</p><Button onClick={() => window.location.reload()}><span>Tentar novamente</span></Button></div></div>;
  const slot = getActiveSlot(user?.id ?? null);
  if (!slot) return null;
  return <>
    <Game key={user?.id ?? "guest"} slotId={slot} userId={user?.id ?? null} />
    <div className="account-chip">
      {user ? <Button variant="ghost" title="Desconectar da conta" onClick={() => signOut().catch(() => toast.error("Não foi possível sair da conta. Tente novamente."))}>Desconectar</Button> : <Button variant="ghost" onClick={()=>void navigate({to:"/auth"})}>Conectar conta</Button>}
    </div>
  </>;
}
