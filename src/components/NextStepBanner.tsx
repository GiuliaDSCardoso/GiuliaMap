import { ArrowRight, Coffee, Sparkles, Undo2 } from 'lucide-react'

interface NextStepBannerProps {
  completedLabel: string
  nextModuleId?: string
  nextModuleTitle?: string
  onGoNext?: () => void
  onTakeBreak: () => void
  onUndo?: () => void
}

export function NextStepBanner({
  completedLabel,
  nextModuleId,
  nextModuleTitle,
  onGoNext,
  onTakeBreak,
  onUndo,
}: NextStepBannerProps) {
  return (
    <section
      role="status"
      aria-live="polite"
      className="rounded-2xl p-5 border-2 border-[var(--accent-sage)]/40 bg-[var(--accent-sage-soft)] flex flex-col gap-3.5"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] text-[var(--accent-sage)] flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
            Boa! Você concluiu {completedLabel}.
          </h3>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Quer seguir para a próxima missão ou fazer uma pausa curta de 5 minutos?
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
        {nextModuleId && onGoNext && (
          <button type="button" onClick={onGoNext} className="btn-primary text-sm">
            <span>
              Ir para próxima missão ({nextModuleId}
              {nextModuleTitle ? `: ${nextModuleTitle.slice(0, 24)}…` : ''})
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}

        <button type="button" onClick={onTakeBreak} className="btn-secondary text-sm">
          <Coffee className="w-4 h-4 text-[var(--accent-sage)] shrink-0" />
          <span>Fazer uma pausa (5 min)</span>
        </button>

        {onUndo && (
          <button type="button" onClick={onUndo} className="btn-ghost text-xs sm:ml-auto">
            <Undo2 className="w-3.5 h-3.5" />
            <span>Desfazer</span>
          </button>
        )}
      </div>
    </section>
  )
}
