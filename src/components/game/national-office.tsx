import "./national-office.css";
import { nationalStandings, nationalStageLabel } from "@/lib/game/national-tournament";
import { useMemo, useState } from "react";
import {
  Globe2,
  CalendarDays,
  Users,
  Trophy,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { CareerV2 } from "@/lib/game/career";
import {
  nationalCareer,
  nationalPool,
  acceptNationalOffer,
  setCallup,
  autoCallup,
  nationalFormation,
  resignNational,
  type NationalJob,
} from "@/lib/game/national-career";
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function selectionAgenda(job: NationalJob) {
  const friendlies = job.fixtures.map((game) => ({
    ...game,
    title: "Amistoso",
    score: game.score?.join(" × "),
    id: "friendly-" + game.date + "-" + game.opponent,
  }));
  const cup = job.tournament;
  const games = (cup?.fixtures ?? [])
    .filter((f) => f.home === job.country || f.away === job.country)
    .map((f) => {
      const home = f.home === job.country;
      const result = f.score ? (home ? f.score : [f.score[1], f.score[0]]) : null;
      return {
        id: f.id,
        date: f.date,
        status: f.status,
        opponent: home ? f.away : f.home,
        score: result?.join(" × "),
        title: cup?.name + " · " + nationalStageLabel[f.stage],
      };
    });
  return [...friendlies, ...games].sort((a, b) => a.date.localeCompare(b.date));
}
type View = "summary" | "squad" | "calendar" | "cup";
const date = (d: string) => d.split("-").reverse().join("/");
export function NationalOffice({
  career: c,
  update,
}: {
  career: CareerV2;
  update: (n: CareerV2) => void;
}) {
  const s = nationalCareer(c),
    j = s.job,
    [view, setView] = useState<View>("summary"),
    [q, setQ] = useState(""),
    [group, setGroup] = useState(0),
    [page, setPage] = useState(0);
  const pool = useMemo(
    () => (view === "squad" && j ? nationalPool(c, j.country) : []),
    [c, j, view],
  );
  const [scope, setScope] = useState("all");
  const selected = useMemo(() => new Set(j?.selected), [j?.selected]);
  const filtered = useMemo(
    () =>
      pool.filter(
        (p) =>
          normalize(p.name).includes(normalize(q)) &&
          (scope === "all" || (scope === "called" ? selected.has(p.id) : p.pos === scope)),
      ),
    [pool, q, scope, selected],
  );
  const agenda = useMemo(() => (j ? selectionAgenda(j) : []), [j]);
  const next = agenda.find((f) => f.status === "scheduled" && f.date >= c.date);
  const pageSize = 40,
    pageCount = Math.max(1, Math.ceil(filtered.length / pageSize)),
    currentPage = Math.min(page, pageCount - 1),
    visiblePlayers = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const act = (r: { career: CareerV2; error?: string }) =>
    r.error ? toast.error(r.error) : update(r.career);
  const t = j?.tournament,
    g = Math.max(0, Math.min(group, (t?.groups.length ?? 1) - 1));
  return (
    <section
      className="md26-national ccw-national-fit sg-national"
      data-national-view={view}
      aria-label="Seleções nacionais"
    >
      <header className="md26-national-head">
        <Globe2 size={24} />
        <div>
          <small>FUTEBOL INTERNACIONAL</small>
          <h2>{j?.country ?? "Seleções nacionais"}</h2>
        </div>
        <span>{j ? "EM COMANDO" : "CARREIRA INTERNACIONAL"}</span>
      </header>
      <nav aria-label="Área da seleção">
        {(
          [
            ["summary", "Visão geral", Briefcase],
            ["squad", "Convocação", Users],
            ["calendar", "Calendário", CalendarDays],
            ["cup", "Competições", Trophy],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            aria-pressed={view === id}
            disabled={!j && id !== "summary"}
            onClick={() => setView(id)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>
      <div className="md26-national-body" key={view + "-" + currentPage} tabIndex={0}>
        {!j ? (
          <section className="md26-national-empty">
            <Globe2 size={46} />
            <h3>{s.offer ? "Convite internacional" : "O próximo desafio"}</h3>
            {s.offer ? (
              <>
                <p>
                  {s.offer.country} · até {date(s.offer.expires)}
                </p>
                <Button onClick={() => act(acceptNationalOffer(c))}>
                  Aceitar comando da seleção
                </Button>
              </>
            ) : (
              <p>
                Convites poderão surgir com a reputação de treinador. Não há proposta disponível no
                momento.
              </p>
            )}
          </section>
        ) : (
          <>
            {view === "summary" && (
              <div className="be-country">
                <section className="be-international">
                  <div className="be-kicker">{next ? next.title : "Agenda internacional"}</div>
                  <h3>
                    {j.country}
                    {next && (
                      <>
                        {" "}
                        <i>×</i> {next.opponent}
                      </>
                    )}
                  </h3>
                  <span>{next ? date(next.date) : "Sem partida agendada"}</span>
                  <div>
                    <button onClick={() => setView("calendar")}>
                      <CalendarDays size={15} />
                      Ver agenda
                    </button>
                    <button onClick={() => setView("cup")}>
                      <Trophy size={15} />
                      Ver competições
                    </button>
                  </div>
                </section>
                <section className="be-national-job be-scroll">
                  <div className="be-job-numbers">
                    <span>
                      Convocados<b>{j.selected.length}/23</b>
                    </span>
                    <span>
                      Formação<b>{j.formation}</b>
                    </span>
                    <span>
                      Jogos<b>{j.history.length}</b>
                    </span>
                  </div>
                  <button onClick={() => setView("squad")}>
                    Gerenciar convocação <ChevronRight size={15} />
                  </button>
                  <p>Contrato até {date(j.until)}</p>
                  {j.tournamentHistory?.map((h) => (
                    <p key={h.year + "-" + h.name}>
                      {h.year} · {h.name} · {h.champion ?? "Sem campeão confirmado"}
                    </p>
                  ))}
                  <details>
                    <summary>Gestão do contrato</summary>
                    <Button variant="outline" onClick={() => act(resignNational(c))}>
                      Renunciar à seleção
                    </Button>
                  </details>
                </section>
              </div>
            )}
            {view === "squad" && (
              <>
                <div className="md26-national-tools">
                  <label>
                    Formação{" "}
                    <select
                      aria-label="Formação da seleção"
                      value={j.formation}
                      onChange={(e) =>
                        act(nationalFormation(c, e.target.value as NationalJob["formation"]))
                      }
                    >
                      {["4-3-3", "4-4-2", "4-2-3-1"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <select
                    aria-label="Filtrar convocáveis"
                    value={scope}
                    onChange={(e) => {
                      setScope(e.target.value);
                      setPage(0);
                    }}
                  >
                    <option value="all">Todos</option>
                    <option value="called">Convocados</option>
                    <option value="GOL">Goleiros</option>
                    <option value="DEF">Defesa</option>
                    <option value="MEI">Meias</option>
                    <option value="ATA">Ataque</option>
                  </select>
                  <input
                    aria-label="Buscar convocável"
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setPage(0);
                    }}
                    placeholder="Buscar"
                  />
                  <Button onClick={() => act(autoCallup(c))}>Convocação automática</Button>
                  <b className="sg-national-count" title="Convocados">
                    {j.selected.length}/23
                  </b>
                </div>
                <table className="md26-national-table">
                  <thead>
                    <tr>
                      <th scope="col" title="Convocado">
                        ✓
                      </th>
                      <th>Jogador</th>
                      <th>Posição</th>
                      <th>GER</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePlayers.map((p) => (
                      <tr key={p.id} data-called={selected.has(p.id)}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={"Convocar " + p.name}
                            checked={selected.has(p.id)}
                            onChange={() => act(setCallup(c, p.id))}
                          />
                        </td>
                        <td>{p.name}</td>
                        <td>{p.pos}</td>
                        <td>
                          <b className="sg-national-rating">{p.rating}</b>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!filtered.length && (
                  <div className="sg-audit-empty">
                    <Search size={24} />
                    <h3>Nenhum atleta encontrado</h3>
                    <p>Tente outro nome para buscar jogadores elegíveis.</p>
                    <button
                      onClick={() => {
                        setQ("");
                        setScope("all");
                        setPage(0);
                      }}
                    >
                      Limpar busca
                    </button>
                  </div>
                )}
              </>
            )}
            {view === "calendar" && (
              <>
                <h3>Jogos da seleção</h3>
                <table className="md26-national-table" aria-label="Agenda internacional">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Competição</th>
                      <th>Adversário</th>
                      <th>Placar de {j.country}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agenda.map((f) => (
                      <tr key={f.id} data-own={next === f}>
                        <td>{date(f.date)}</td>
                        <td>{f.title}</td>
                        <td>{f.opponent}</td>
                        <td>
                          {f.score ??
                            (f.status === "unavailable"
                              ? "Não realizado"
                              : f.status === "played"
                                ? "Encerrado"
                                : "Programado")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!agenda.length && (
                  <div className="sg-audit-empty">
                    <CalendarDays size={28} />
                    <h3>Sem partidas confirmadas</h3>
                  </div>
                )}
              </>
            )}
            {view === "cup" && (
              <>
                {t ? (
                  <>
                    <div className="md26-national-tools">
                      <h3>
                        {t.name} · {t.year}
                      </h3>
                      <span>
                        {t.stage === "completed"
                          ? "Campeão: " + t.champion
                          : t.stage === "incomplete"
                            ? "Competição incompleta"
                            : nationalStageLabel[t.stage]}
                      </span>
                      <label>
                        Grupo{" "}
                        <select value={g} onChange={(e) => setGroup(Number(e.target.value))}>
                          {t.groups.map((_, i) => (
                            <option key={i} value={i}>
                              {String.fromCharCode(65 + i)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="md26-national-competition">
                      <table className="md26-national-table">
                        <thead>
                          <tr>
                            <th>Seleção</th>
                            <th>J</th>
                            <th>SG</th>
                            <th>PTS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {nationalStandings(t, g).map((r) => (
                            <tr key={r.country} data-own={r.country === j.country}>
                              <td>{r.country}</td>
                              <td>{r.played}</td>
                              <td>{r.gf - r.ga}</td>
                              <td>{r.points}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <section className="ccw-national-games">
                        <h4>Partidas</h4>
                        {t.fixtures
                          .filter((f) => f.stage !== "group" || f.group === g)
                          .map((f) => (
                            <p key={f.id}>
                              {date(f.date)} · {f.home} {f.score ? f.score.join("–") : "×"} {f.away}{" "}
                              ·{" "}
                              {f.status === "unavailable"
                                ? "Indisponível"
                                : nationalStageLabel[f.stage]}
                              {f.winner ? " · Avança: " + f.winner : ""}
                            </p>
                          ))}
                      </section>
                    </div>
                  </>
                ) : (
                  <div className="sg-audit-empty">
                    <Trophy size={28} />
                    <h3>Nenhuma competição ativa</h3>
                    <p>Os grupos e jogos serão exibidos quando houver um torneio definido.</p>
                    <button onClick={() => setView("calendar")}>Consultar calendário</button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
      <footer className={view === "squad" && j ? "sg-national-squad-footer" : undefined}>
        {view === "squad" && j ? (
          <div className="sg-national-pagination" aria-label="Paginação de convocáveis">
            <span>
              {filtered.length ? currentPage * pageSize + 1 : 0}–
              {Math.min((currentPage + 1) * pageSize, filtered.length)} de {filtered.length} atletas
            </span>
            <button
              type="button"
              aria-label="Página anterior de convocáveis"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              <ChevronLeft size={15} />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              aria-label="Próxima página de convocáveis"
              disabled={currentPage + 1 >= pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              <span>Próxima</span>
              <ChevronRight size={15} />
            </button>
          </div>
        ) : (
          <>
            <span>{j ? "Seleção de " + j.country : "Carreira internacional"}</span>
            <span>{j ? j.selected.length + "/23 convocados" : "Acompanhe seus convites"}</span>
          </>
        )}
      </footer>
    </section>
  );
}
