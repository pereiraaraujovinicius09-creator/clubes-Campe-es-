import { useState, type ReactNode } from "react";
import "../eclipse/offices.css";
import {
  Globe2,
  ArrowRight,
  ArrowLeftRight,
  Search,
  Star,
  Wallet,
  Trophy,
  TrendingUp,
  ArrowUpCircle,
  CalendarDays,
  Activity,
  Building2,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";
import "./sharingan-screens.css";
type MarketTarget = {
  id: string;
  name: ReactNode;
  detail: string;
  rating: number | string;
  fee: string;
  open: () => void;
};
type Sector = "GOL" | "DEF" | "MEI" | "ATA";
type MarketView = "buscar" | "propostas" | "observados" | "vender" | "contratos" | "historico";
function ScreenHead({
  kicker,
  title,
  Icon,
  children,
}: {
  kicker: string;
  title: string;
  Icon: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <header className="sg-dept-head">
      <Icon size={22} />
      <div>
        <small>{kicker}</small>
        <h2>{title}</h2>
      </div>
      <div className="sg-dept-metrics">{children}</div>
    </header>
  );
}
function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="sg-dept-stat">
      <small>{label}</small>
      <b>{value}</b>
    </div>
  );
}
export function StudioMarket({
  budget,
  salary,
  searchCount,
  deals,
  watch,
  targets,
  onOpen,
  sectors,
  onSector,
}: {
  budget: string;
  salary: string;
  searchCount: number;
  deals: number;
  watch: number;
  sales: number;
  contracts: number;
  history: number;
  targets: MarketTarget[];
  onOpen: (id: MarketView) => void;
  sectors?: Record<Sector, number>;
  onSector?: (pos: Sector) => void;
}) {
  return (
    <div
      className="sg-screen sg-dept sg-market be-scout"
      data-studio="market"
      data-sharingan-screen="market"
    >
      <ScreenHead
        kicker="Mesa de operações"
        title="Mercado de transferências"
        Icon={ArrowLeftRight}
      >
        <Stat label="VERBA DISPONÍVEL" value={budget} />
        <Stat label="MARGEM SALARIAL / MÊS" value={salary} />
      </ScreenHead>
      <div className="sg-dept-body be-office-grid">
        <section className="sg-dept-pane sg-market-command be-positions">
          <button className="be-scout-search" onClick={() => onOpen("buscar")}>
            <Search size={17} />
            <b>Encontrar reforços</b>
            <span>{searchCount.toLocaleString("pt-BR")}</span>
            <ArrowRight size={15} />
          </button>
          {sectors && onSector && (
            <>
              <h3>Dentro da verba por setor</h3>
              <div className="be-sector-grid">
                {(
                  [
                    ["GOL", "Goleiros"],
                    ["DEF", "Defensores"],
                    ["MEI", "Meias"],
                    ["ATA", "Atacantes"],
                  ] as const
                ).map(([id, title]) => (
                  <button key={id} onClick={() => onSector(id)}>
                    <span>{title}</span>
                    <strong>{sectors[id]}</strong>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="be-market-links">
            <button onClick={() => onOpen("propostas")}>
              <ArrowLeftRight size={15} />
              Propostas <b>{deals}</b>
            </button>
            <button onClick={() => onOpen("observados")}>
              <Star size={15} />
              Observados <b>{watch}</b>
            </button>
          </div>
        </section>
        <section className="sg-dept-pane be-radar">
          <h3>Indicações dentro da verba</h3>
          <div className="be-scroll" tabIndex={0}>
            {targets.length ? (
              targets.map((t) => (
                <button key={t.id} onClick={t.open}>
                  <span>{t.rating}</span>
                  <span>
                    <b>{t.name}</b>
                    <small>{t.detail}</small>
                  </span>
                  <strong>{t.fee}</strong>
                  <ArrowRight size={13} />
                </button>
              ))
            ) : (
              <p>Nenhum alvo dentro da verba.</p>
            )}
          </div>
          <small>Valores estimados, sujeitos a negociação.</small>
        </section>
      </div>
    </div>
  );
}
type Category = {
  name: string;
  count: number;
  focus: string;
  overall: number | string;
  open: () => void;
};
type Talent = {
  category: string;
  gain: number;
  id: string;
  name: string;
  detail: string;
  potential: string;
  open: () => void;
};
export function StudioAcademy({
  cost,
  level,
  promoted,
  categories,
  stars,
  onTrain,
  onPromote,
}: {
  cost: string;
  level: number;
  promoted: number;
  categories: Category[];
  stars: Talent[];
  onTrain: () => void;
  onPromote: () => void;
}) {
  const [group, selectGroup] = useState("Todas");
  const [sort, setSort] = useState<"gain" | "rating">("gain");
  const list = stars.filter((t) => group === "Todas" || t.category === group);
  if (sort === "rating") list.sort((a, b) => Number(b.potential) - Number(a.potential));
  return (
    <div
      className="sg-screen sg-dept sg-academy be-youth"
      data-studio="academy"
      data-sharingan-screen="academy"
    >
      <ScreenHead kicker="FORMAÇÃO DE TALENTOS" title="Academia do clube" Icon={GraduationCap}>
        <Stat label="CT" value={level + "/5"} />
        <Stat label="PROMOVIDOS" value={promoted} />
        <Stat label="CUSTO SEMANAL" value={cost} />
      </ScreenHead>
      <div className="sg-dept-body be-sectors">
        <section className="sg-dept-pane">
          <header>
            <h3>Categorias</h3>
            <small>{stars.length} atletas</small>
          </header>
          <div className="sg-dept-scroll be-scroll">
            <div className="sg-academy-steps be-levels">
              {categories.map((cat) => (
                <button key={cat.name} onClick={cat.open} disabled={!cat.count}>
                  <span>
                    <b>{cat.name}</b>
                    <small>
                      {cat.count} atletas · {cat.focus}
                    </small>
                  </span>
                  <span>
                    <b>{cat.overall}</b>
                    <small>GER médio</small>
                  </span>
                  <ArrowRight size={14} />
                </button>
              ))}
            </div>
          </div>
          <footer>
            <button className="sg-primary" onClick={onTrain}>
              <TrendingUp size={15} />
              Planejar desenvolvimento
            </button>
          </footer>
        </section>
        <section className="sg-dept-pane">
          <header>
            <h3>Destaques do observatório</h3>
            <select
              aria-label="Ordenar talentos"
              value={sort}
              onChange={(e) => setSort(e.target.value === "gain" ? "gain" : "rating")}
            >
              <option value="gain">Evolução</option>
              <option value="rating">Maior GER</option>
            </select>
          </header>
          <div className="be-youth-ranking">
            <nav aria-label="Categorias do observatório">
              {["Todas", ...categories.map((cat) => cat.name)].map((cat) => (
                <button key={cat} onClick={() => selectGroup(cat)} aria-pressed={group === cat}>
                  {cat}
                </button>
              ))}
            </nav>
            <div className="be-scroll" key={group + sort}>
              {list.map((t) => (
                <button key={t.id} onClick={t.open}>
                  <strong>{t.potential}</strong>
                  <span>
                    <b>{t.name}</b>
                    <small>{t.detail}</small>
                  </span>
                  <small>
                    {t.gain === 0 ? "Estável" : (t.gain > 0 ? "+" : "") + t.gain + " GER"}
                  </small>
                  <ArrowRight size={13} />
                </button>
              ))}
              {!list.length && <p>Sem atletas nesta categoria.</p>}
            </div>
          </div>
          <footer>
            <button className="sg-primary" onClick={onPromote}>
              <ArrowUpCircle size={15} />
              Avaliar promoção
            </button>
          </footer>
        </section>
      </div>
    </div>
  );
}
type BoardItem = {
  id: string;
  Icon: LucideIcon;
  title: string;
  value: string;
  detail: string;
  open: () => void;
};
export function StudioBoard({
  season,
  manager,
  cash,
  reserve,
  debt,
  weekly,
  coverage,
  reservePct,
  wins,
  onFinance,
  items,
}: {
  season: string | number;
  manager: string;
  cash: string;
  reserve: string;
  debt: string;
  weekly: string;
  coverage: boolean;
  reservePct: number;
  wins: string;
  onFinance: () => void;
  items: BoardItem[];
}) {
  const [filter, setFilter] = useState("Todas");
  const [query, setQuery] = useState("");
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const groupFor = (id: string) =>
    id.startsWith("naming-") || id === "patrocinio"
      ? "Comercial"
      : ["divida", "financas", "fontes"].includes(id)
        ? "Finanças"
        : "Clube";
  const visible = items.filter((item) =>
    query.trim()
      ? normalize(item.title + " " + item.detail).includes(normalize(query))
      : filter === "Todas" || filter === groupFor(item.id),
  );
  return (
    <div
      className="sg-screen sg-dept sg-board be-board"
      data-studio="board"
      data-sharingan-screen="board"
    >
      <ScreenHead kicker={"DIRETORIA / " + season} title="Gestão do clube" Icon={Building2}>
        <Stat label="CAIXA" value={cash} />
        <Stat label="DÍVIDA" value={debt} />
      </ScreenHead>
      <div className="sg-dept-body be-sectors">
        <section className="sg-dept-pane be-solvency">
          <header>
            <h3>Reserva operacional</h3>
          </header>
          <div className="be-scroll">
            <b data-risk={!coverage}>{coverage ? "Reserva coberta" : "Abaixo da reserva"}</b>
            <div
              className="be-cover"
              role="meter"
              aria-label="Cobertura da reserva"
              aria-valuenow={Math.round(reservePct)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <i style={{ width: reservePct + "%" }} />
            </div>
            <div>
              <small>Reserva necessária</small>
              <b>{reserve}</b>
            </div>
            <div>
              <small>Saldo semanal</small>
              <b>{weekly}</b>
            </div>
            <div>
              <small>Vitórias</small>
              <b>{wins}</b>
            </div>
          </div>
          <footer>
            <button className="sg-primary" onClick={onFinance}>
              Abrir tesouraria <ArrowRight size={15} />
            </button>
          </footer>
        </section>
        <section className="sg-dept-pane be-board-menu">
          <header>
            <Search size={15} />
            <input
              type="search"
              aria-label="Buscar setor"
              placeholder="Buscar setor"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </header>
          <nav aria-label="Áreas da diretoria">
            {["Todas", "Clube", "Finanças", "Comercial"].map((g) => (
              <button
                key={g}
                aria-label={"Filtrar por " + g}
                aria-pressed={!query.trim() && filter === g}
                onClick={() => {
                  setQuery("");
                  setFilter(g);
                }}
              >
                {g}
              </button>
            ))}
          </nav>
          <div className="sg-board-links be-scroll" key={filter + query}>
            {visible.map(({ id, Icon, title, value, detail, open }) => (
              <button key={id} onClick={open}>
                <Icon size={17} />
                <span>
                  <b>{title}</b>
                  <small>{detail}</small>
                </span>
                <strong>{value}</strong>
                <ArrowRight size={14} />
              </button>
            ))}
            {!visible.length && (
              <button
                onClick={() => {
                  setQuery("");
                  setFilter("Todas");
                }}
              >
                Mostrar todos os setores
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
type SeasonFixture = {
  id: string;
  date: string;
  crest: ReactNode;
  name: string;
  competition: string;
  venue: string;
  score?: string | undefined;
};
export function StudioSeason({
  season,
  date,
  position,
  points,
  played,
  scheduled,
  recent,
  fixtures,
  results,
  onOpen,
}: {
  season: string | number;
  date: string;
  position: number;
  points: number;
  played: number;
  scheduled: number;
  recent: string[];
  fixtures: SeasonFixture[];
  results: SeasonFixture[];
  onOpen: (t: "calendario" | "tabela" | "inicio" | "desempenho" | "selecoes") => void;
}) {
  const [past, showPast] = useState(false);
  const list = past ? results : fixtures;
  return (
    <section
      className="sg-screen sg-dept sg-season be-season"
      data-studio="season"
      data-sharingan-screen="season"
    >
      <ScreenHead kicker="CAMPANHA DO CLUBE" title={"Temporada " + season} Icon={CalendarDays}>
        <Stat label="DATA" value={date} />
        <Stat label="POSIÇÃO" value={position ? position + "º" : "—"} />
        <Stat label="PONTOS" value={points} />
      </ScreenHead>
      <div className="sg-dept-body be-office-grid">
        <section className="sg-dept-pane be-games">
          <nav aria-label="Partidas do clube">
            <button aria-pressed={!past} onClick={() => showPast(false)}>
              Próximos jogos
            </button>
            <button aria-pressed={past} onClick={() => showPast(true)}>
              Resultados
            </button>
            <button onClick={() => onOpen("calendario")}>
              <CalendarDays size={15} />
              Calendário
            </button>
          </nav>
          <div className="be-scroll" key={String(past)} tabIndex={0}>
            {list.length ? (
              list.map((f) => (
                <button key={f.id} onClick={() => onOpen("calendario")}>
                  <time>{f.date}</time>
                  {f.crest}
                  <span>
                    <b>{f.name}</b>
                    <small>{f.competition}</small>
                  </span>
                  <small>{f.venue}</small>
                  {f.score ? <strong>{f.score}</strong> : <ArrowRight size={15} />}
                </button>
              ))
            ) : (
              <p>{past ? "Nenhum jogo disputado." : "Sem compromissos pendentes."}</p>
            )}
          </div>
        </section>
        <section className="sg-dept-pane be-campaign">
          <div>
            <div>
              <span>Jogos disputados</span>
              <b>
                {played} / {scheduled}
              </b>
            </div>
            <progress aria-label="Jogos disputados" max={Math.max(1, scheduled)} value={played} />
            <div>
              <span>Últimos cinco</span>
              <span className="be-form">
                {recent.length
                  ? recent.map((r, i) => (
                      <b key={i} data-result={r}>
                        {r}
                      </b>
                    ))
                  : "—"}
              </span>
            </div>
          </div>
          {(
            [
              ["tabela", Trophy, "Competições"],
              ["selecoes", Globe2, "Seleções nacionais"],
              ["desempenho", Activity, "Desempenho da equipe"],
            ] as const
          ).map(([tab, Icon, title]) => (
            <button key={tab} onClick={() => onOpen(tab)}>
              <Icon size={16} />
              <span>{title}</span>
              <ArrowRight size={14} />
            </button>
          ))}
        </section>
      </div>
    </section>
  );
}
