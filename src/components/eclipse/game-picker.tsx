import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownWideNarrow,
  Check,
  Globe2,
  ListFilter,
  Search,
  Shield,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import {
  FORMATIONS,
  FORMATION_STYLE,
  formationSlots,
  type Formation,
} from "@/lib/game/player-positions";
import { CLUBS, type Club } from "@/lib/game/clubs";
import { dataPackClubDirectory } from "@/lib/game/datapack";
import { Crest } from "@/components/game/onboarding";
import "./game-picker.css";

const batch = 64;
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

function fieldName(field: HTMLSelectElement) {
  const label = field.labels?.[0];
  const text = Array.from(label?.childNodes ?? [])
    .filter((node) => !node.contains(field))
    .map((node) => node.textContent)
    .join(" ")
    .trim();
  return field.getAttribute("aria-label") || text || field.title || "Escolha uma opção";
}

function pickerIcon(title: string) {
  if (/ordenar|comparar/i.test(title)) return ArrowDownWideNarrow;
  if (/país|região/i.test(title)) return Globe2;
  if (/clube|divisão/i.test(title)) return Shield;
  if (/titular|atleta|capitão|cobrador|formação/i.test(title)) return Users;
  if (/filtrar|posição/i.test(title)) return ListFilter;
  return SlidersHorizontal;
}

// Use the same eleven coordinates that the tactics screen uses, including the keeper.
function MiniPitch({ formation }: { formation: Formation }) {
  return (
    <svg className="be-picker-pitch" viewBox="0 0 100 68" aria-hidden="true">
      <rect x="1" y="1" width="98" height="66" rx="5" fill="#061a30" stroke="currentColor" />
      <g fill="none" stroke="currentColor" opacity=".42">
        <path d="M50 1v66M1 18h15v32H1m98-32H84v32h15" />
        <circle cx="50" cy="34" r="9" />
      </g>
      {formationSlots(formation).map(({ point }, index) => (
        <circle
          key={index}
          cx={point.x}
          cy={point.y * 0.68}
          r="3.45"
          fill={index ? "currentColor" : "#ffd278"}
        />
      ))}
    </svg>
  );
}

// A career may include the same display name in different leagues or in both
// the local roster and the downloaded catalog. Always keep the original IDs.
function clubIndex() {
  const index = new Map<string, { club: Club; detail: string }>();
  for (const club of CLUBS) {
    index.set(club.id, { club, detail: [club.city, "Base local"].filter(Boolean).join(" · ") });
  }
  for (const { club, country, division } of dataPackClubDirectory()) {
    const detail = [country, division]
      .filter((value) => value && !value.startsWith("Outros ") && !/^\d+$/.test(value))
      .join(" · ");
    index.set(club.id, { club, detail });
  }
  return index;
}

/** Retain the game's controlled form fields and their change handlers. Suppress
 * the WebView's native picker before mouse-down, then open only on a completed
 * click. A swipe that starts over a field can still scroll the parent pane. */
export function GamePicker() {
  const [field, setField] = useState<HTMLSelectElement | null>(null);
  const close = useCallback(() => setField(null), []);
  useLayoutEffect(() => {
    if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return;
    function eligible(target: EventTarget | null): target is HTMLSelectElement {
      return (
        target instanceof HTMLSelectElement &&
        target.size <= 1 &&
        !target.matches(':disabled, [multiple], [aria-hidden="true"]') &&
        target.options.length > 0
      );
    }
    // Capacitor dispatches Back on window itself. Register before the screen
    // listeners: at the event target, capture alone does not ensure priority.
    const back = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (!document.querySelector("dialog.be-picker[open]")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    };
    function press(event: MouseEvent) {
      if (event.button === 0 && eligible(event.target)) event.preventDefault();
    }
    function activate(event: MouseEvent | KeyboardEvent) {
      if (!eligible(event.target) || event.defaultPrevented) return;
      if (
        event instanceof KeyboardEvent &&
        !["Enter", " ", "ArrowUp", "ArrowDown", "F4"].includes(event.key)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      event.target.focus({ preventScroll: true });
      setField(event.target);
    }
    window.addEventListener("ccw-android-back", back, true);
    window.addEventListener("keydown", back, true);
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("mousedown", press, true);
    document.addEventListener("click", activate, true);
    document.addEventListener("keydown", activate, true);
    return () => {
      window.removeEventListener("ccw-android-back", back, true);
      window.removeEventListener("keydown", back, true);
      document.removeEventListener("pointerdown", press, true);
      document.removeEventListener("mousedown", press, true);
      document.removeEventListener("click", activate, true);
      document.removeEventListener("keydown", activate, true);
    };
  }, [close]);
  return field ? <PickerDialog field={field} close={close} /> : null;
}

function PickerDialog({ field, close }: { field: HTMLSelectElement; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(batch);
  const title = fieldName(field);
  const Icon = pickerIcon(title);
  const clubs = useMemo(() => (field.dataset["picker"] === "club" ? clubIndex() : null), [field]);
  const choices = useMemo(() => {
    const items = Array.from(field.options, (option, index) => ({
      index,
      value: option.value,
      text: option.value === "all" && option.label === "Setor" ? "Todos os setores" : option.label,
      team: clubs?.get(option.value),
      disabled: option.matches(":disabled"),
      hidden: option.hidden,
      selected: option.selected,
      key: normalize(option.label),
    })).filter((item) => !item.hidden);
    // Keep the current club reachable without mounting thousands of rows on open.
    const active = items.findIndex((item) => item.selected);
    if (active >= batch) items.unshift(...items.splice(active, 1));
    return items;
  }, [field, clubs]);
  const formations =
    choices.length > 0 && choices.every((item) => FORMATIONS.includes(item.value as Formation));
  const searchable = !formations && choices.length >= 10;
  const filter = normalize(query);
  const matches = filter ? choices.filter((item) => item.key.includes(filter)) : choices;
  const cursor =
    matches.find((item) => item.selected && !item.disabled) ??
    matches.find((item) => !item.disabled);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    const viewport = window.visualViewport;
    const resize = () => {
      modal.style.height = (viewport?.height ?? window.innerHeight) + "px";
      modal.style.top = (viewport?.offsetTop ?? 0) + "px";
    };
    resize();
    modal.showModal();
    const current = list.current?.querySelector<HTMLButtonElement>('[tabindex="0"]');
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: "center" });
    const observer = new MutationObserver(() => {
      if (!field.isConnected || field.matches(":disabled")) close();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    observer.observe(field, { attributes: true, attributeFilter: ["disabled"] });
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      observer.disconnect();
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      modal.close();
    };
    // The dialog is mounted once per activation, independent of keystrokes.
  }, [field, close]);

  function choose(item: (typeof choices)[number]) {
    const option = field.options[item.index];
    close();
    if (
      !field.isConnected ||
      field.matches(":disabled") ||
      !option ||
      option.selected ||
      option.matches(":disabled") ||
      option.hidden ||
      option.value !== item.value
    )
      return;
    field.selectedIndex = item.index;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function find(value: string) {
    setQuery(value);
    setLimit(batch);
    if (list.current) list.current.scrollTop = 0;
  }

  return (
    <dialog
      className="be-picker"
      ref={dialog}
      aria-labelledby="be-picker-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target === search.current) {
          event.preventDefault();
          if (event.nativeEvent.isComposing) return;
          if (matches.length === 1 && !matches[0]?.disabled) choose(matches[0]!);
          else list.current?.querySelector<HTMLButtonElement>("button:enabled")?.focus();
          return;
        }
        if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
          return;
        if (event.target === search.current && !["ArrowDown", "ArrowUp"].includes(event.key))
          return;
        const rows = Array.from(
          list.current!.querySelectorAll<HTMLButtonElement>("button:enabled"),
        );
        if (!rows.length) return;
        event.preventDefault();
        const i = rows.indexOf(event.target as HTMLButtonElement);
        const columns = formations && rows[1]?.offsetTop === rows[0]?.offsetTop ? 2 : 1;
        const step =
          event.key === "ArrowDown"
            ? columns
            : event.key === "ArrowUp"
              ? -columns
              : event.key === "ArrowRight"
                ? 1
                : -1;
        const next =
          event.key === "Home" ? 0 : event.key === "End" ? rows.length - 1 : i < 0 ? 0 : i + step;
        rows[Math.max(0, Math.min(next, rows.length - 1))]?.focus();
      }}
    >
      <section
        className={formations ? "be-picker-card be-picker-formations" : "be-picker-card"}
        data-searchable={searchable}
      >
        <header>
          <Icon aria-hidden="true" size={21} />
          <h2 id="be-picker-title">{title}</h2>
          <button type="button" aria-label="Fechar opções" onClick={close}>
            <X size={20} />
          </button>
        </header>
        {searchable && (
          <div className="be-picker-search">
            <Search size={17} aria-hidden="true" />
            <input
              ref={search}
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              aria-label="Buscar nas opções"
              placeholder={clubs ? "Buscar clube" : "Buscar nas opções"}
              value={query}
              onChange={(event) => find(event.target.value)}
            />
            <span aria-live="polite">{matches.length.toLocaleString("pt-BR")}</span>
            {query && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => {
                  find("");
                  search.current?.focus();
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}
        <div
          className="be-picker-list"
          ref={list}
          role="listbox"
          aria-labelledby="be-picker-title"
          onScroll={(event) => {
            const node = event.currentTarget;
            if (
              limit < matches.length &&
              node.scrollTop + node.clientHeight > node.scrollHeight - 320
            )
              setLimit((n) => n + batch);
          }}
        >
          {matches.slice(0, limit).map((item, position) => (
            <button
              key={item.index}
              type="button"
              disabled={item.disabled}
              role="option"
              aria-selected={item.selected}
              aria-posinset={position + 1}
              aria-setsize={matches.length}
              tabIndex={item === cursor ? 0 : -1}
              onClick={() => choose(item)}
            >
              {formations ? (
                <>
                  <MiniPitch formation={item.value as Formation} />
                  <span>
                    <strong>{item.value}</strong>
                    <small>{FORMATION_STYLE[item.value as Formation]}</small>
                  </span>
                </>
              ) : item.team ? (
                <>
                  <span className="be-picker-emblem" aria-hidden="true">
                    <Crest club={item.team.club} size={28} />
                  </span>
                  <span className="be-picker-club">
                    {item.text}
                    {item.team.detail && <small>{item.team.detail}</small>}
                  </span>
                </>
              ) : (
                <span>{item.text}</span>
              )}
              {item.selected && (
                <Check className="be-picker-check" size={19} strokeWidth={3} aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
        {!matches.length && (
          <p role="status">
            {query ? "Nenhum resultado. Tente outro nome." : "Nenhuma opção disponível"}
          </p>
        )}
      </section>
    </dialog>
  );
}
