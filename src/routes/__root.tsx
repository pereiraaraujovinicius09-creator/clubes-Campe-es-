import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { Toaster } from "sonner";
import { GamePicker } from "../components/eclipse/game-picker";
import { AuthProvider } from '@/components/auth-provider';
import appCss from "../styles.css?url";
import "../components/game/mobile-game.css";
import "../components/ui/aether.css";
import "../components/aether/shock-console.css";
import "../components/aether/shock-polish.css";
import "../components/game/landscape-controls.css";

import { initializeDataPackStorage } from "../lib/game/datapack";

import { registerWorldReader } from "../lib/game/world-reader";

if (typeof Worker !== "undefined") {
  registerWorldReader(() => new Worker(new URL("../lib/game/world-worker.ts", import.meta.url), { type: "module" }));
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Não foi possível localizar esta tela.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();


  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Não foi possível abrir esta tela
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          O jogo encontrou um erro. Você pode tentar novamente sem apagar seus dados.
        </p>
        <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-left">
          <p className="text-xs font-semibold uppercase tracking-wide text-destructive">
            Detalhes técnicos
          </p>
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words text-xs text-foreground">
            {error instanceof Error
              ? `${error.name}: ${error.message}${error.stack ? `\n\n${error.stack}` : ""}`
              : typeof error === "string"
                ? error
                : JSON.stringify(error, Object.getOwnPropertyNames(error as object), 2)}
          </pre>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar novamente
          </button>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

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
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-icon.png" },
    ],
  }),
  ...(import.meta.env.MODE === 'android' ? {} : {shellComponent: RootShell}),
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
      <GamePicker />
      <AuthProvider><Outlet /></AuthProvider>
      <Toaster position="top-center" theme="dark" />
    </QueryClientProvider>
  );
}
