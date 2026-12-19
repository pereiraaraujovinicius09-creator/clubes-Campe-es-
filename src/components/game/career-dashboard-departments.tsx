import { useState, type ReactNode } from "react";
import {
  Activity,
  Building2,
  ArrowLeftRight,
  Trophy,
  Briefcase,
  Search,
  ChevronRight,
  Globe2,
  ShieldPlus,
  Users,
  CalendarDays,
  Shirt,
  Wallet,
  ArrowUpRight,
  X,
  Star,
} from "lucide-react";
import {
  MECHANIC_GROUPS as groups,
  mechanicSignal,
  type MechanicRoute,
} from "@/lib/game/mechanic-directory";
import type { CareerV2 } from "@/lib/game/career";
import { canPreside, roleOf } from "@/lib/game/professional-career";
import "@/components/eclipse/dashboard.css";

const icons = [Activity, Building2, ArrowLeftRight, Trophy, Briefcase];
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const team = [
  ["lineup", Shirt],
  [26, Globe2],
  ["search", ArrowLeftRight],
  [11, ShieldPlus],
  [27, Users],
  ["finance", Wallet],
  ["calendar", CalendarDays],
  [24, Briefcase],
] as const;
const board = [
  ["vice-president", Briefcase],
  ["finance", Wallet],
  [4, Building2],
  [5, Briefcase],
  [8, Building2],
  [9, Users],
  [26, Globe2],
  ["calendar", CalendarDays],
  [24, Briefcase],
] as const;
type Props = {
  career: CareerV2;
  onOpen: (route: MechanicRoute) => void;
  children?: ReactNode;
  onExpand?: () => void;
  full?: boolean;
};

export function CareerDashboardDepartments({
  career: c,
  onOpen,
  children,
  onExpand,
  full = false,
}: Props) {
  const [active, setActive] = useState(full ? "Futebol" : "Atalhos");
  const [query, setQuery] = useState("");
  const favorites = roleOf(c) === "president" ? board : team;
  const q = normalize(query);
  const all = groups
    .flatMap((group, index) => group.items.map((item) => ({ ...item, group: group.name, index })))
    .filter((m) => m.id !== "vice-president" || canPreside(c));
  const rows = q
    ? all.filter((m) => normalize(m.label + " " + m.description + " " + m.group).includes(q))
    : active === "Atalhos"
      ? favorites.flatMap(([id]) => all.filter((m) => m.id === id))
      : all.filter((m) => m.group === active);
  const search = (
    <label className="be-search">
      <Search size={16} />
      <input
        aria-label={full ? "Buscar função do jogo" : "Buscar função na central"}
        placeholder="Buscar função"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setQuery("");
        }}
      />
      {query && (
        <button aria-label="Limpar busca" onClick={() => setQuery("")}>
          <X size={15} />
        </button>
      )}
    </label>
  );
  return (
    <section
      className="be-directory sg-directory"
      data-full={full}
      aria-label={full ? "Central de departamentos" : "Departamentos na central"}
    >
      <header>
        {full ? (
          <div>
            <span className="be-kicker">Gestão</span>
            <h2>Departamentos</h2>
          </div>
        ) : null}
        {search}
        {onExpand && (
          <button className="be-expand" onClick={onExpand}>
            Funções <ArrowUpRight size={15} />
          </button>
        )}
      </header>
      {(!q && children) || (
        <>
          {(full || !children) && (
            <nav aria-label="Áreas de gestão">
              {["Atalhos", ...groups.map((g) => g.name)].map((name, i) => {
                const Icon = icons[i - 1] ?? Star;
                return (
                  <button
                    key={name}
                    aria-pressed={!q && active === name}
                    onClick={() => {
                      setActive(name);
                      setQuery("");
                    }}
                  >
                    <Icon size={16} />
                    <span>{name}</span>
                  </button>
                );
              })}
            </nav>
          )}
          <div className="be-scroll" key={active + ":" + q} tabIndex={0}>
            <div className="sg-directory-grid">
              {rows.map((m) => {
                const Icon =
                  favorites.find(([id]) => id === m.id)?.[1] ?? icons[m.index] ?? ArrowUpRight;
                const alert = mechanicSignal(c, m.id);
                return (
                  <button key={m.id} onClick={() => onOpen(m.route)} title={m.description}>
                    <Icon size={18} />
                    <span>
                      <b>{m.label}</b>
                      <small data-alert={!!alert}>{alert ?? m.description}</small>
                    </span>
                    <ChevronRight size={15} />
                  </button>
                );
              })}
            </div>
            {!rows.length && (
              <div className="be-no-functions">
                <p>Nenhuma função encontrada.</p>
                <button onClick={() => setQuery("")}>Limpar filtro</button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
