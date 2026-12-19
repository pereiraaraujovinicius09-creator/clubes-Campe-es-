import { useEffect, useRef, useState } from "react";
import { CloudDownload, RefreshCw, X } from "lucide-react";
import {
  listRemoteCareers,
  restoreRemoteCareer,
  type RemoteCareer,
} from "@/lib/game/career-slot-storage";
import { listSlots } from "@/lib/game/career-slots";
import "./cloud-careers.css";

type Props = { user: string; close: () => void; onRestored: (id: string, copy: boolean) => void };

export function CloudCareers({ user, close, onRestored }: Props) {
  const [rows, setRows] = useState<RemoteCareer[] | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState("");
  const [attempt, setAttempt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);
  const local = new Set(listSlots(user).map((s) => s.id));
  useEffect(() => {
    const panel = dialog.current!;
    panel.showModal();
    const back = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!busy.current) panel.close();
    };
    window.addEventListener("ccw-android-back", back, true);
    return () => {
      window.removeEventListener("ccw-android-back", back, true);
      panel.close();
    };
  }, []);
  useEffect(() => {
    let active = true;
    setRows(null);
    setMessage("");
    listRemoteCareers(user)
      .then((entries) => {
        if (active) setRows(entries);
      })
      .catch(() => {
        if (active) {
          setRows([]);
          setMessage(
            "A nuvem não respondeu. Confira a conexão e tente novamente. As carreiras locais continuam disponíveis.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [user, attempt]);
  const restore = async (entry: RemoteCareer) => {
    if (busy.current) return;
    busy.current = true;
    setLoading(entry.id);
    setMessage("");
    try {
      const saved = await restoreRemoteCareer(user, entry);
      if (dialog.current?.open) onRestored(saved.id, saved.copy);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível restaurar. Confira o espaço disponível.",
      );
    } finally {
      busy.current = false;
      setLoading("");
    }
  };
  return (
    <dialog
      ref={dialog}
      className="be-cloud"
      aria-labelledby="be-cloud-name"
      onClose={(e) => {
        if (!e.currentTarget.open) close();
      }}
      onCancel={(e) => {
        if (busy.current) e.preventDefault();
      }}
    >
      <div className="be-cloud-layout">
        <header>
          <h2 id="be-cloud-name">Carreiras na nuvem</h2>
          <button
            aria-label="Atualizar lista"
            disabled={!!loading || rows === null}
            onClick={() => setAttempt((v) => v + 1)}
          >
            <RefreshCw size={17} />
          </button>
          <button aria-label="Voltar às carreiras locais" disabled={!!loading} onClick={close}>
            <X size={18} />
          </button>
        </header>
        <p role="status">
          {message ||
            (!rows
              ? "Buscando carreiras desta conta…"
              : !rows.length
                ? "Nenhuma carreira na nuvem para esta conta."
                : "Se a carreira já estiver neste aparelho, você poderá abrir uma cópia sem substituir a atual.")}
        </p>
        <div className="be-cloud-items">
          {rows?.map((row) => (
            <article key={row.id}>
              <div>
                <h3>{row.club}</h3>
                <small>
                  {row.manager} · {row.season}
                </small>
              </div>
              <div>
                <small>Data no jogo</small>
                <b>{row.date.split("-").reverse().join("/")}</b>
              </div>
              <button disabled={!!loading} onClick={() => void restore(row)}>
                <CloudDownload size={17} />
                {loading === row.id
                  ? "Abrindo…"
                  : local.has("slot-" + row.id)
                    ? "Abrir cópia"
                    : "Restaurar"}
              </button>
            </article>
          ))}
        </div>
      </div>
    </dialog>
  );
}
