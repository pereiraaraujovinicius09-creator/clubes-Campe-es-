type ProgressLoadingProps = {
  title?: string;
  description?: string;
};

export function ProgressLoading({
  title = "CARREGANDO SUA CARREIRA",
  description = "Preparando os dados do jogo. Isso pode levar alguns instantes.",
}: ProgressLoadingProps) {
  return (
    <div className="g-loading" role="status" aria-live="polite">
      <style>{`
        @property --ccw-loading-progress {
          syntax: "<integer>";
          initial-value: 6;
          inherits: false;
        }
        @keyframes ccw-loading-progress {
          from { --ccw-loading-progress: 6; }
          to { --ccw-loading-progress: 94; }
        }
        .ccw-loading-fill {
          --ccw-loading-progress: 6;
          animation: ccw-loading-progress 24s ease-out forwards;
          width: calc(var(--ccw-loading-progress) * 1%);
        }
        .ccw-loading-number {
          counter-reset: ccw-progress var(--ccw-loading-progress);
        }
        .ccw-loading-number::after {
          content: counter(ccw-progress) "%";
        }
        @media (prefers-reduced-motion: reduce) {
          .ccw-loading-fill { animation-duration: 8s; }
        }
      `}</style>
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
        >
          <div className="ccw-loading-fill h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-200" />
        </div>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="text-slate-500">Progresso estimado</span>
          <strong className="ccw-loading-number tabular-nums text-amber-200" aria-label="Progresso estimado" />
        </div>
      </div>
    </div>
  );
}
