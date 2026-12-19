import { useState, type ReactNode } from "react";
import { Clock3, Star, Zap, Activity } from "lucide-react";
import type { MatchWorld, MatchSide, MatchAthlete } from "@/lib/match-new/model";

export function MatchDesk({
  world,
  side,
  homePossession,
  onHistory,
  onPlayer,
  children,
}: {
  world: MatchWorld;
  side: MatchSide;
  homePossession: number;
  onHistory: () => void;
  onPlayer: (id: string) => void;
  children: ReactNode;
}) {
  const [squad, showSquad] = useState(false);
  const { home, away } = world.stats;
  const rows = [
    ["Posse", homePossession, 100 - homePossession, "%"],
    ["Chutes", home.shots, away.shots, ""],
    ["xG", home.xg, away.xg, ""],
  ] as const;
  const pressure = Math.round(Math.min(100, Math.max(0, 50 + world.momentum / 2)));
  return (
    <aside className="al-feed-card sg-live-desk be-touch" aria-label="Leitura da partida">
      <div className="be-compare">
        <div>
          <b>{world.clubs.home.short}</b>
          <span>Pressão</span>
          <b>{world.clubs.away.short}</b>
        </div>
        <div
          role="meter"
          aria-label="Pressão territorial do mandante"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pressure}
        >
          <i style={{ width: pressure + "%" }} />
        </div>
        {rows.map(([label, left, right, suffix]) => (
          <div key={label}>
            <strong data-lead={left > right}>
              {label === "xG" ? left.toFixed(2) : left}
              {suffix}
            </strong>
            <span>{label}</span>
            <strong data-lead={right > left}>
              {label === "xG" ? right.toFixed(2) : right}
              {suffix}
            </strong>
          </div>
        ))}
      </div>
      <nav aria-label="Painel ao vivo">
        <button aria-pressed={!squad} onClick={() => showSquad(false)}>
          Lances
        </button>
        <button aria-pressed={squad} onClick={() => showSquad(true)}>
          Equipe
        </button>
        <button onClick={onHistory} title="Histórico de lances" aria-label="Histórico">
          <Clock3 size={16} />
        </button>
      </nav>
      {squad ? (
        <div className="be-on-field" aria-label="Condição dos titulares">
          {world.clubs[side].starters.map((p) => (
            <button
              key={p.id}
              onClick={() => onPlayer(p.id)}
              aria-label={"Ver condição de " + p.name}
            >
              <small>{p.naturalRole ?? p.role}</small>
              <span>{p.name}</span>
              <b data-danger={p.injured || p.red || p.energy < 45} data-warn={p.energy < 65}>
                {p.red ? "Expulso" : p.injured ? "Lesão" : Math.round(p.energy) + "%"}
              </b>
            </button>
          ))}
        </div>
      ) : (
        children
      )}
    </aside>
  );
}

export function HalfReport({
  world,
  side,
  best,
  homePossession,
  analysis,
}: {
  world: MatchWorld;
  side: MatchSide;
  best: MatchAthlete | undefined;
  homePossession: number;
  analysis: string[];
}) {
  const club = world.clubs[side],
    team = world.stats[side],
    rival = world.stats[side === "home" ? "away" : "home"];
  const risk = club.starters.filter((p) => !p.red && (p.energy < 65 || p.injured));
  return (
    <div className="be-half-review">
      <aside className="be-half-star">
        <small>
          <Star size={15} fill="currentColor" /> Destaque do 1º tempo · {club.short}
        </small>
        {best ? (
          <>
            <div>
              <b>{best.ratingMatch.toFixed(1)}</b>
              <span>{best.naturalRole ?? best.role}</span>
            </div>
            <h3>{best.name}</h3>
            <p>
              {best.goals} {best.goals === 1 ? "gol" : "gols"} · {best.assists}{" "}
              {best.assists === 1 ? "assistência" : "assistências"}
            </p>
          </>
        ) : (
          <h3>Sem avaliação</h3>
        )}
        <footer>
          <Zap size={15} />
          {risk.length
            ? risk.length +
              (risk.length === 1 ? " atleta requer atenção" : " atletas requerem atenção")
            : "Equipe em boas condições"}
        </footer>
      </aside>
      <article className="be-briefing">
        <h3>
          <Activity size={18} /> A palavra do auxiliar
        </h3>
        <dl>
          <div>
            <dt>Posse</dt>
            <dd>{side === "home" ? homePossession : 100 - homePossession}%</dd>
          </div>
          <div>
            <dt>Chutes</dt>
            <dd>
              {team.shots} × {rival.shots}
            </dd>
          </div>
          <div>
            <dt>Trocas livres</dt>
            <dd>{club.substitutions}/5</dd>
          </div>
        </dl>
        <div tabIndex={0} aria-label="Análise do auxiliar">
          {analysis.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </article>
    </div>
  );
}
