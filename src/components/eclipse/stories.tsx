import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, Play, Pause, RotateCcw } from "lucide-react";
import type { CareerV2 } from "@/lib/game/career";
import { careerClub } from "@/lib/game/seasons";
import { profession, roleOf, ROLE_LABEL } from "@/lib/game/professional-career";
import { welcomeProfile } from "@/lib/game/supporter-welcome";
import { CareerCinematic, SceneActor } from "@/components/game/career-cinematic";
import { Crest } from "@/components/game/onboarding";
import "./stories.css";

const chapters = [
  ["O primeiro dia", 5500],
  ["Boas-vindas", 4000],
  ["Encontro com a torcida", 11000],
  ["Sala de imprensa", 4500],
] as const;

export function Arrival({
  career,
  onPress,
  onSkip,
}: {
  career: CareerV2;
  onPress: () => void;
  onSkip: () => void;
}) {
  const [step, setStep] = useState(0),
    [paused, setPaused] = useState(false);
  const [remaining, setRemaining] = useState<number>(chapters[0][1]);
  const [take, setTake] = useState(0);
  const [start, setStart] = useState(() => performance.now());
  const club = careerClub(career, career.clubId);
  const job = roleOf(career),
    welcome = welcomeProfile(club, career.clubLife);
  const [title, length] = chapters[step]!;
  function jump(to: number) {
    if (to >= chapters.length) {
      onPress();
      return;
    }
    setStep(to);
    setRemaining(chapters[to]![1]);
    setPaused(false);
    setStart(performance.now());
    setTake((v) => v + 1);
  }
  function toggle() {
    if (!paused) setRemaining(Math.max(0, remaining - (performance.now() - start)));
    else setStart(performance.now());
    setPaused(!paused);
  }
  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(
      () => jump(step + 1),
      Math.max(0, remaining - (performance.now() - start)),
    );
    return () => window.clearTimeout(id);
  }, [paused, remaining, start, step, take]);
  return (
    <div
      className="cc-moment-overlay be-movie"
      role="dialog"
      aria-modal="true"
      aria-label="Chegada ao clube"
      data-paused={paused}
    >
      <section className="be-arrival">
        <header>
          <Crest club={club} size={27} />
          <b>{club.name}</b>
          <span className="be-actor-name">
            {ROLE_LABEL[job]} · {career.manager}
          </span>
          <button onClick={toggle} aria-label={paused ? "Retomar cena" : "Pausar cena"}>
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button onClick={() => jump(0)} aria-label="Reiniciar cena">
            <RotateCcw size={16} />
          </button>
        </header>
        <div className="be-frame">
          <CareerCinematic key={take} career={career} scene="arrival" stage={step} />
        </div>
        <article className="be-scroll" key={step} aria-live="polite">
          <h3>{title}</h3>
          {step === 2 ? (
            <>
              <p>
                <b>{welcome.name}</b>{" "}
                {job === "both"
                  ? "Esperamos trabalho, diálogo e respeito à história do clube."
                  : job === "president"
                    ? "Queremos transparência nas decisões do clube."
                    : "Estamos com o time. Queremos entrega em campo."}
              </p>
              <p>
                <b>{career.manager}</b>{" "}
                {job === "president"
                  ? "Vamos ouvir o torcedor e cuidar do futuro do clube."
                  : "Vamos trabalhar juntos e honrar esta camisa."}
              </p>
            </>
          ) : (
            <p>
              {
                [
                  welcome.level === "strong"
                    ? "A festa da torcida começa na entrada do CT."
                    : "A comissão aguarda sua chegada no CT.",
                  "A diretoria recebe o novo integrante do clube.",
                  "",
                  "Os jornalistas aguardam a primeira entrevista.",
                ][step]
              }
            </p>
          )}
        </article>
        <footer>
          <nav aria-label="Capítulos da chegada">
            {chapters.map(([name], i) => (
              <button
                key={name}
                aria-label={name}
                aria-pressed={step === i}
                onClick={() => jump(i)}
              >
                <i>{i + 1}</i>
                {step === i && <span key={take} style={{ animationDuration: length + "ms" }} />}
              </button>
            ))}
          </nav>
          <button onClick={onSkip}>PULAR CENA</button>
          <button onClick={onPress}>IR PARA COLETIVA</button>
        </footer>
      </section>
    </div>
  );
}

export function Departure({
  career,
  clubId,
  reason,
  onDone,
}: {
  career: CareerV2;
  clubId: string;
  reason: string;
  onDone: () => void;
}) {
  const club = careerClub(career, clubId);
  const profile = career.managerProfile;
  return (
    <div
      className="cc-moment-overlay be-movie"
      role="dialog"
      aria-modal="true"
      aria-label="Despedida do clube"
    >
      <section className="be-exit">
        <header>
          <Crest club={club} size={28} />
          <b>{club.name}</b>
          <span className="be-actor-name">{career.manager}</span>
        </header>
        <svg
          viewBox="0 0 920 305"
          role="img"
          aria-label="Saída do treinador do centro de treinamento"
        >
          <rect width="920" height="305" fill="#112742" />
          <rect y="214" width="920" height="91" fill="#314761" />
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i} transform={"translate(" + (i * 138 + 10) + ",0)"}>
              <rect
                y="36"
                width="116"
                height="172"
                rx="4"
                fill="#07192b"
                stroke="#415e77"
                strokeWidth="3"
              />
              <rect x="15" y="54" width="86" height="8" fill="#86d2fa" />
              <path d="M15 70h86M15 77h86" stroke="#476883" strokeWidth="4" />
            </g>
          ))}
          <rect x="682" y="16" width="190" height="200" fill="#aedcff" />
          <path d="M680 215L470 305H917L874 215" fill="#badffa60" />
          <text x="24" y="23" fontSize="16" fontWeight="700" fill="white">
            {club.name}
          </text>
          <SceneActor
            x={152}
            y={255}
            scale={1.46}
            kind="staff"
            profile={{ skin: 1, hairColor: 4, hair: 1, outfit: 2 }}
            greet
          />
          <g className="be-last-walk">
            <SceneActor
              x={260}
              y={252}
              scale={1.47}
              walk
              faceRight
              {...(profile ? { profile } : {})}
            />
          </g>
          <rect x="87" y="275" width="190" height="10" fill="#97b1c7" />
          <path d="M105 285v20m155-20v20" stroke="#192332" strokeWidth="7" />
        </svg>
        <footer>
          <div>
            <small>Fim da passagem</small>
            <b>{reason}</b>
          </div>
          <button onClick={onDone}>Continuar</button>
        </footer>
      </section>
    </div>
  );
}

export function CareerTheatre({ career, onBack }: { career: CareerV2; onBack: () => void }) {
  const job = profession(career);
  const [view, setView] = useState<"arrival" | "press" | number | null>(null);
  const club = careerClub(career, career.clubId);
  const entry = typeof view === "number" ? job.history[view] : undefined;
  const close = () => setView(null);
  useEffect(() => {
    if (view === null) return;
    function back(e: Event) {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }
    window.addEventListener("ccw-android-back", back, true);
    return () => window.removeEventListener("ccw-android-back", back, true);
  }, [view]);
  if (view === "arrival")
    return createPortal(
      <Arrival career={career} onPress={() => setView("press")} onSkip={close} />,
      document.body,
    );
  if (entry)
    return createPortal(
      <Departure
        career={career}
        clubId={entry.clubId}
        reason={entry.reason || "Fim de contrato"}
        onDone={close}
      />,
      document.body,
    );
  return (
    <section className="be-theatre" data-function-screen="presentation">
      <header>
        <button onClick={onBack}>
          <ArrowLeft size={16} />
          Funções
        </button>
        <h2>Apresentação da carreira</h2>
      </header>
      <div className="be-preview">
        <CareerCinematic
          career={career}
          scene={view === "press" ? "press" : "arrival"}
          speaking={view === "press"}
          stage={2}
        />
      </div>
      <aside className="be-scroll">
        <h2>{club.name}</h2>
        <small>
          {career.manager} · {ROLE_LABEL[job.role]}
        </small>
        <button onClick={() => setView("arrival")}>
          <Play size={15} />
          Rever chegada · 25 s
        </button>
        <button
          aria-pressed={view === "press"}
          onClick={() => setView(view === "press" ? null : "press")}
        >
          {view === "press" ? "Voltar à recepção" : "Sala de imprensa"}
        </button>
        {job.history.map(
          (past, i) =>
            past.reason !== "Renúncia parcial" && (
              <button key={i} onClick={() => setView(i)}>
                Despedida · {careerClub(career, past.clubId).name} ·{" "}
                {past.until.split("-").reverse().join("/")}
              </button>
            ),
        )}
        <small>Rever as cenas mantém o progresso da carreira.</small>
      </aside>
    </section>
  );
}
