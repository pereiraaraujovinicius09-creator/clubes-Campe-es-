import { useState } from "react";
import {
  ArrowLeft,
  Plus,
  Shield,
  Edit3,
  Trash2,
  Play,
  Cloud,
  HardDrive,
  Search,
} from "lucide-react";
import "./sharingan-screens.css";
type Entry = {
  id: string;
  clubName: string;
  manager: string;
  season: string | number;
  division: string;
  cash: string;
  open: () => void;
  rename: () => void;
  remove: () => void;
};
export function StudioLibrary({
  connected,
  slots,
  onBack,
  onCreate,
  onCloud,
}: {
  onCloud?: () => void;
  connected: boolean;
  slots: Entry[];
  onBack: () => void;
  onCreate: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const rows = slots.filter((s) =>
    (s.clubName + " " + s.manager)
      .toLocaleLowerCase("pt-BR")
      .includes(query.toLocaleLowerCase("pt-BR")),
  );
  const active = rows.find((s) => s.id === selected) ?? rows[0];
  return (
    <section
      className="sg-screen sg-library"
      data-elite="library"
      data-studio="library"
      data-sharingan-screen="library"
    >
      <header className="sg-top">
        <button onClick={onBack}>
          <ArrowLeft size={16} /> Início
        </button>
        <div>
          <small>ARQUIVO DE CARREIRAS</small>
          <h1>Gerenciar carreiras</h1>
        </div>
        <button className="sg-primary" onClick={onCreate}>
          <Plus size={16} /> Nova carreira
        </button>
      </header>
      <div className="sg-library-desk">
        <section className="sg-pane sg-library-list">
          <header>
            <h2>Seus salvamentos</h2>
            {connected && onCloud ? (
              <button className="be-cloud-access" onClick={onCloud}>
                <Cloud size={14} />
                Nuvem
              </button>
            ) : (
              <small>{slots.length} carreiras</small>
            )}
          </header>
          <label className="sg-search">
            <Search size={16} />
            <input
              aria-label="Buscar carreira"
              placeholder="Buscar carreira"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="sg-scroll" aria-label="Salvamentos">
            {rows.map((s, i) => (
              <button
                key={s.id}
                className="sg-save-entry"
                aria-pressed={active?.id === s.id}
                onClick={() => setSelected(s.id)}
              >
                <Shield size={24} />
                <span>
                  <b>{s.clubName}</b>
                  <small>
                    {s.manager} · {s.season}
                  </small>
                </span>
                <small>{String(i + 1).padStart(2, "0")}</small>
              </button>
            ))}
            {!rows.length && (
              <p className="sg-empty-state">
                {slots.length ? "Nenhuma carreira encontrada." : "Nenhuma carreira salva."}
              </p>
            )}
          </div>
        </section>
        <section className="sg-pane sg-save-preview">
          {active ? (
            <>
              <div className="sg-save-banner">
                <Shield size={45} />
                <div>
                  <small>CARREIRA SELECIONADA</small>
                  <h2>{active.clubName}</h2>
                  <p>{active.manager}</p>
                </div>
              </div>
              <div className="sg-metrics">
                <div>
                  <small>Temporada</small>
                  <b>{active.season}</b>
                </div>
                <div>
                  <small>Divisão</small>
                  <b>{active.division}</b>
                </div>
                <div>
                  <small>Caixa</small>
                  <b>{active.cash}</b>
                </div>
              </div>
              <div className="sg-spacer" />
              <footer className="sg-save-actions">
                <button className="sg-primary" onClick={active.open}>
                  <Play size={17} /> Abrir carreira
                </button>
                <button aria-label="Renomear carreira" onClick={active.rename}>
                  <Edit3 size={17} /> Renomear
                </button>
                <button aria-label="Excluir carreira" onClick={active.remove}>
                  <Trash2 size={17} /> Excluir
                </button>
              </footer>
            </>
          ) : (
            <div className="sg-empty-state">
              <Shield size={42} />
              <h2>Seu próximo capítulo</h2>
              <p>Escolha o clube e comece uma carreira.</p>
              <button className="sg-primary" onClick={onCreate}>
                <Plus size={17} /> Criar carreira
              </button>
            </div>
          )}
          <small className="sg-storage">
            {connected ? <Cloud size={14} /> : <HardDrive size={14} />}{" "}
            {connected ? "Conta conectada" : "Modo local"}
          </small>
        </section>
      </div>
    </section>
  );
}
