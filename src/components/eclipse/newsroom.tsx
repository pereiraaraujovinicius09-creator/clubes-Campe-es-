import { useMemo, useState } from "react";
import { ArrowRight, ChevronRight, Globe2, Newspaper, Search, X } from "lucide-react";
import type { CareerV2, NewsItem } from "@/lib/game/career";
import { clubNews, worldNews, marketRumors } from "@/lib/game/club-news";
import { careerClub } from "@/lib/game/seasons";
import { Crest } from "@/components/game/onboarding";
import "./dashboard.css";
import "./newsroom.css";

type Destination = "tabela" | "calendario" | "mercado" | "condicao" | "clube";
const sections = [
  ["all", "Todas"],
  ["result", "Resultados"],
  ["info", "Clube"],
  ["offer", "Propostas"],
  ["transfer", "Mercado"],
  ["world", "Mundo"],
  ["rumors", "Bastidores"],
  ["medical", "Lesões"],
] as const;
type Filter = (typeof sections)[number][0];
const date = (d: string) => d.slice(0, 10).split("-").reverse().join("/");
const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

function related(item: NewsItem, filter: Filter): [Destination, string] {
  if (item.id.startsWith("medical-")) return ["condicao", "Condição física"];
  if (item.id.startsWith("preview-")) return ["calendario", "Ver calendário"];
  if (item.kind === "transfer" || item.kind === "offer" || filter === "rumors")
    return ["mercado", "Abrir mercado"];
  if (item.kind === "result" || item.id.startsWith("standings-"))
    return ["tabela", "Ver competições"];
  return ["clube", "Gestão do clube"];
}
export function ClubNews({
  career,
  onOpen,
}: {
  career: CareerV2;
  onOpen?: (to: Destination) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all"),
    [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const feed = useMemo(() => {
    if (filter === "world") return worldNews(career);
    if (filter === "rumors") return marketRumors(career);
    return clubNews(career).filter(
      (n) =>
        filter === "all" ||
        n.kind === filter ||
        (filter === "medical" && n.id.startsWith("medical-")),
    );
  }, [career, filter]);
  const q = clean(query);
  const items = q ? feed.filter((item) => clean(item.title + " " + item.body).includes(q)) : feed;
  const article = items.find((n) => n.id === selected) ?? items[0],
    club = careerClub(career, career.clubId);
  const category = (n: NewsItem) =>
    filter === "rumors"
      ? "Rumor simulado"
      : filter === "world"
        ? "Mundo"
        : n.id.startsWith("medical-")
          ? "Lesões"
          : n.kind === "result"
            ? "Partida"
            : n.kind === "offer"
              ? "Proposta"
              : n.kind === "transfer"
                ? "Mercado"
                : "Clube";
  const link = article && filter !== "world" ? related(article, filter) : null;
  return (
    <section
      className="sg-screen sg-newsroom be-press"
      data-aether-department="news"
      data-sharingan-screen="news"
    >
      <header>
        <Newspaper size={20} />
        <h2>Central de imprensa</h2>
        <span>{date(career.date)}</span>
        <label className="be-search">
          <Search size={16} />
          <input
            aria-label="Buscar notícia"
            value={query}
            placeholder="Buscar notícia"
            onChange={(e) => {
              setSelected(null);
              setQuery(e.target.value);
            }}
          />
          {query && (
            <button aria-label="Limpar busca" onClick={() => setQuery("")}>
              <X size={14} />
            </button>
          )}
        </label>
      </header>
      <nav className="sg-news-filters" aria-label="Categorias de notícias">
        {sections.map(([key, label]) => (
          <button
            key={key}
            aria-pressed={filter === key}
            onClick={() => {
              setFilter(key);
              setSelected(null);
              setQuery("");
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="be-reader">
        <aside className="be-scroll" aria-label="Lista de notícias" key={filter + q}>
          {items.map((n) => (
            <button
              key={n.id}
              aria-pressed={article?.id === n.id}
              onClick={() => setSelected(n.id)}
              aria-label={"Ler notícia: " + n.title}
            >
              <span>
                <small>
                  {category(n)} · {date(n.date)}
                </small>
                <b>{n.title}</b>
              </span>
              <ChevronRight size={15} />
            </button>
          ))}
          {!items.length && (
            <p>{q ? "Nenhuma notícia encontrada." : "Nenhuma notícia nesta categoria."}</p>
          )}
        </aside>
        <article aria-label="Notícia selecionada">
          {article ? (
            <>
              <div key={article.id} className="be-scroll" tabIndex={0}>
                <header>
                  {filter === "world" ? <Globe2 size={38} /> : <Crest club={club} size={44} />}
                  <div>
                    <small>
                      {category(article)} · {date(article.date)}
                    </small>
                    <h3>{article.title}</h3>
                  </div>
                </header>
                <p>{article.body}</p>
              </div>
              <footer>
                <small>Universo da carreira</small>
                {onOpen && link && (
                  <button onClick={() => onOpen(link[0])}>
                    {link[1]} <ArrowRight size={15} />
                  </button>
                )}
              </footer>
            </>
          ) : (
            <div className="be-no-news">
              <Newspaper size={26} />
              {q ? (
                <button onClick={() => setQuery("")}>Limpar busca</button>
              ) : (
                <p>Os próximos acontecimentos aparecerão aqui.</p>
              )}
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
