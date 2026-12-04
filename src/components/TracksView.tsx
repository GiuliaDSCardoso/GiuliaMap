import { CheckCircle2, ChevronRight, Circle, Clock, Filter } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ALL_MODULES, JOBS, JOBS_BY_ID, TRACKS } from '../content/tracks'
import type { ProgressState, TrackId } from '../content/types'

interface TracksViewProps {
  progress: ProgressState
  onOpenModule: (moduleId: string) => void
  onToggleModuleComplete: (moduleId: string) => void
}

export function TracksView({
  progress,
  onOpenModule,
  onToggleModuleComplete,
}: TracksViewProps) {
  const [selectedTrack, setSelectedTrack] = useState<TrackId | 'ALL'>('ALL')
  const [selectedJob, setSelectedJob] = useState<number | 'ALL'>('ALL')

  const completedSet = useMemo(
    () => new Set(progress.completedModules),
    [progress.completedModules],
  )

  const overallDone = progress.completedModules.length
  const overallTotal = ALL_MODULES.length
  const overallPct = Math.round((overallDone / overallTotal) * 100)

  const filteredTracks = useMemo(() => {
    return TRACKS.filter((t) => selectedTrack === 'ALL' || t.id === selectedTrack)
      .map((t) => ({
        ...t,
        modules: t.modules.filter(
          (m) => selectedJob === 'ALL' || m.vagas.includes(selectedJob),
        ),
      }))
      .filter((t) => t.modules.length > 0)
  }, [selectedTrack, selectedJob])

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      {/* Overall progress summary */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Trilhas do Roadmap</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              8 trilhas consolidando todas as 10 vagas do PDF. Trilhas A e B estão 100% completas nesta Etapa 1.
            </p>
          </div>
          <div className="text-right">
            <span className="font-mono text-2xl font-bold text-[var(--accent-sage)]">
              {overallPct}%
            </span>
            <p className="text-xs font-mono text-[var(--text-secondary)]">
              {overallDone}/{overallTotal} módulos
            </p>
          </div>
        </div>

        <div
          className="w-full h-2.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden"
          role="progressbar"
          aria-valuenow={overallPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso geral no roadmap"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${overallPct}%`, backgroundColor: 'var(--accent-sage)' }}
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] shrink-0">
            <Filter className="w-3.5 h-3.5" />
            <span>Filtrar:</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedTrack('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] cursor-pointer border ${
                selectedTrack === 'ALL'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              Todas ({TRACKS.length})
            </button>
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTrack(t.id)}
                className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-medium min-h-[36px] cursor-pointer border ${
                  selectedTrack === t.id
                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
                title={t.titulo}
              >
                {t.id}
              </button>
            ))}
          </div>

          <label className="sm:ml-auto flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="sr-only">Filtrar por vaga do PDF</span>
            <select
              value={selectedJob}
              onChange={(e) =>
                setSelectedJob(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
              }
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs"
            >
              <option value="ALL">Todas as 10 vagas</option>
              {JOBS.map((j) => (
                <option key={j.id} value={j.id}>
                  Vaga {j.id} — {j.empresa}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Tracks list */}
      <div className="flex flex-col gap-6">
        {filteredTracks.map((track) => {
          const trackTotal = track.modules.length
          const trackDone = track.modules.filter((m) => completedSet.has(m.id)).length
          const trackPct = Math.round((trackDone / trackTotal) * 100)
          const isEtapa1Complete = track.modules.every((m) => m.statusConteudo === 'completo')

          return (
            <section key={track.id} className="card p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-[220px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-primary)]">
                      TRILHA {track.id}
                    </span>
                    {isEtapa1Complete ? (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]">
                        Completa
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                        Detalhamento completo na Etapa 2
                      </span>
                    )}
                    {track.opcional && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--accent-ochre-soft)] text-[var(--accent-ochre)]">
                        Opcional · por prioridade
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold mt-1.5">{track.titulo}</h2>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">{track.subtitulo}</p>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                    {trackDone}/{trackTotal} ({trackPct}%)
                  </span>
                  <div className="w-28 h-1.5 rounded-full bg-[var(--bg-subtle)] mt-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${trackPct}%`, backgroundColor: 'var(--accent-sage)' }}
                    />
                  </div>
                </div>
              </div>

              {/* Modules grid */}
              <div className="flex flex-col gap-2.5">
                {track.modules.map((mod) => {
                  const done = completedSet.has(mod.id)
                  const hasNote = Boolean(progress.learningNotes[mod.id]?.trim())

                  return (
                    <div
                      key={mod.id}
                      className={`rounded-xl border p-3.5 sm:p-4 flex items-start gap-3 transition-colors ${
                        done
                          ? 'bg-[var(--accent-sage-soft)]/50 border-[var(--accent-sage)]/30'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleModuleComplete(mod.id)}
                        className="mt-0.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
                        aria-label={
                          done
                            ? `Desmarcar módulo ${mod.id} como concluído`
                            : `Marcar módulo ${mod.id} como concluído`
                        }
                        aria-pressed={done}
                      >
                        {done ? (
                          <CheckCircle2 className="w-5 h-5 text-[var(--accent-sage)]" />
                        ) : (
                          <Circle className="w-5 h-5 text-[var(--text-muted)]" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenModule(mod.id)}
                        className="flex-1 text-left cursor-pointer group min-w-0"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[var(--accent-primary)]">
                            {mod.id}
                          </span>
                          <span className="text-sm sm:text-base font-semibold text-[var(--text-primary)] group-hover:underline">
                            {mod.titulo}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                          {mod.porQueCurto}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                            <Clock className="w-3 h-3" /> {mod.duracaoDias}{' '}
                            {mod.duracaoDias === 1 ? 'dia' : 'dias'}
                          </span>
                          {mod.prerequisitos.length > 0 && (
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                              · Pré-req: {mod.prerequisitos.join(', ')}
                            </span>
                          )}
                          {hasNote && (
                            <span className="font-mono text-[11px] text-[var(--accent-slate)]">
                              · Com registro salvo
                            </span>
                          )}
                          <div className="flex flex-wrap gap-1 ml-auto">
                            {mod.vagas.map((vId) => (
                              <span
                                key={vId}
                                className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                                title={JOBS_BY_ID[vId]?.titulo}
                              >
                                V{vId}
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenModule(mod.id)}
                        className="mt-0.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
                        aria-label={`Abrir módulo ${mod.id}`}
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
