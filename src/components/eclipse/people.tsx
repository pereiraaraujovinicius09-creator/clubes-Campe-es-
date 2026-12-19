import { useMemo, useState } from "react";
import { MessageSquare, Search, Users, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import type { CareerV2 } from "@/lib/game/career";
import { ensureTraits, PERSONALITY_LABEL, MENTALITY_LABEL } from "@/lib/game/player-traits";
import { playerTalk, recentMinutes } from "@/lib/game/dressing-room";
import { canCoach } from "@/lib/game/professional-career";
import { positionLabel } from "@/lib/game/player-positions";
import "./people.css";

const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
const fields = [
  ["morale", "Moral"],
  ["leadership", "Liderança"],
  ["adaptation", "Adaptação"],
  ["chemistry", "Entrosamento"],
  ["consistency", "Regularidade"],
  ["tacticalIQ", "Leitura tática"],
] as const;
type Attribute = (typeof fields)[number][0];
export function People({
  career,
  update,
  onRoom,
}: {
  career: CareerV2;
  update: (c: CareerV2) => void;
  onRoom: () => void;
}) {
  const [order, setOrder] = useState<Attribute>("morale");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const players = useMemo(() => career.squad.map(ensureTraits), [career.squad]);
  const list = players
    .filter((p) =>
      clean(p.name + " " + PERSONALITY_LABEL[p.traits!.personality]).includes(clean(query)),
    )
    .sort(
      (a, b) =>
        (a.traits![order] - b.traits![order]) *
          (order === "morale" || order === "adaptation" ? 1 : -1) || a.name.localeCompare(b.name),
    );
  const active = list.find((p) => p.id === selected) ?? list[0];
  const t = active?.traits;
  const minutes = active ? recentMinutes(career, active.id).minutes : 0;
  function talk(kind: "encourage" | "praise") {
    if (!active || !canCoach(career)) return;
    const result = playerTalk(career, active.id, kind);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    setSelected(active.id);
    update(result.career);
    toast.success("Conversa concluída com " + active.name);
  }
  return (
    <section className="be-people" data-function-screen="personality">
      <header>
        <Users size={17} />
        <h2>Personalidade</h2>
        <span>{list.length} atletas</span>
        <button onClick={onRoom}>
          Vestiário <ArrowRight size={14} />
        </button>
      </header>
      <aside>
        <div>
          <label>
            <Search size={15} />
            <input
              aria-label="Buscar jogador ou personalidade"
              placeholder="Nome ou perfil"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Comparar jogadores por"
            value={order}
            onChange={(e) => setOrder(e.target.value as Attribute)}
          >
            {fields.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </div>
        <div className="be-scroll" key={order + query}>
          {list.map((p) => (
            <button key={p.id} onClick={() => setSelected(p.id)} aria-pressed={active?.id === p.id}>
              <small>{positionLabel(p)}</small>
              <span>
                <b>{p.name}</b>
                <small>{PERSONALITY_LABEL[p.traits!.personality]}</small>
              </span>
              <strong>{Math.round(p.traits![order])}</strong>
            </button>
          ))}
          {!list.length && <button onClick={() => setQuery("")}>Limpar busca</button>}
        </div>
      </aside>
      <article className="be-scroll">
        {active && t ? (
          <>
            <header>
              <h2>{active.name}</h2>
              <small>
                {PERSONALITY_LABEL[t.personality]} · Mentalidade{" "}
                {MENTALITY_LABEL[t.mentality].toLowerCase()} · {minutes} min recentes
              </small>
            </header>
            <dl>
              {fields.map(([id, title]) => (
                <div key={id}>
                  <dt>{title}</dt>
                  <dd>{Math.round(t[id])}</dd>
                  <progress value={t[id]} max={100} aria-label={title} />
                </div>
              ))}
            </dl>
            <footer>
              {canCoach(career) ? (
                <>
                  <button onClick={() => talk("encourage")}>
                    <MessageSquare size={14} />
                    Incentivar
                  </button>
                  <button onClick={() => talk("praise")}>Elogiar</button>
                </>
              ) : (
                <small>Conversas individuais ficam a cargo do treinador.</small>
              )}
            </footer>
          </>
        ) : (
          <p>Nenhum jogador encontrado.</p>
        )}
      </article>
    </section>
  );
}
