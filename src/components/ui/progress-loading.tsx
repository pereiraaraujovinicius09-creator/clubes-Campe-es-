import { useEffect, useState } from "react";

type ProgressLoadingProps = {
  title?: string;
  description?: string;
};

export function ProgressLoading({
  title = "CARREGANDO SUA CARREIRA",
  description = "Preparando os dados do jogo. Isso pode levar alguns instantes.",
}: ProgressLoadingProps) {
  const [progress, setProgress] = useState(6);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 94) return 94;
        const step = Math.max(1, Math.ceil((94 - current) * 0.075));
        return Math.min(94, current + step);
      });
    }, 260);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="g-loading" role="status" aria-live="polite">
      <div className="w-[min(88vw,420px)] rounded-2xl border border-white/10 bg-[#101a2a] p-7 text-center shadow-2xl">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-amber-300/25 bg-amber-300/10 text-amber-200">
          <span className="text-2xl font-black">CC</span>
        </div>
        <p className="mb-2 text-xs font-extrabold tracking-[.2em] text-amber-200">{title}</p>
        <p className="mb-6 text-sm leading-relaxed text-slate-400">{description}</p>
        <div
          className="h-3 overflow-hidden rounded-full border border-white/10 bg-slate-800"
          role="progressbar"
          aria-label="Progresso estimado do carregamento"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-200 transition-[width] duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="text-slate-500">Progresso estimado</span>
          <strong className="tabular-nums text-amber-200">{progress}%</strong>
        </div>
      </div>
    </div>
  );
}
