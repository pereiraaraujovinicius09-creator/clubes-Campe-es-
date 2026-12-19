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
function Area({
  title,
  subtitle,
  children,
  footer,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section className={"sg-pane sg-dept-pane " + className}>
      <header>
        <h3>{title}</h3>
        {subtitle && <small>{subtitle}</small>}
      </header>
      <div className="sg-scroll sg-dept-scroll">{children}</div>
      {footer && <footer>{footer}</footer>}
    </section>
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
      <ScreenHead kicker="Mesa de operações" title="Mercado de transferências" Icon={ArrowLeftRight}>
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
type Talent = { id: string; name: string; detail: string; potential: ReactNode; open: () => void };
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
  return (
    <div
      className="sg-screen sg-dept sg-academy"
      data-studio="academy"
      data-sharingan-screen="academy"
    >
      <ScreenHead kicker="FORMAÇÃO DE TALENTOS" title="Academia do clube" Icon={GraduationCap}>
        <Stat label="CT" value={level + "/5"} />
        <Stat label="PROMOVIDOS" value={promoted} />
        <Stat label="CUSTO SEMANAL" value={cost} />
      </ScreenHead>
      <div className="sg-dept-body">
        <Area
          title="Caminho ao profissional"
          subtitle="Categorias e desenvolvimento"
          footer={
            <button className="sg-primary" onClick={onTrain}>
              Planejar desenvolvimento <TrendingUp size={15} />
            </button>
          }
        >
          <div className="sg-dept-list sg-academy-steps">
            {categories.map((x, i) => (
              <button key={x.name} onClick={x.open}>
                <span className="sg-dept-rating">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <b>{x.name}</b>
                  <small>
                    {x.count} atletas · {x.focus}
                  </small>
                </span>
                <strong>{x.overall} GER</strong>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
        </Area>
        <Area
          title="Destaques do observatório"
          subtitle="Destaques em evolução"
          footer={
            <button className="sg-primary" onClick={onPromote}>
              Avaliar promoção <ArrowUpCircle size={15} />
            </button>
          }
        >
          <div className="sg-dept-list">
            {stars.map((t, i) => (
              <button key={t.id} onClick={t.open}>
                <span className="sg-dept-rating">{i + 1}</span>
                <span>
                  <b>{t.name}</b>
                  <small>{t.detail}</small>
                </span>
                <strong>{t.potential}</strong>
                <ArrowRight size={14} />
              </button>
            ))}
            {!stars.length && <p>Nenhum atleta disponível.</p>}
          </div>
        </Area>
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
  return (
    <div className="sg-screen sg-dept sg-board" data-studio="board" data-sharingan-screen="board">
      <ScreenHead kicker={"DIRETORIA / " + season} title="Gestão do clube" Icon={Building2}>
        <Stat label="CAIXA" value={cash} />
        <Stat label="DÍVIDA" value={debt} />
      </ScreenHead>
      <div className="sg-dept-body sg-board-body">
        <Area
          title="Saúde financeira"
          subtitle={manager}
          footer={
            <button className="sg-primary" onClick={onFinance}>
              Abrir tesouraria <Wallet size={17} />
            </button>
          }
        >
          <div className="sg-reserve">
            <small>RESERVA OPERACIONAL</small>
            <b>{coverage ? "Reserva coberta" : "Abaixo da reserva"}</b>
            <div
              role="meter"
              aria-label="Cobertura da reserva"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.max(0, Math.min(100, reservePct))}
            >
              <i style={{ width: Math.max(0, Math.min(100, reservePct)) + "%" }} />
            </div>
            <small>Reserva necessária: {reserve}</small>
          </div>
          <div className="sg-dept-figures">
            <Stat label="SALDO SEMANAL" value={weekly} />
            <Stat label="VITÓRIAS" value={wins} />
          </div>
        </Area>
        <Area title="Departamentos" subtitle="Acesso direto a cada setor">
          <div className="sg-dept-list sg-board-links">
            {items.map(({ id, Icon, title, value, detail, open }) => (
              <button key={id} onClick={open}>
                <Icon size={18} />
                <span>
                  <b>{title}</b>
                  <small>{detail}</small>
                </span>
                <strong>{value}</strong>
                <ArrowRight size={13} />
              </button>
            ))}
          </div>
        </Area>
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
