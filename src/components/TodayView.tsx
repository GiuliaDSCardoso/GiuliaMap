import {
  ArrowRight,
  CalendarSync,
  CheckCircle2,
  Circle,
  Clock,
  HeartHandshake,
  Sparkles,
  Timer,
  X,
} from 'lucide-react'
import { useState } from 'react'
import {
  ALL_MODULES,
  JOBS_BY_ID,
  MODULES_BY_ID,
  OPTIONAL_ORDER,
  RECOMMENDED_CORE_ORDER,
} from '../content/tracks'
import type { ProgressState } from '../content/types'
import { formatDateBR, type ScheduledDay } from '../lib/scheduler'
import { getGentleActivityStats } from '../lib/storage'
import { t } from '../lib/i18n'
import { GlossaryText } from './GlossaryContext'
import { NextStepBanner } from './NextStepBanner'

interface TodayViewProps {
  todayEntry: ScheduledDay
  progress: ProgressState
  onOpenModule: (moduleId: string) => void
  onToggleModuleComplete: (moduleId: string) => void
  onToggleMissionDone: (moduleId: string) => void
  onGoFocus: (startBreak?: boolean) => void
  onReorganizeFromToday: () => void
  onDismissTip: (tipId: string) => void
}

export function TodayView({
  todayEntry,
  progress,
  onOpenModule,
  onToggleModuleComplete,
  onToggleMissionDone,
  onGoFocus,
  onReorganizeFromToday,
  onDismissTip,
}: TodayViewProps) {
  const [stuckOpen, setStuckOpen] = useState(false)
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null)

  const mainModule = todayEntry.mainTask.moduleId
    ? MODULES_BY_ID[todayEntry.mainTask.moduleId]
    : undefined

  const fullOrder = [...RECOMMENDED_CORE_ORDER, ...OPTIONAL_ORDER]
  const currentPos = mainModule ? fullOrder.indexOf(mainModule.id) : -1
  const nextModuleId =
    currentPos >= 0 && currentPos < fullOrder.length - 1 ? fullOrder[currentPos + 1] : undefined
  const nextModule = nextModuleId ? MODULES_BY_ID[nextModuleId] : undefined

  const isMainModuleDone = mainModule ? progress.completedModules.includes(mainModule.id) : false
  const isMissionChecked = mainModule
    ? (progress.completedSubtasks[mainModule.id] ?? []).includes('missao') || isMainModuleDone
    : false

  const stats = getGentleActivityStats(progress.activeDates)
  const overallPct = Math.round((progress.completedModules.length / ALL_MODULES.length) * 100)
  const showQuickTip = !progress.dismissedTips.includes('hoje-tip-1')

  const handleMarkTodayDone = () => {
    if (!mainModule) return
    const wasDone = isMissionChecked
    onToggleMissionDone(mainModule.id)
    if (!wasDone) {
      setJustCompletedId(mainModule.id)
    } else {
      setJustCompletedId(null)
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-5">
      {/* Cozy Sanctuary Banner Header with Position & Next */}
      <section className="card overflow-hidden">
        <div className="relative h-32 sm:h-44 bg-[var(--accent-sage-soft)]">
          <img
            src={`${import.meta.env.BASE_URL}art/sanctuary-banner.jpg`}
            alt=""
            className="w-full h-full object-cover object-bottom"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-[var(--bg-surface)]/30 to-transparent" />
          <div className="absolute top-3 left-4 right-4 flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--bg-surface)]/95 text-[var(--text-primary)]">
              Hoje · {formatDateBR(todayEntry.date)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--bg-surface)]/95 text-[var(--accent-sage)]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {stats.daysLast7}d ativos · {overallPct}%
              </span>
            </span>
          </div>
        </div>

        <div className="px-5 pb-5 pt-1 flex flex-col gap-1">
          <h1 className="text-2xl sm:text-3xl">
            {todayEntry.isRecoveryWeek
              ? t(progress.language, 'recoveryWeek')
              : t(progress.language, 'hiToday')}
          </h1>
          <p className="meta-light text-xs text-[var(--text-secondary)]">
            {mainModule
              ? `${progress.language === 'pt' ? 'Passo' : 'Step'} ${currentPos + 1}/${fullOrder.length}${nextModule ? ` · ${progress.language === 'pt' ? 'próximo' : 'next'}: ${nextModule.id} — ${nextModule.titulo.split('(')[0].trim()}` : ''}`
              : `Semana ${todayEntry.weekNumber} · Consolidação sem pressa`}
          </p>
        </div>
      </section>

      {/* Instant celebration & next-step prompt after marking done */}
      {justCompletedId && mainModule && isMissionChecked && (
        <NextStepBanner
          completedLabel={`a missão prática de ${mainModule.id}`}
          nextModuleId={nextModule?.id}
          nextModuleTitle={nextModule?.titulo}
          onGoNext={nextModule ? () => onOpenModule(nextModule.id) : undefined}
          onTakeBreak={() => onGoFocus(true)}
          onUndo={() => {
            onToggleMissionDone(mainModule.id)
            setJustCompletedId(null)
          }}
        />
      )}

      {/* Main focus card — ONE big colorful primary button */}
      <article className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg"
              style={{
                backgroundColor:
                  todayEntry.mainTask.kind === 'study'
                    ? 'var(--accent-primary-soft)'
                    : todayEntry.mainTask.kind === 'review'
                      ? 'var(--accent-slate-soft)'
                      : 'var(--accent-ochre-soft)',
                color:
                  todayEntry.mainTask.kind === 'study'
                    ? 'var(--accent-primary)'
                    : todayEntry.mainTask.kind === 'review'
                      ? 'var(--accent-slate)'
                      : 'var(--accent-ochre)',
              }}
            >
              {todayEntry.mainTask.kind === 'study'
                ? `MISSÃO DE HOJE${todayEntry.mainTask.dayPart ? ` · DIA ${todayEntry.mainTask.dayPart.current}/${todayEntry.mainTask.dayPart.total}` : ''}`
                : todayEntry.mainTask.kind === 'review'
                  ? 'REVISÃO ESPAÇADA'
                  : 'DESCANSO E REVISÃO'}
            </span>

            {isMissionChecked && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Feita hoje</span>
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)]">
            <Clock className="w-3.5 h-3.5" />
            <span>~{todayEntry.mainTask.tempoMin} min</span>
          </span>
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            <GlossaryText text={todayEntry.mainTask.titulo} />
          </h2>
          <p className="text-base text-[var(--text-secondary)] mt-2">
            <strong className="text-[var(--text-primary)] font-semibold">
              {progress.language === 'pt' ? 'Por quê:' : 'Why:'}
            </strong>{' '}
            <GlossaryText text={todayEntry.mainTask.porQueLinha} />
          </p>
        </div>

        <div className="card-subtle p-3.5 text-sm text-[var(--text-primary)]">
          <p>{todayEntry.mainTask.detalhe}</p>
          <p className="text-xs font-mono text-[var(--text-secondary)] mt-1.5">
            Blocos sugeridos: {todayEntry.mainTask.blocosSugeridos}
          </p>
        </div>

        {mainModule && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[var(--text-muted)] mr-1">Destrava:</span>
            {mainModule.vagas.map((jobId) => (
              <span
                key={jobId}
                className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                title={JOBS_BY_ID[jobId]?.titulo}
              >
                V{jobId} · {JOBS_BY_ID[jobId]?.empresa.split(' ')[0]}
              </span>
            ))}
          </div>
        )}

        {/* ONE primary big coral button */}
        {mainModule && (
          <button
            type="button"
            onClick={() => onOpenModule(mainModule.id)}
            className="btn-primary w-full text-base"
          >
            <span>Começar missão ({mainModule.missaoPratica.tempoMin} min)</span>
            <ArrowRight className="w-5 h-5 shrink-0" />
          </button>
        )}

        {/* Clear visible secondary actions — ALL with icon + explicit text */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {mainModule && (
            <button
              type="button"
              onClick={handleMarkTodayDone}
              className={isMissionChecked ? 'btn-sage text-xs sm:text-sm' : 'btn-secondary text-xs sm:text-sm'}
              aria-pressed={isMissionChecked}
            >
              {isMissionChecked ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 shrink-0 text-[var(--text-muted)]" />
              )}
              <span>{isMissionChecked ? 'Missão feita' : 'Marcar como feita'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setStuckOpen((v) => !v)}
            className="btn-secondary text-xs sm:text-sm"
            aria-expanded={stuckOpen}
          >
            <HeartHandshake className="w-4 h-4 text-[var(--accent-ochre)] shrink-0" />
            <span>Estou travada(o)</span>
          </button>

          <button
            type="button"
            onClick={() => onGoFocus(false)}
            className="btn-secondary text-xs sm:text-sm"
          >
            <Timer className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <span>{t(progress.language, 'openFocus')}</span>
          </button>
        </div>

        {/* 5-minute gentle micro-step */}
        {stuckOpen && (
          <div
            role="region"
            aria-label="Versão menor de 5 minutos"
            className="rounded-xl p-4 border border-[var(--accent-ochre)]/40 bg-[var(--accent-ochre-soft)] flex flex-col gap-2"
          >
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent-ochre)]">
              Versão de 5 minutos — sem pressão
            </p>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed">
              {mainModule
                ? mainModule.missaoPratica.microPasso5Min
                : 'Leia apenas 1 parágrafo do módulo atual e anote 1 frase. Depois pode parar se quiser.'}
            </p>
            {mainModule && !isMainModuleDone && (
              <button
                type="button"
                onClick={() => onToggleModuleComplete(mainModule.id)}
                className="btn-ghost text-xs self-start -ml-2 mt-1"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Já domino este assunto — pular módulo</span>
              </button>
            )}
          </div>
        )}
      </article>

      {/* Single optional secondary task */}
      {todayEntry.optionalTask && (
        <aside className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              Opcional · {todayEntry.optionalTask.tempoMin} min
            </span>
            <h3 className="text-sm font-bold text-[var(--text-primary)] mt-1">
              {todayEntry.optionalTask.titulo}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {todayEntry.optionalTask.detalhe}
            </p>
          </div>
          {todayEntry.optionalTask.moduleId && (
            <button
              type="button"
              onClick={() => onOpenModule(todayEntry.optionalTask!.moduleId!)}
              className="btn-secondary text-xs shrink-0 self-start sm:self-center"
            >
              <span>Ver mais</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </aside>
      )}

      {/* One-time contextual tip (never repeats once closed) */}
      {showQuickTip && (
        <div className="card-subtle p-4 flex items-start justify-between gap-3">
          <div className="text-xs sm:text-sm text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">Dica rápida:</strong> tudo que você
            marcar ou escrever salva sozinho. Se clicar sem querer, aparece o botão{' '}
            <strong>Desfazer</strong> na hora.
          </div>
          <button
            type="button"
            onClick={() => onDismissTip('hoje-tip-1')}
            className="btn-ghost text-xs px-2.5 min-h-[36px] shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Entendi</span>
          </button>
        </div>
      )}

      {/* Zero-guilt reschedule bar */}
      <div className="card-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Pulou dias ou mudou a semana?
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Reajuste as datas a partir de hoje sem perder nada do que você já fez.
          </p>
        </div>
        <button
          type="button"
          onClick={onReorganizeFromToday}
          className="btn-secondary text-xs sm:text-sm shrink-0"
        >
          <CalendarSync className="w-4 h-4" />
          <span>Reorganizar a partir de hoje</span>
        </button>
      </div>
    </div>
  )
}
