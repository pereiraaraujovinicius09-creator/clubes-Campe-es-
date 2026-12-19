import { ovrTier } from "@/lib/game/ovr-tier";
import { useId, useState, type ReactNode } from "react";
import { Search, Shirt, X, Users, ArrowDownWideNarrow } from "lucide-react";
import "./sharingan-screens.css";
type Row = {
  id: string;
  name: string;
  position: string;
  age: number;
  status: string;
  rating: number;
  energy: number;
};
type Detail = "perfil" | "atributos" | "contrato";
export function StudioRoster({
  query,
  onQuery,
  filter,
  onFilter,
  sort,
  onSort,
  players,
  selected,
  onSelect,
  detail,
  onDetail,
  profile,
  children,
}: {
  query: string;
  onQuery: (v: string) => void;
  filter: string;
  onFilter: (v: string) => void;
  sort: string;
  onSort: (v: string) => void;
  players: Row[];
  selected?: string | undefined;
  onSelect: (id: string) => void;
  detail: Detail;
  onDetail: (v: Detail) => void;
  profile?: (Omit<Row, "id"> & { form?: number | undefined; potential?: number }) | undefined;
  children: ReactNode;
}) {
  const id = useId(),
    filtersActive = !!query || filter !== "all";
  const [focus, setFocus] = useState<"all" | "starters" | "bench" | "unavailable">("all");
  const visible = players.filter(
    (p) =>
      focus === "all" ||
      (focus === "starters" && p.status === "Titular") ||
      (focus === "bench" && p.status === "Reserva") ||
      (focus === "unavailable" && ["Suspenso", "Lesionado"].includes(p.status)),
  );
  const reset = () => {
    onQuery("");
    onFilter("all");
    setFocus("all");
  };
  return (
    <div
      className="sg-screen sg-roster be-roster"
      data-sharingan-screen="roster"
      data-studio="roster"
    >
      <section className="sg-pane sg-roster-list" aria-label="Lista de jogadores">
        <div className="be-roster-tools">
          <label>
            <Search size={15} />
            <input
              aria-label="Buscar jogador"
              placeholder="Jogador"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
            />
            {query && (
              <button onClick={() => onQuery("")} aria-label="Limpar busca">
                <X size={14} />
              </button>
            )}
          </label>
          <select
            aria-label="Filtrar posição"
            value={filter}
            onChange={(e) => onFilter(e.target.value)}
          >
            {[
              ["all", "Setor"],
              ["GOL", "Goleiros"],
              ["DEF", "Defensores"],
              ["MEI", "Meias"],
              ["ATA", "Atacantes"],
            ].map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
          <label>
            <ArrowDownWideNarrow size={14} />
            <select
              aria-label="Ordenar jogadores"
              value={sort}
              onChange={(e) => onSort(e.target.value)}
            >
              {[
                ["pos", "Por posição"],
                ["rating", "Maior GER"],
                ["energy", "Energia ↑"],
                ["age", "Idade ↑"],
              ].map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <nav className="be-status-filter" aria-label="Disponibilidade">
          {(
            [
              ["all", "Todos"],
              ["starters", "Titulares"],
              ["bench", "Reservas"],
              ["unavailable", "Desfalques"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              aria-pressed={focus === key}
              onClick={() => {
                setFocus(key);
              }}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="sg-roster-columns" aria-hidden="true">
          <span>POS</span>
          <span>JOGADOR ({visible.length})</span>
          <span>GER</span>
          <span>ENERGIA</span>
        </div>
        <div
          className="fo-player-list sg-scroll sg-roster-scroll"
          tabIndex={0}
          aria-label="Jogadores disponíveis"
          key={focus + ":" + filter + ":" + sort}
        >
          {visible.map((p) => (
            <button
              key={p.id}
              className="fo-player-row sg-roster-row"
              aria-pressed={selected === p.id}
              onClick={() => onSelect(p.id)}
            >
              <span className="sg-position">{p.position}</span>
              <span>
                <b>{p.name}</b>
                <small data-player-status={p.status}>
                  {p.age} anos · {p.status}
                </small>
              </span>
              <strong data-tier={ovrTier(p.rating)}>{p.rating}</strong>
              <span
                className="sg-row-energy"
                data-energy={p.energy < 60 ? "low" : p.energy < 80 ? "mid" : "high"}
              >
                <b>{p.energy}%</b>
                <i>
                  <b style={{ width: Math.max(0, Math.min(100, p.energy)) + "%" }} />
                </i>
              </span>
            </button>
          ))}
          {!visible.length && (
            <div className="sg-empty-state">
              <Users size={24} />
              <b>Nenhum jogador encontrado.</b>
              <small>Altere a busca ou a posição.</small>
              {(filtersActive || focus !== "all") && <button onClick={reset}>Mostrar todos</button>}
            </div>
          )}
        </div>
      </section>
      <section className="sg-pane sg-player-sheet" aria-label="Ficha do jogador">
        {profile && visible.some((p) => p.id === selected) ? (
          <>
            <header className="sg-player-header">
              <div className="sg-player-rating" data-tier={ovrTier(profile.rating)}>
                <strong>{profile.rating}</strong>
                <small>GER</small>
                <Shirt size={18} />
              </div>
              <div>
                <small>
                  {profile.position} · {profile.status.toUpperCase()}
                </small>
                <h2>{profile.name}</h2>
                <span>{profile.age} anos</span>
              </div>
              <div className="sg-player-form">
                <small>FORMA</small>
                <strong>{profile.form?.toFixed(1) ?? "—"}</strong>
                <span>{profile.energy}% energia</span>
              </div>
            </header>
            <nav className="fo-tabs sg-player-nav" role="tablist" aria-label="Ficha do jogador">
              {(
                [
                  ["perfil", "Perfil"],
                  ["atributos", "Atributos"],
                  ["contrato", "Contrato"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  id={id + "-" + v}
                  role="tab"
                  aria-selected={detail === v}
                  aria-controls={id + "-panel"}
                  onClick={() => onDetail(v)}
                >
                  {label}
                </button>
              ))}
            </nav>
            <div
              id={id + "-panel"}
              role="tabpanel"
              aria-labelledby={id + "-" + detail}
              key={selected + ":" + detail}
              className="fs-profile-scroll sg-scroll sg-player-detail"
              tabIndex={0}
            >
              {children}
            </div>
          </>
        ) : (
          <div className="sg-empty-state">
            <Shirt size={30} />
            <b>Ficha do atleta</b>
            <small>Selecione um jogador na lista.</small>
          </div>
        )}
      </section>
    </div>
  );
}
