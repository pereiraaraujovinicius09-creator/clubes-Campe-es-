import { useState, useSyncExternalStore } from "react";
import type { Club } from "@/lib/game/clubs";
import { worldProgress } from "@/lib/game/world-reader";
import { Crest } from "@/components/game/onboarding";
import { AetherMark } from "./aether-brand";
import "../eclipse/loading.css";

export type ProgressLoadingProps = {
  title?: string;
  description?: string;
  progress?: number;
  stage?: string;
  embedded?: boolean;
  world?: boolean;
  launch?: boolean;
  club?: Club | undefined;
  stop?: { label: string; onStop: () => void };
};

const serverProgress = () => null;
export function ProgressLoading({
  title = "Preparando o jogo",
  description,
  progress,
  stage = "Inicialização",
  embedded = false,
  world = false,
  launch = false,
  club,
  stop,
}: ProgressLoadingProps) {
  const [stopping, setStopping] = useState(false);
  const reading = useSyncExternalStore(worldProgress.subscribe, worldProgress.get, serverProgress);
  const count = world && reading && reading.total > 0 ? reading : null;
  const measured = count ? (100 * count.read) / count.total : progress;
  const pct =
    typeof measured === "number" && Number.isFinite(measured)
      ? Math.round(Math.max(0, Math.min(100, measured)))
      : null;
  const status = count ? "Preparando elencos" : stage;
  return (
    <section
      className={
        "sg-loading be-load" + (embedded ? " sg-loading-embedded elite-loader-embedded" : "")
      }
      data-scene={launch ? "launch" : club ? "club" : "cup"}
      data-elite="loading"
      data-studio="loading"
      aria-label={launch ? "Iniciando Club Champions" : title}
    >
      <div className="be-load-art" aria-hidden="true">
        <div className="be-load-orbit" />
        {club ? (
          <div className="be-load-medal">
            <Crest club={club} size={96} />
          </div>
        ) : (
          <div className="be-load-trophy" />
        )}
        <div className="be-load-glint" />
      </div>
      <div className="be-load-brand">
        <AetherMark size={33} />
        {!launch && <b>Club Champions</b>}
        <span>Blue Eclipse</span>
      </div>
      <div className="be-load-copy">
        {!launch && <div className="be-load-stage">{club?.name || status}</div>}
        <h1>
          {launch ? (
            <>
              Club <em>Champions</em>
            </>
          ) : (
            title
          )}
        </h1>
        {description && !launch && <p>{description}</p>}
      </div>
      <div className="be-load-footer">
        <div className="be-load-info">
          <div className="be-load-label">
            <span role="status">
              {launch || club
                ? status
                : count
                  ? "Lendo jogadores"
                  : pct === null
                    ? "Carregando"
                    : "Progresso"}
            </span>
            {count && (
              <small aria-hidden="true">
                {count.read.toLocaleString("pt-BR")} / {count.total.toLocaleString("pt-BR")}
              </small>
            )}
            {pct === null ? <small>EM CURSO</small> : <strong>{pct}%</strong>}
          </div>
          <div
            className="be-load-rail"
            role="progressbar"
            aria-label={status}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct ?? undefined}
          >
            <i
              data-marching={pct === null}
              style={pct === null ? undefined : { transform: "scaleX(" + pct / 100 + ")" }}
            />
          </div>
        </div>
        {stop && (
          <button
            type="button"
            className="be-load-stop"
            disabled={stopping}
            onClick={() => {
              setStopping(true);
              stop.onStop();
            }}
          >
            {stopping ? "Salvando…" : stop.label}
          </button>
        )}
      </div>
    </section>
  );
}
