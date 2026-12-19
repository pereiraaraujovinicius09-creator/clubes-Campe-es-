import { useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  FastForward,
  Play,
  Shirt,
  Swords,
  Trophy,
  Newspaper,
  Briefcase,
  Activity,
  Wallet,
  MapPin,
  ClipboardList,
  Globe2,
  Landmark,
} from "lucide-react";
import { CareerDashboardDepartments } from "@/components/game/career-dashboard-departments";
import type { MechanicRoute } from "@/lib/game/mechanic-directory";
import { Crest } from "@/components/game/onboarding";
import { careerClub } from "@/lib/game/seasons";
import { type CareerV2, type Fixture } from "@/lib/game/career";
import { roleOf, canPreside } from "@/lib/game/professional-career";
import { boardAdvice } from "@/lib/game/vice-president";
import "@/components/eclipse/dashboard.css";

type Target =
  | "escalacao"
  | "tatica"
  | "treino"
  | "desempenho"
  | "calendario"
  | "tabela"
  | "noticias"
  | "projeto"
  | "planejamento"
  | "menu"
  | "financas"
  | "clube"
  | "estadio"
  | "manager"
  | "mercado"
  | "selecoes";
type Standing = { clubId: string; position: number; points: number };
type Props = {
  career: CareerV2;
  fixture: Fixture | undefined | null;
  matchDay: boolean;
  days: number;
  energy: number;
  morale: number;
  position: number;
  points: number;
  recent: string[];
  tasks: { title: string; detail: string; urgent: boolean; action: () => void }[];
  news: string;
  seasonDone: boolean;
  onPrimary: () => void;
  onSecondary: () => void;
  onNavigate: (t: Target) => void;
  onOpenMechanic?: (r: MechanicRoute) => void;
  upcoming?: Fixture[];
  standings?: Standing[];
};
const dateLabel = (date: string) =>
  new Date(date + "T12:00:00Z")
    .toLocaleDateString("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" })
    .replace(" de ", " ");
const staff = [
  ["escalacao", Shirt, "Escalação"],
  ["tatica", Swords, "Tática"],
  ["treino", Activity, "Treino"],
  ["selecoes", Globe2, "Seleções"],
] as const;
const office = [
  ["financas", Wallet, "Finanças"],
  ["clube", Landmark, "Clube"],
  ["mercado", Shirt, "Mercado"],
  ["estadio", MapPin, "Estádio"],
] as const;
function Indicator({ label, value, go }: { label: string; value: number; go: () => void }) {
  const pct = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <button onClick={go}>
      <span>{label}</span>
      <strong>
        {pct}
        <em>%</em>
      </strong>
      <span
        className="be-meter"
        role="meter"
        aria-label={label === "Energia" ? "Energia dos titulares" : "Moral do elenco"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <i data-low={pct < 60} style={{ width: pct + "%" }} />
      </span>
    </button>
  );
}
export function StudioHub({
  career: c,
  fixture: f,
  matchDay,
  days,
  energy,
  morale,
  position,
  points,
  recent,
  tasks,
  news,
  seasonDone,
  onPrimary,
  onSecondary,
  onNavigate,
  onOpenMechanic,
  upcoming = [],
  standings = [],
}: Props) {
  const [section, setSection] = useState("Hoje");
  const own = careerClub(c, c.clubId),
    h = f ? careerClub(c, f.home) : null,
    a = f ? careerClub(c, f.away) : null;
  const president = roleOf(c) === "president";
  const action = f
    ? matchDay
      ? president
        ? "Acompanhar partida"
        : "Jogar partida"
      : "Avançar ao jogo"
    : seasonDone
      ? "Iniciar próxima temporada"
      : "Concluir jogos restantes";
  const vice = canPreside(c) && onOpenMechanic ? boardAdvice(c) : null;
  const sorted = [...tasks].sort((x, y) => Number(y.urgent) - Number(x.urgent));
  const focus = (
    <div className="be-focus sg-focus">
      <nav aria-label="Resumo da carreira">
        {["Hoje", "Agenda", "Tabela"].map((tab) => (
          <button key={tab} aria-pressed={section === tab} onClick={() => setSection(tab)}>
            {tab}
            {tab === "Hoje" && tasks.length > 0 && <i>{tasks.length}</i>}
          </button>
        ))}
      </nav>
      <div key={section} className="be-scroll" tabIndex={0}>
        {section === "Hoje" && (
          <>
            {sorted.map((task, i) => (
              <button key={i} className="be-story" data-urgent={task.urgent} onClick={task.action}>
                <ClipboardList />
                <span>
                  <b>{task.title}</b>
                  <small>{task.detail}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
            {vice && onOpenMechanic && (
              <button
                className="be-story"
                aria-label="Abrir vice-presidente virtual"
                onClick={() => onOpenMechanic({ tab: "manager", detail: "vice-president" })}
              >
                <Briefcase />
                <span>
                  <b>Vice-presidente</b>
                  <small>{vice[0]?.title ?? "Recomendações da diretoria"}</small>
                </span>
                <ChevronRight />
              </button>
            )}
            {!tasks.length && (
              <button className="be-story" onClick={() => onNavigate("projeto")}>
                <Trophy />
                <span>
                  <b>Objetivos da temporada</b>
                  <small>Diretoria e torcida</small>
                </span>
                <ChevronRight />
              </button>
            )}
            <button className="be-story" onClick={() => onNavigate("noticias")}>
              <Newspaper />
              <span>
                <b>Últimas notícias</b>
                <small>{news}</small>
              </span>
              <ChevronRight />
            </button>
          </>
        )}
        {section === "Agenda" && (
          <>
            {upcoming.map((game, i) => {
              const home = game.home === c.clubId,
                rival = careerClub(c, home ? game.away : game.home);
              return (
                <button
                  className="be-story"
                  key={game.id ?? game.date + i}
                  onClick={() => onNavigate("calendario")}
                >
                  <time>{dateLabel(game.date)}</time>
                  <Crest club={rival} size={25} />
                  <span>
                    <b>{rival.name}</b>
                    <small>
                      {home ? "Casa" : "Fora"} · {game.competitionName ?? "Rodada " + game.round}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              );
            })}
            {!upcoming.length && <p>Nenhuma partida agendada.</p>}
            <button className="be-more" onClick={() => onNavigate("calendario")}>
              <CalendarDays size={16} />
              Abrir calendário
            </button>
          </>
        )}
        {section === "Tabela" && (
          <>
            {standings.map((row) => {
              const club = careerClub(c, row.clubId);
              return (
                <button
                  key={row.clubId}
                  className="be-standing"
                  data-own={club.id === own.id}
                  onClick={() => onNavigate("tabela")}
                >
                  <span>{row.position}º</span>
                  <Crest club={club} size={21} />
                  <b className="be-clip">{club.name}</b>
                  <strong>{row.points} pts</strong>
                </button>
              );
            })}
            {!standings.length && <p>Classificação indisponível.</p>}
            <button className="be-more" onClick={() => onNavigate("tabela")}>
              <Trophy size={16} />
              Todas as competições
            </button>
          </>
        )}
      </div>
    </div>
  );
  return (
    <div
      className="be-hub sg-career-hub"
      data-elite="career"
      data-sharingan-screen="central"
      aria-label="Central da carreira"
    >
      <section className="be-match sg-fixture" aria-label="Próxima partida">
        <header>
          <span className="be-clip">
            <Trophy size={14} />
            {f?.competitionName || (f ? "Próxima partida" : "Temporada " + c.season)}
          </span>
          <b>
            {f
              ? matchDay
                ? "Dia de jogo"
                : days === 1
                  ? "Amanhã"
                  : "Em " + Math.max(days, 0) + " dias"
              : seasonDone
                ? "Encerrada"
                : "Reta final"}
          </b>
        </header>
        {h && a && f ? (
          <div className="be-duel">
            <div>
              <Crest club={h} size={54} />
              <strong title={h.name}>{h.name}</strong>
            </div>
            <div className="be-vs">
              <b>VS</b>
              <time>{dateLabel(f.date)}</time>
            </div>
            <div>
              <Crest club={a} size={54} />
              <strong title={a.name}>{a.name}</strong>
            </div>
          </div>
        ) : (
          <div className="be-rest">
            <Crest club={own} size={44} />
            <strong>{own.name}</strong>
          </div>
        )}
        <div className="be-venue">
          {h && f ? (
            <>
              <MapPin size={13} />
              <span className="be-clip">{f.venueOverride?.name ?? h.stadium}</span>
            </>
          ) : seasonDone ? (
            "Temporada concluída"
          ) : (
            "Sem partidas pendentes do clube"
          )}
        </div>
        <footer>
          <button className="sg-primary" onClick={onPrimary}>
            {matchDay && f ? <Play size={17} fill="currentColor" /> : <FastForward size={17} />}{" "}
            {action}
          </button>
          {(!f || !matchDay || !president) && (
            <button onClick={onSecondary}>{f && matchDay ? "Simular" : "+1 dia"}</button>
          )}
        </footer>
      </section>
      <div className="be-stats sg-hub-indicators">
        <button onClick={() => onNavigate("tabela")} aria-label="Abrir classificação">
          <span>Posição</span>
          <strong>
            {position ? position + "º" : "—"} <em>{points} pts</em>
          </strong>
        </button>
        <Indicator
          label="Energia"
          value={energy}
          go={() => onNavigate(president ? "desempenho" : "escalacao")}
        />
        <Indicator label="Moral" value={morale} go={() => onNavigate("desempenho")} />
        <button onClick={() => onNavigate("calendario")}>
          <span>Forma</span>
          <div className="be-form">
            {recent.length
              ? recent.slice(-5).map((r, i) => (
                  <b key={i} data-result={r}>
                    {r}
                  </b>
                ))
              : "—"}
          </div>
        </button>
      </div>
      {onOpenMechanic ? (
        <CareerDashboardDepartments
          career={c}
          onOpen={onOpenMechanic}
          onExpand={() => onNavigate("menu")}
        >
          {focus}
        </CareerDashboardDepartments>
      ) : (
        focus
      )}
      <nav className="be-shortcuts sg-hub-shortcuts" aria-label="Atalhos do cargo">
        {(president ? office : staff).map(([id, Icon, name]) => (
          <button key={id} onClick={() => onNavigate(id)}>
            <Icon size={17} />
            {name}
          </button>
        ))}
      </nav>
    </div>
  );
}
