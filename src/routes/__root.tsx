import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { AuthProvider } from '@/components/auth-provider';
import appCss from "../styles.css?url";
import eliteCss from "../components/tactical-console/full-console.css?url";
import "../components/tactical-console/console.css";
import {Toaster} from "sonner";
import { Link } from "@tanstack/react-router";

import { initializeDataPackStorage } from "../lib/game/datapack";

function NotFoundComponent() { return <main className="tc-entry"><h1>Tela não encontrada</h1><Link to="/">Voltar ao menu</Link></main>; }
function ErrorComponent({ error,reset }: ErrorComponentProps) { console.error(error); return <main className="tc-entry"><h1>Não foi possível abrir a tela</h1><p>{error.message}</p><button onClick={reset}>Tentar novamente</button><Link to="/">Voltar ao menu</Link></main>; }

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Clube Campeão World | Gestão de futebol" },
      { name: "description", content: "Assuma o comando, construa seu elenco e leve seu clube ao topo." },
      { property: "og:title", content: "Clube Campeão World" },
      { property: "og:description", content: "Assuma o comando, construa seu elenco e leve seu clube ao topo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0b0b0b" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "stylesheet", href: eliteCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-icon.png" },
    ],
  }),
  shellComponent: import.meta.env.MODE === 'android' ? undefined : RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // Recupera automaticamente quando uma publicação troca os arquivos com hash
  // enquanto o navegador ainda está tentando abrir uma rota antiga.
  useEffect(() => {
    if(import.meta.env.MODE==="android")return;
    const recoveryKey = `ccw:chunk-recovery:${window.location.pathname}`;
    const previousRecovery = Number(sessionStorage.getItem(recoveryKey) || 0);
    const recoveryIsRecent = previousRecovery > 0 && Date.now() - previousRecovery < 30_000;

    // Se a página abriu normalmente, libera uma nova tentativa futura.
    const clearRecovery = window.setTimeout(() => {
      sessionStorage.removeItem(recoveryKey);
    }, 30_000);

    const recoverFromChunkError = (event: Event) => {
      event.preventDefault();
      if (recoveryIsRecent) {
        console.error("O carregamento do módulo falhou novamente após a recuperação automática.");
        return;
      }

      sessionStorage.setItem(recoveryKey, String(Date.now()));
      const retryUrl = new URL(window.location.href);
      retryUrl.searchParams.set("__ccw_chunk_retry", String(Date.now()));
      window.location.replace(retryUrl.toString());
    };

    window.addEventListener("vite:preloadError", recoverFromChunkError);
    return () => {
      window.clearTimeout(clearRecovery);
      window.removeEventListener("vite:preloadError", recoverFromChunkError);
    };
  }, []);

  useEffect(() => {
    let active = true;
    // O DataPack pode ser grande e levar tempo para expandir na memória.
    // A inicialização roda em segundo plano e nunca bloqueia a primeira tela.
    void initializeDataPackStorage()
      .then(() => {
        if (active) window.dispatchEvent(new Event("ccw-datapack-ready"));
      })
      .catch((error) => {
        console.error("DataPack storage initialization failed:", error);
        if (active) window.dispatchEvent(new Event("ccw-datapack-ready"));
      });
    return () => { active = false; };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AuthProvider><Outlet /></AuthProvider><Toaster position="top-center" theme="dark" />
    </QueryClientProvider>
  );
}
