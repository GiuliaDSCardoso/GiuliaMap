import {
  ArrowRight,
  Calendar,
  CalendarSync,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
} from 'lucide-react'
import { useState } from 'react'
import { ORDER_JUSTIFICATION } from '../content/tracks'
import type { ScheduleConfig } from '../content/types'
import {
  formatDateBR,
  getTodayISO,
  summarizeByMonth,
  type ScheduledDay,
} from '../lib/scheduler'

interface ScheduleViewProps {
  schedule: ScheduledDay[]
  config: ScheduleConfig
  completedModules: string[]
  onUpdateConfig: (next: Partial<ScheduleConfig>) => void
  onReorganizeFromToday: () => void
  onOpenModule: (moduleId: string) => void
}

export function ScheduleView({
  schedule,
  config,
  completedModules,
  onUpdateConfig,
  onReorganizeFromToday,
  onOpenModule,
}: ScheduleViewProps) {
  const [viewTab, setViewTab] = useState<'4weeks' | '12months'>('4weeks')
  const [configOpen, setConfigOpen] = useState(false)
  const todayIso = getTodayISO()
  const completedSet = new Set(completedModules)

  const firstFourWeeks = schedule.slice(0, 28)
  const weeksGrouped = [1, 2, 3, 4].map((w) => ({
    weekNumber: w,
    days: firstFourWeeks.filter((d) => d.weekNumber === w),
  }))

  const months = summarizeByMonth(schedule)

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
      {/* Header & justification */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Plano de 12 Meses</h1>
            <p className="text-xs font-mono text-[var(--text-secondary)] mt-1">
              {config.weekdayHours}h/dia útil · {config.weekendHours}h/fim de semana · Revisões D+1, 3, 7, 21 · Folga a cada 5 semanas
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setConfigOpen((v) => !v)}
              className="btn-secondary text-xs"
              aria-expanded={configOpen}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Configurar ritmo</span>
            </button>
            <button
              type="button"
              onClick={onReorganizeFromToday}
              className="btn-secondary text-xs"
            >
              <CalendarSync className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Reorganizar a partir de hoje</span>
            </button>
          </div>
        </div>

        {/* Order justification */}
        <div className="card-subtle p-4 text-sm text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)] block mb-1">
            Por que esta ordem inicial?
          </strong>
          {ORDER_JUSTIFICATION}
        </div>

        {/* Configurable settings */}
        {configOpen && (
          <div className="rounded-xl border border-[var(--border-strong)] p-4 bg-[var(--bg-elevated)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              Data de início
              <input
                type="date"
                value={config.startDate}
                onChange={(e) =>
                  onUpdateConfig({ startDate: e.target.value, replanAnchorDate: undefined })
                }
                className="min-h-[40px] px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-sm font-mono"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              Horas / dia útil ({config.weekdayHours}h)
              <input
                type="range"
                min={1}
                max={4}
                step={0.5}
                value={config.weekdayHours}
                onChange={(e) => onUpdateConfig({ weekdayHours: Number(e.target.value) })}
                className="accent-[var(--accent-primary)] mt-2"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              Horas / fim de semana ({config.weekendHours}h)
              <input
                type="range"
                min={1}
                max={6}
                step={0.5}
                value={config.weekendHours}
                onChange={(e) => onUpdateConfig({ weekendHours: Number(e.target.value) })}
                className="accent-[var(--accent-primary)] mt-2"
              />
            </label>

            <label className="flex items-center gap-2.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer self-end min-h-[40px]">
              <input
                type="checkbox"
                checked={config.includeOptionalTrackF}
                onChange={(e) => onUpdateConfig({ includeOptionalTrackF: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent-primary)]"
              />
              <span>Incluir Trilha F (Extras opcionais)</span>
            </label>
          </div>
        )}

        {/* View switcher */}
        <div className="flex items-center gap-2 pt-1" role="tablist" aria-label="Visão do cronograma">
          <button
            type="button"
            role="tab"
            aria-selected={viewTab === '4weeks'}
            onClick={() => setViewTab('4weeks')}
            className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer ${
              viewTab === '4weeks'
                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            4 primeiras semanas (detalhado)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewTab === '12months'}
            onClick={() => setViewTab('12months')}
            className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer ${
              viewTab === '12months'
                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            Visão dos 12 meses
          </button>
        </div>
      </section>

      {/* Detailed 4-week view */}
      {viewTab === '4weeks' ? (
        <div className="flex flex-col gap-6">
          {weeksGrouped.map((week) => (
            <section key={week.weekNumber} className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span>Semana {week.weekNumber}</span>
                </h2>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Máx. 1–2 módulos novos
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {week.days.map((day) => {
                  const isToday = day.date === todayIso
                  const modDone = day.mainTask.moduleId
                    ? completedSet.has(day.mainTask.moduleId)
                    : false

                  return (
                    <div
                      key={day.date}
                      className={`card p-4 flex flex-col gap-2 ${
                        isToday ? 'ring-2 ring-[var(--accent-primary)]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--text-secondary)]">
                          {formatDateBR(day.date)}
                          {isToday && (
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-[var(--accent-primary)] text-white dark:text-[#141311] text-[10px]">
                              HOJE
                            </span>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-muted)]">
                          <Clock className="w-3 h-3" /> {day.mainTask.tempoMin}m
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {day.mainTask.titulo}
                        </h3>
                        {modDone && (
                          <CheckCircle2
                            className="w-4 h-4 text-[var(--accent-sage)] shrink-0 mt-0.5"
                            aria-label="Módulo concluído"
                          />
                        )}
                      </div>

                      <p className="text-xs text-[var(--text-secondary)]">
                        {day.mainTask.porQueLinha}
                      </p>

                      {day.optionalTask && (
                        <p className="text-[11px] font-mono text-[var(--accent-slate)] bg-[var(--accent-slate-soft)] px-2.5 py-1 rounded-md">
                          + Opcional: {day.optionalTask.titulo} ({day.optionalTask.tempoMin}m)
                        </p>
                      )}

                      {day.mainTask.moduleId && (
                        <button
                          type="button"
                          onClick={() => onOpenModule(day.mainTask.moduleId!)}
                          className="text-xs font-medium text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 self-start mt-auto pt-1 cursor-pointer min-h-[32px]"
                        >
                          Abrir módulo <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        /* 12-Month Timeline */
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {months.map((m, idx) => (
            <div key={m.monthKey} className="card p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase text-[var(--accent-primary)] font-semibold">
                  Mês {idx + 1} · {m.label}
                </span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {m.studyDays}d foco · {m.recoveryDays}d respiro
                </span>
              </div>

              {m.moduleIds.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {m.moduleIds.map((id) => {
                    const done = completedSet.has(id)
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onOpenModule(id)}
                        className={`font-mono text-xs px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                          done
                            ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] border-[var(--accent-sage)]/40'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {done ? `✓ ${id}` : id}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">
                  Ciclo de portfólio, artigos, revisões espaçadas e extras da Trilha F sob demanda.
                </p>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
