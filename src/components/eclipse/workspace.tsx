import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "./workspace.css";

export function OfficeNav({
  area,
  links,
  current,
  onOpen,
}: {
  area: string;
  links: ReadonlyArray<readonly [string, string]>;
  current: string;
  onOpen: (id: string) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current
      ?.querySelector<HTMLElement>("[aria-pressed=true]")
      ?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [current]);
  return (
    <nav className="md26-office-tabs be-office-tabs" ref={ref} aria-label={area}>
      {links.map(([id, label]) => (
        <button key={id} onClick={() => onOpen(id)} aria-pressed={current === id}>
          {label}
        </button>
      ))}
    </nav>
  );
}

export function Pager({
  total,
  step,
  page,
  change,
}: {
  total: number;
  step: number;
  page: number;
  change: (p: number) => void;
}) {
  const pages = Math.ceil(total / step);
  if (!total) return <p>Nenhum atleta encontrado.</p>;
  return (
    <div className="be-office-page">
      <button disabled={!page} onClick={() => change(page - 1)} aria-label="Dossiês anteriores">
        <ChevronLeft size={14} />
      </button>
      {page * step + 1}–{Math.min(total, (page + 1) * step)} de {total}
      <button
        disabled={page + 1 >= pages}
        onClick={() => change(page + 1)}
        aria-label="Próximos dossiês"
      >
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

export function JobControls({
  both,
  leave,
}: {
  both: boolean;
  leave: (keep: "coach" | "president" | "none") => void;
}) {
  const [choice, select] = useState<"coach" | "president" | "none" | null>(null);
  return (
    <details className="be-job-change">
      <summary>Alterar cargo ou sair</summary>
      {choice ? (
        <div>
          <p>
            {choice === "none"
              ? "Você ficará sem clube até aceitar outro convite."
              : choice === "coach"
                ? "Você continuará apenas como treinador."
                : "Você continuará na presidência e a comissão comandará o time."}
          </p>
          <button onClick={() => select(null)}>Cancelar</button>
          <button
            onClick={() => {
              select(null);
              leave(choice);
            }}
          >
            Confirmar renúncia
          </button>
        </div>
      ) : (
        <div>
          {both && (
            <>
              <button onClick={() => select("president")}>Renunciar ao comando técnico</button>
              <button onClick={() => select("coach")}>Renunciar à presidência</button>
            </>
          )}
          <button onClick={() => select("none")}>Renunciar a todos os cargos</button>
        </div>
      )}
    </details>
  );
}
