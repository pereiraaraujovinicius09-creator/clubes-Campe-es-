import { ArrowRight, Plus, Play, Shield, FolderOpen, ChevronRight, Trophy } from "lucide-react";
import { Crest } from "@/components/game/onboarding";
import { clubById } from "@/lib/game/clubs";
import "./sharingan-launcher.css";

type Slot = {
  id: string;
  clubName: string;
  manager: string;
  season: string | number;
  clubId?: string;
  division?: string;
  updatedAt?: string;
};
type Props = {
  slots: Slot[];
  activeId?: string | undefined;
  onOpen: (id?: string) => void;
  onCreate: () => void;
  onSettings?: () => void;
  onChallenges?: () => void;
  onManage?: () => void;
};

function Emblem({ slot, size }: { slot: Slot; size: number }) {
  const club = slot.clubId ? clubById(slot.clubId) : null;
  return club && club.id === slot.clubId ? (
    <Crest club={club} size={size} />
  ) : (
    <Shield size={size} aria-hidden="true" />
  );
}

export function StudioLauncher({ slots, activeId, onOpen, onCreate, onManage }: Props) {
  const active = slots.find((s) => s.id === activeId) ?? slots[0];
  return (
    <section
      className="be-start"
      data-studio="launcher"
      data-sharingan-screen="launcher"
      aria-label="Início"
    >
      <div className="be-night-game" aria-hidden="true" />
      <div className="be-lead">
        <div className="be-kicker">
          <i /> {active ? "Carreira ativa" : "Modo carreira"}
        </div>
        {active ? (
          <>
            <div className="be-next-save">
              <Emblem slot={active} size={76} />
              <h1 title={active.clubName}>{active.clubName}</h1>
            </div>
            <p className="be-clip">
              {active.manager} <span>·</span> {active.season}
              {active.division && "  /  Série " + active.division}
            </p>
          </>
        ) : (
          <>
            <h1>
              Club
              <br />
              <em>Champions</em>
            </h1>
            <p>Assuma o clube como treinador, presidente ou ambos.</p>
          </>
        )}
        <div className="be-start-actions">
          <button className="be-play" onClick={() => (active ? onOpen(active.id) : onCreate())}>
            {active ? <Play size={17} fill="currentColor" /> : <Plus size={20} />}
            {active ? "Continuar carreira" : "Começar carreira"}
            <ArrowRight size={19} />
          </button>
          {active && (
            <button onClick={onCreate}>
              <Plus size={18} />
              Nova carreira
            </button>
          )}
        </div>
      </div>
      {active ? (
        <aside className="be-saved">
          <header>
            <FolderOpen size={16} />
            <h2>Minhas carreiras</h2>
            <span>{slots.length}</span>
          </header>
          <div className="be-scroll">
            {slots.map((slot, i) => (
              <button
                key={slot.id}
                aria-current={slot.id === active.id || undefined}
                aria-label={
                  String(i + 1).padStart(2, "0") +
                  " " +
                  slot.clubName +
                  " · " +
                  slot.manager +
                  " · Temporada " +
                  slot.season
                }
                onClick={() => onOpen(slot.id)}
              >
                <Emblem slot={slot} size={32} />
                <span>
                  <b className="be-clip">{slot.clubName}</b>
                  <small className="be-clip">
                    {slot.manager} · {slot.season}
                  </small>
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
          {onManage && (
            <button className="be-manage" onClick={onManage}>
              Gerenciar carreiras <ArrowRight size={16} />
            </button>
          )}
        </aside>
      ) : (
        <div className="be-orbit" aria-hidden="true">
          <svg viewBox="0 0 320 320" fill="none" stroke="currentColor">
            <circle cx="160" cy="160" r="156" strokeDasharray="1 6" />
            <circle cx="160" cy="160" r="136" opacity=".4" />
            <path d="M55 246A136 136 0 0 1 251 59" strokeWidth="5" />
            <path d="M240 48a137 137 0 0 1 29 195" strokeDasharray="4 5" strokeWidth="9" />
            <path
              d="M50 92h220l-12 98-98 71-98-71Z"
              fill="#0a284a"
              fillOpacity=".8"
              strokeWidth="3"
            />
            <path d="m65 106 10 75 85 62 85-62 10-75" opacity=".5" />
            {[130, 160, 190].map((x, i) => (
              <path
                key={x}
                transform={"translate(" + x + " " + (i === 1 ? 68 : 73) + ")"}
                d="M0-11 3-3 12-3 5 2 8 11 0 6-8 11-5 2-12-3-3-3Z"
                fill="currentColor"
              />
            ))}
          </svg>
          <Trophy strokeWidth={1.4} />
        </div>
      )}
    </section>
  );
}
