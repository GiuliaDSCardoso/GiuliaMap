import {
  ArrowRight,
  CalendarSync,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { ALL_MODULES, JOBS_BY_ID, MODULES_BY_ID } from '../content/tracks'
import type { ProgressState } from '../content/types'
import { formatDateBR, type ScheduledDay } from '../lib/scheduler'
import { getGentleActivityStats } from '../lib/storage'
import { PomodoroTimer } from './PomodoroTimer'

interface TodayViewProps {
  todayEntry: ScheduledDay
  progress: ProgressState
  onOpenModule: (moduleId: string) => void
  onReorganizeFromToday: () => void
  onRecordFocusStep: () => void
}

export function TodayView({
  todayEntry,
  progress,
  onOpenModule,
  onReorganizeFromToday,
  onRecordFocusStep,
}: TodayViewProps) {
  const [stuckOpen, setStuckOpen] = useState(false)
  const [replanFeedback, setReplanFeedback] = useState(false)

  const mainModule = todayEntry.mainTask.moduleId
    ? MODULES_BY_ID[todayEntry.mainTask.moduleId]
    : undefined

  const isMainDone = mainModule ? progress.completedModules.includes(mainModule.id) : false
  const stats = getGentleActivityStats(progress.activeDates)
  const overallPct = Math.round((progress.completedModules.length / ALL_MODULES.length) * 100)

  const handleReorganize = () => {
    onReorganizeFromToday()
    setReplanFeedback(true)
    window.setTimeout(() => setReplanFeedback(false), 4000)
  }

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-5">
      {/* Header calm greeting & gentle streak */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
            Hoje · {formatDateBR(todayEntry.date)} · Semana {todayEntry.weekNumber}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">
            {todayEntry.isRecoveryWeek ? 'Semana de respiro' : 'Um foco só para hoje'}
          </h1>
        </div>

        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]"
          title="Sem punição se você pular dias — cada passo conta"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {stats.daysLast7} {stats.daysLast7 === 1 ? 'dia ativo' : 'dias ativos'} nesta semana ·{' '}
            {overallPct}% geral
          </span>
        </div>
      </div>

      {/* Main focus card */}
      <article className="card p-5 sm:p-6 flex flex-col gap-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md"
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
                ? `FOCO PRINCIPAL${todayEntry.mainTask.dayPart ? ` · DIA ${todayEntry.mainTask.dayPart.current}/${todayEntry.mainTask.dayPart.total}` : ''}`
                : todayEntry.mainTask.kind === 'review'
                  ? 'REVISÃO ESPAÇADA'
                  : 'CONSOLIDAÇÃO'}
            </span>
            {isMainDone && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-sage)]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Concluído
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)]">
            <Clock className="w-3.5 h-3.5" />~{todayEntry.mainTask.tempoMin} min
          </span>
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            {todayEntry.mainTask.titulo}
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2">
            <strong className="text-[var(--text-primary)] font-semibold">Por quê:</strong>{' '}
            {todayEntry.mainTask.porQueLinha}
          </p>
        </div>

        <div className="card-subtle p-3.5 text-sm text-[var(--text-primary)]">
          <p>{todayEntry.mainTask.detalhe}</p>
          <p className="text-xs font-mono text-[var(--text-secondary)] mt-1.5">
            Ritmo sugerido: {todayEntry.mainTask.blocosSugeridos}
          </p>
        </div>

        {/* Job tags if linked to a module */}
        {mainModule && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[var(--text-muted)] mr-1">Destrava:</span>
            {mainModule.vagas.map((jobId) => (
              <span
                key={jobId}
                className="font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                title={JOBS_BY_ID[jobId]?.titulo}
              >
                V{jobId} · {JOBS_BY_ID[jobId]?.empresa.split(' ')[0]}
              </span>
            ))}
          </div>
        )}

        {/* Primary actions */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
          {mainModule && (
            <button
              type="button"
              onClick={() => onOpenModule(mainModule.id)}
              className="btn-primary w-full sm:w-auto"
            >
              <span>Começar missão prática ({mainModule.missaoPratica.tempoMin} min)</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setStuckOpen((v) => !v)}
            className="btn-secondary w-full sm:w-auto"
            aria-expanded={stuckOpen}
          >
            <HeartHandshake className="w-4 h-4 text-[var(--accent-ochre)] shrink-0" />
            <span>Estou travada(o)</span>
          </button>
        </div>

        {/* 5-minute unstuck rescue box */}
        {stuckOpen && (
          <div
            role="region"
            aria-label="Versão reduzida de 5 minutos"
            className="rounded-xl p-4 border border-[var(--accent-ochre)]/40 bg-[var(--accent-ochre-soft)] flex flex-col gap-2"
          >
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--accent-ochre)]">
              Modo 5 minutos — zero pressão
            </p>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed">
              {mainModule
                ? mainModule.missaoPratica.microPasso5Min
                : 'Abra o módulo atual, leia apenas o bloco "Por quê?" e anote 1 frase no registro. Depois pode parar se quiser — o mais difícil é só abrir a porta.'}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Combine consigo mesma: só 5 minutos. Se quiser parar depois, missão cumprida.
            </p>
          </div>
        )}
      </article>

      {/* Optional single secondary task */}
      {todayEntry.optionalTask && (
        <aside className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                Opcional · {todayEntry.optionalTask.tempoMin} min
              </span>
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mt-1">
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
              className="btn-ghost text-sm shrink-0 self-start sm:self-center"
            >
              Abrir <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </aside>
      )}

      {/* Adjustable Pomodoro Timer */}
      <PomodoroTimer onSessionComplete={onRecordFocusStep} />

      {/* Zero-guilt reschedule bar */}
      <div className="card-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Pulou alguns dias ou mudou a rotina?
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Nada de tarefas acumuladas em vermelho. Reajuste tudo a partir de hoje em 1 clique.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReorganize}
          className="btn-secondary text-sm shrink-0"
        >
          <CalendarSync className="w-4 h-4" />
          <span>Reorganizar a partir de hoje</span>
        </button>
      </div>

      {replanFeedback && (
        <p
          role="status"
          aria-live="polite"
          className="text-sm px-4 py-2.5 rounded-xl bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] font-medium text-center"
        >
          Plano reorganizado a partir de hoje — seus módulos concluídos foram mantidos intactos.
        </p>
      )}
    </div>
  )
}
