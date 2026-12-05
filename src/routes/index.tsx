import { createFileRoute } from "@tanstack/react-router";
import { HomeScreen } from "@/components/home/home-screen";

export function HomeRouteComponent() { return <HomeScreen />; }

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Clube Campeão World | Início" },
      { name: "description", content: "Entre no universo Clube Campeão World: carreiras, desafios diários e recompensas Bux." },
      { property: "og:title", content: "Clube Campeão World" },
      { property: "og:description", content: "Carreiras, desafios e recompensas em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomeRouteComponent,
});
