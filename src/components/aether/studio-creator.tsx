import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Globe2, LockKeyhole, Search, X } from "lucide-react";
import { ProgressLoading } from "@/components/ui/progress-loading";
import { ManagerAvatar } from "@/components/game/manager-avatar";
import {
  MANAGER_SKINS,
  MANAGER_HAIR,
  MANAGER_OUTFITS,
  type ManagerProfile,
} from "@/lib/game/manager-profile";
import { money } from "@/lib/game/career";
import "./sharingan-screens.css";
import "../eclipse/creator.css";
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
type ChoiceClub = {
  id: string;
  name: string;
  short: string;
  color: string;
  color2?: string;
  logo?: string | undefined;
  rating: number;
  unlocked: boolean;
  lockLabel: string;
};
type Props = {
  step: number;
  loading: boolean;
  busy: boolean;
  profile: ManagerProfile;
  managerName: string;
  onName: (v: string) => void;
  onProfile: (p: Partial<ManagerProfile>) => void;
  countries: { name: string; code?: string | undefined }[];
  country: string;
  onCountry: (v: string) => void;
  query: string;
  onQuery: (v: string) => void;
  logosLoading: boolean;
  divisions: { name: string; clubs: ChoiceClub[] }[];
  selectedClub: string;
  onClub: (id: string, division: string) => void;
  summary?:
    | {
        name: string;
        division: string;
        country: string;
        cash: string;
        debt: string;
        stadium: string;
      }
    | undefined;
  financeMode: "realistic" | "sandbox";
  onFinanceMode: (v: "realistic" | "sandbox") => void;
  capital: number;
  onCapital: (v: number) => void;
  onStep: (v: number) => void;
  onClose: () => void;
  onStart: () => void;
  disabled: boolean;
};
const flag = (code?: string | undefined) =>
  code && code.length === 2
    ? String.fromCodePoint(...[...code.toUpperCase()].map((x) => 127397 + x.charCodeAt(0)))
    : "🌐";
export function StudioCreator(p: Props) {
  const [profilePage, setProfilePage] = useState<"identity" | "look">("identity"),
    [countryQuery, setCountryQuery] = useState(""),
    [divisionChoice, setDivisionChoice] = useState<{ country: string; name: string }>({
      country: "",
      name: "",
    });
  const [freeOnly, setFreeOnly] = useState(false);
  const division =
    divisionChoice.country === p.country && p.divisions.some((d) => d.name === divisionChoice.name)
      ? divisionChoice.name
      : "";
  const divisions = p.divisions
    .filter((d) => !division || d.name === division)
    .map((d) => ({ ...d, clubs: freeOnly ? d.clubs.filter((c) => c.unlocked) : d.clubs }))
    .filter((d) => d.clubs.length);
  const countries = p.countries.filter((c) => normalize(c.name).includes(normalize(countryQuery)));
  const picked = divisions.flatMap((d) => d.clubs).find((c) => c.id === p.selectedClub);
  const invalidAge = !Number.isInteger(p.profile.age) || p.profile.age < 18 || p.profile.age > 80;
  const hint = invalidAge
    ? "Idade entre 18 e 80 anos"
    : !p.managerName.trim()
      ? "Informe seu nome"
      : !p.profile.nationality.trim()
        ? "Informe a nacionalidade"
        : "";
  const resetFilters = () => {
    setFreeOnly(false);
    setDivisionChoice({ country: p.country, name: "" });
    p.onQuery("");
  };
  const count = divisions.reduce((n, d) => n + d.clubs.length, 0);
  const role = p.profile.role ?? "both",
    roleName =
      role === "both"
        ? "Presidente e treinador"
        : role === "president"
          ? "Presidente"
          : "Treinador";
  const s = p.summary;
  const swatch = (
    name: string,
    colors: readonly string[],
    value: number,
    change: (n: number) => void,
  ) => (
    <div className="sg-setting-field">
      <b>{name}</b>
      <div className="sg-swatch-row">
        {colors.map((color, i) => (
          <button
            type="button"
            key={i}
            style={{ background: color, "--swatch": color } as React.CSSProperties}
            aria-label={name + " " + (i + 1)}
            aria-pressed={value === i}
            onClick={() => change(i)}
          >
            {value === i && <Check size={15} />}
          </button>
        ))}
      </div>
    </div>
  );
  const choices = (name: string, labels: string[], value: number, change: (n: number) => void) => (
    <div className="sg-setting-field">
      <b>{name}</b>
      <div className="sg-option-row sg-wrap">
        {labels.map((label, i) => (
          <button key={i} aria-pressed={i === value} onClick={() => change(i)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <section
      className="sg-screen sg-creator be-create"
      data-step={p.step}
      data-studio="creator"
      data-sharingan-screen="creator"
      data-elite-flow="creator"
      role="dialog"
      aria-modal="true"
      aria-label="Criar carreira"
    >
      <header className="sg-top">
        <div>
          <small>BLUE ECLIPSE · NOVA CARREIRA</small>
          <h1>{["Identidade profissional", "Escolher clube", "Assinar contrato"][p.step]}</h1>
        </div>
        <nav className="sg-stepnav" aria-label="Etapas da criação">
          {["Perfil", "Clube", "Contrato"].map((label, i) => (
            <button
              key={label}
              disabled={i > p.step || p.busy}
              aria-current={i === p.step ? "step" : undefined}
              aria-pressed={i === p.step}
              onClick={() => p.onStep(i)}
            >
              {i < p.step ? <Check size={14} /> : i + 1} {label}
            </button>
          ))}
        </nav>
        <button aria-label="Fechar" disabled={p.busy} onClick={p.onClose}>
          <X size={18} />
        </button>
      </header>
      {p.loading ? (
        <ProgressLoading
          embedded world
          title="Preparando o mundo"
          description="Organizando os clubes por país e divisão."
          stage="Nova carreira"
        />
      ) : (
        <main className="sg-creator-main" key={p.step}>
          {p.step === 0 && (
            <div className="be-identity">
              <aside className="be-idcard">
                <span className="be-kicker">Credencial</span>
                <ManagerAvatar profile={p.profile} />
                <h2>{p.managerName.trim() || "Novo perfil"}</h2>
                <small>
                  {p.profile.nationality || "—"} · {p.profile.age || "—"} anos
                </small>
                <b>{roleName}</b>
              </aside>
              <section className="be-customize">
                <nav>
                  {(
                    [
                      ["identity", "Identidade"],
                      ["look", "Aparência"],
                    ] as const
                  ).map(([page, title]) => (
                    <button
                      key={page}
                      aria-pressed={profilePage === page}
                      onClick={() => setProfilePage(page)}
                    >
                      {title}
                    </button>
                  ))}
                </nav>
                {profilePage === "identity" ? (
                  <div className="be-credentials be-scroll">
                    <div className="be-fields">
                      <label>
                        Nome
                        <input
                          maxLength={28}
                          value={p.managerName}
                          onChange={(e) => p.onName(e.target.value)}
                          placeholder="Seu nome"
                        />
                      </label>
                      <label>
                        Idade
                        <input
                          type="number"
                          min={18}
                          max={80}
                          aria-invalid={invalidAge}
                          value={p.profile.age || ""}
                          onChange={(e) => p.onProfile({ age: Number(e.target.value) })}
                        />
                      </label>
                      <label>
                        Nacionalidade
                        <input
                          maxLength={40}
                          value={p.profile.nationality}
                          onChange={(e) => p.onProfile({ nationality: e.target.value })}
                        />
                      </label>
                      <label>
                        Estilo
                        <select
                          value={p.profile.style}
                          onChange={(e) =>
                            p.onProfile({ style: e.target.value as ManagerProfile["style"] })
                          }
                        >
                          <option value="equilibrado">Equilibrado</option>
                          <option value="ofensivo">Ofensivo</option>
                          <option value="defensivo">Defensivo</option>
                        </select>
                      </label>
                    </div>
                    <div role="group" aria-label="Cargo inicial" className="be-jobs">
                      {(
                        [
                          ["coach", "Treinador", "Elenco, treinos e partidas"],
                          ["president", "Presidente", "Finanças e estrutura"],
                          ["both", "Ambos", "Comando completo"],
                        ] as const
                      ).map(([id, label, description]) => (
                        <button
                          key={id}
                          aria-pressed={role === id}
                          onClick={() => p.onProfile({ role: id })}
                        >
                          <b>
                            {label}
                            {role === id && <Check size={15} />}
                          </b>
                          <small>{description}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="be-looks be-scroll">
                    <>
                      {swatch("Tom de pele", MANAGER_SKINS, p.profile.skin, (v) =>
                        p.onProfile({ skin: v }),
                      )}
                      {swatch("Cor do cabelo", MANAGER_HAIR, p.profile.hairColor, (v) =>
                        p.onProfile({ hairColor: v }),
                      )}
                      {choices(
                        "Cabelo",
                        ["Raspado", "Curto", "Penteado", "Cacheado", "Degradê"],
                        p.profile.hair,
                        (v) => p.onProfile({ hair: v }),
                      )}
                      {choices("Barba", ["Sem barba", "Bigode", "Completa"], p.profile.beard, (v) =>
                        p.onProfile({ beard: v }),
                      )}
                      {swatch("Roupa", MANAGER_OUTFITS, p.profile.outfit, (v) =>
                        p.onProfile({ outfit: v }),
                      )}
                    </>
                  </div>
                )}
              </section>
            </div>
          )}
          {p.step === 1 && (
            <div className="be-world">
              <aside>
                <label className="be-find">
                  <Search size={15} />
                  <input
                    aria-label="Buscar país"
                    placeholder="País"
                    value={countryQuery}
                    onChange={(e) => setCountryQuery(e.target.value)}
                  />
                </label>
                <div className="be-scroll" key={countryQuery}>
                  {countries.map((c) => (
                    <button
                      key={c.name}
                      aria-pressed={c.name === p.country}
                      onClick={() => {
                        if (c.name !== p.country) {
                          setDivisionChoice({ country: c.name, name: "" });
                          p.onCountry(c.name);
                        }
                      }}
                    >
                      <span>{flag(c.code)}</span>
                      {c.name}
                    </button>
                  ))}
                  {!countries.length && (
                    <button onClick={() => setCountryQuery("")}>Ver países</button>
                  )}
                </div>
              </aside>
              <section>
                <div className="be-world-top">
                  <select
                    aria-label="Filtrar divisão"
                    disabled={!p.country}
                    value={division}
                    onChange={(e) =>
                      setDivisionChoice({ country: p.country, name: e.target.value })
                    }
                  >
                    <option value="">Todas as divisões</option>
                    {p.divisions.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <button aria-pressed={freeOnly} onClick={() => setFreeOnly(!freeOnly)}>
                    Disponíveis
                  </button>
                </div>
                <label className="be-find">
                  <Search size={15} />
                  <input
                    value={p.query}
                    onChange={(e) => p.onQuery(e.target.value)}
                    placeholder="Buscar clube"
                    aria-label="Buscar clube"
                  />
                  <small>{count}</small>
                </label>
                <div
                  className="be-scroll"
                  key={JSON.stringify([p.country, p.query, division, freeOnly])}
                >
                  {!p.country ? (
                    <p>Escolha o país do clube.</p>
                  ) : (
                    !count && (
                      <>
                        <p>Nenhum clube encontrado.</p>
                        <button onClick={resetFilters}>Limpar filtros</button>
                      </>
                    )
                  )}
                  {divisions.map((d) => (
                    <section className="be-division" key={d.name}>
                      <h3>{d.name}</h3>
                      {d.clubs.map((c) => (
                        <button
                          key={c.id}
                          disabled={!c.unlocked}
                          aria-pressed={c.id === p.selectedClub}
                          onClick={() => p.onClub(c.id, d.name)}
                        >
                          {c.logo ? (
                            <img src={c.logo} alt="" />
                          ) : (
                            <span style={{ background: c.color, color: c.color2 }}>{c.short}</span>
                          )}
                          <b>{c.name}</b>
                          <small>
                            {c.unlocked ? (
                              "GER " + c.rating
                            ) : (
                              <>
                                <LockKeyhole size={11} />
                                {c.lockLabel}
                              </>
                            )}
                          </small>
                        </button>
                      ))}
                    </section>
                  ))}
                </div>
              </section>
              <aside className="be-offer be-scroll">
                {s ? (
                  <>
                    <header>
                      {picked?.logo ? <img src={picked.logo} alt="" /> : <Globe2 size={24} />}
                      <h2>{s.name}</h2>
                      <small>
                        {s.country} · {s.division}
                      </small>
                    </header>
                    {[
                      ["Orçamento", s.cash],
                      ["Dívida estimada", s.debt],
                      ["Estádio", s.stadium],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <small>{k}</small>
                        <b>{v}</b>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <Globe2 size={32} />
                    <h2>Seu próximo clube</h2>
                    <p>Escolha um clube para comparar o orçamento, a dívida e o estádio.</p>
                  </>
                )}
                {p.logosLoading && <small role="status">Carregando escudos…</small>}
              </aside>
            </div>
          )}
          {p.step === 2 && (
            <div className="be-identity">
              <aside className="be-idcard">
                <span className="be-kicker">Contrato</span>
                <ManagerAvatar profile={p.profile} />
                <h2>{p.managerName}</h2>
                <small>{roleName}</small>
                <b>{s?.name}</b>
              </aside>
              <section className="be-contract be-scroll">
                <header>
                  <div>
                    <h2>{s?.name}</h2>
                    <small>
                      {s?.division} · {s?.country}
                    </small>
                  </div>
                  <div>
                    <small>Orçamento do clube</small>
                    <b>{s?.cash}</b>
                  </div>
                </header>
                <div className="be-jobs">
                  <button
                    aria-pressed={p.financeMode === "realistic"}
                    onClick={() => p.onFinanceMode("realistic")}
                  >
                    <b>Realista</b>
                    <small>Finanças do clube e cobrança de dívidas.</small>
                  </button>
                  <button
                    aria-pressed={p.financeMode === "sandbox"}
                    onClick={() => p.onFinanceMode("sandbox")}
                  >
                    <b>Livre</b>
                    <small>Escolha um aporte em dinheiro fictício.</small>
                  </button>
                </div>
                {p.financeMode === "sandbox" ? (
                  <div className="be-injection">
                    <b>Aporte inicial</b>
                    <div>
                      {[0, 10e6, 50e6, 100e6, 500e6].map((v) => (
                        <button
                          key={v}
                          aria-pressed={p.capital === v}
                          onClick={() => p.onCapital(v)}
                        >
                          {v ? money(v) : "Sem aporte"}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="be-terms">
                    <div>
                      <small>Dívida estimada</small>
                      <b>{s?.debt}</b>
                    </div>
                    <div>
                      <small>Estádio</small>
                      <b>{s?.stadium}</b>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      )}
      <footer className="sg-creator-footer">
        <button
          disabled={p.busy}
          onClick={() => (p.step === 0 ? p.onClose() : p.onStep(p.step - 1))}
        >
          <ArrowLeft size={16} /> Voltar
        </button>
        <span role="status">
          {!p.loading &&
            (p.step === 0
              ? hint
              : p.step === 1
                ? (s?.name ?? "Escolha seu clube")
                : p.financeMode === "realistic"
                  ? "Realista"
                  : "Aporte de " + money(p.capital))}
        </span>
        <button
          className="sg-primary"
          disabled={p.disabled || p.busy || !!hint}
          onClick={() => (p.step === 2 ? p.onStart() : p.onStep(p.step + 1))}
        >
          {p.busy ? "Criando carreira…" : p.step === 2 ? "Assinar e iniciar" : "Continuar"}
          <ArrowRight size={17} />
        </button>
      </footer>
    </section>
  );
}
