import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Filter,
  RotateCcw,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  ALL_MODULES,
  JOBS,
  JOBS_BY_ID,
  MODULES_BY_ID,
  RECOMMENDED_CORE_ORDER,
  TRACKS,
} from '../content/tracks'
import type { ProgressState, TrackId } from '../content/types'
import { GlossaryText } from './GlossaryContext'

interface TracksViewProps {
  progress: ProgressState
  onOpenModule: (moduleId: string) => void
  onToggleModuleComplete: (moduleId: string) => void
  onOpenGlossary: () => void
}

export function TracksView({
  progress,
  onOpenModule,
  onToggleModuleComplete,
  onOpenGlossary,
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

  const nextUnfinishedId =
    RECOMMENDED_CORE_ORDER.find((id) => !completedSet.has(id)) ?? RECOMMENDED_CORE_ORDER[0]
  const nextModule = MODULES_BY_ID[nextUnfinishedId]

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

  const resetFilters = () => {
    setSelectedTrack('ALL')
    setSelectedJob('ALL')
  }

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
      {/* Header + ONE primary colorful button + quick progress summary */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              Trilhas · {overallDone} de {overallTotal} módulos feitos ({overallPct}%)
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">Seu caminho completo</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenGlossary}
              className="btn-secondary text-sm"
            >
              <BookOpen className="w-4 h-4 text-[var(--accent-slate)]" />
              <span>{progress.language === 'pt' ? 'Meu glossário' : 'My glossary'}</span>
            </button>

            {nextModule && (
              <button
                type="button"
                onClick={() => onOpenModule(nextModule.id)}
                className="btn-primary text-sm"
              >
                <span>
                  {progress.language === 'pt' ? 'Continuar' : 'Continue'}: {nextModule.id}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div
          className="w-full h-2.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden"
          role="progressbar"
          aria-valuenow={overallPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso geral nas trilhas"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${overallPct}%`, backgroundColor: 'var(--accent-sage)' }}
          />
        </div>

        {/* Quick visual progress pills for every track (1 tap from anywhere to inspect track progress!) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {TRACKS.map((t) => {
            const done = t.modules.filter((m) => completedSet.has(m.id)).length
            const pct = Math.round((done / t.modules.length) * 100)
            const active = selectedTrack === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTrack(active ? 'ALL' : t.id)}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    Trilha {t.id}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[var(--accent-sage)]">
                    {pct}%
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                  {t.titulo}
                </p>
                <div className="w-full h-1.5 rounded-full bg-[var(--bg-subtle)] mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: 'var(--accent-sage)' }}
                  />
                </div>
              </button>
            )
          })}
        </div>

        {/* Job filter bar */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <Filter className="w-3.5 h-3.5" />
            <span>Filtrar por vaga:</span>
          </span>

          <select
            aria-label="Filtrar por vaga do PDF"
            value={selectedJob}
            onChange={(e) =>
              setSelectedJob(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
            }
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs sm:text-sm"
          >
            <option value="ALL">Todas as 10 vagas</option>
            {JOBS.map((j) => (
              <option key={j.id} value={j.id}>
                Vaga {j.id} — {j.empresa}
              </option>
            ))}
          </select>

          {(selectedTrack !== 'ALL' || selectedJob !== 'ALL') && (
            <button type="button" onClick={resetFilters} className="btn-ghost text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpar filtros</span>
            </button>
          )}
        </div>
      </section>

      {/* Friendly empty state if no modules match */}
      {filteredTracks.length === 0 && (
        <section className="card p-8 text-center flex flex-col items-center gap-3">
          <h2 className="text-lg font-bold">Nenhum módulo encontrado com esse filtro</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md">
            Essa combinação de trilha e vaga não tem módulos. Toque abaixo para mostrar todo o seu
            roadmap novamente.
          </p>
          <button type="button" onClick={resetFilters} className="btn-secondary text-sm">
            <RotateCcw className="w-4 h-4" />
            <span>Mostrar todas as trilhas</span>
          </button>
        </section>
      )}

      {/* Tracks list */}
      <div className="flex flex-col gap-6">
        {filteredTracks.map((track) => {
          const trackTotal = track.modules.length
          const trackDone = track.modules.filter((m) => completedSet.has(m.id)).length
          const trackPct = Math.round((trackDone / trackTotal) * 100)
          const isCompleteContent = track.modules.every((m) => m.statusConteudo === 'completo')

          return (
            <section key={track.id} className="card p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-[220px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-primary)]">
                      TRILHA {track.id}
                    </span>
                    {isCompleteContent ? (
                      <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]">
                        Completa
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                        Detalhamento na Etapa 2
                      </span>
                    )}
                    {track.opcional && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[var(--accent-ochre-soft)] text-[var(--accent-ochre)]">
                        Opcional
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold mt-1.5">{track.titulo}</h2>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">{track.subtitulo}</p>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-mono text-sm font-bold text-[var(--accent-sage)]">
                    {trackDone}/{trackTotal} ({trackPct}%)
                  </span>
                  <div className="w-28 h-2 rounded-full bg-[var(--bg-subtle)] mt-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${trackPct}%`, backgroundColor: 'var(--accent-sage)' }}
                    />
                  </div>
                </div>
              </div>

              {/* Modules */}
              <div className="flex flex-col gap-3">
                {track.modules.map((mod, idx) => {
                  const done = completedSet.has(mod.id)
                  const nextInTrack = track.modules[idx + 1]

                  return (
                    <div
                      key={mod.id}
                      className={`rounded-2xl border p-4 flex flex-col gap-3 transition-colors ${
                        done
                          ? 'bg-[var(--accent-sage-soft)]/50 border-[var(--accent-sage)]/35'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          Módulo {mod.ordemNaTrilha} de {trackTotal}
                          {nextInTrack ? ` · próximo: ${nextInTrack.id}` : ' · último da trilha'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-muted)]">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {mod.duracaoDias} {mod.duracaoDias === 1 ? 'dia' : 'dias'}
                          </span>
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-[var(--text-primary)]">
                          <span className="font-mono text-[var(--accent-primary)] mr-1.5">
                            {mod.id}
                          </span>
                          {mod.titulo}
                        </h3>
                        <p className="text-sm text-[var(--text-secondary)] mt-1">
                          <GlossaryText text={mod.porQueCurto} />
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {mod.vagas.map((vId) => (
                          <span
                            key={vId}
                            className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                            title={JOBS_BY_ID[vId]?.titulo}
                          >
                            V{vId}
                          </span>
                        ))}
                      </div>

                      {/* Explicit labeled actions (no mystery icons!) */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onOpenModule(mod.id)}
                          className="btn-secondary text-xs sm:text-sm"
                        >
                          <span>Ver mais</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleModuleComplete(mod.id)}
                          className={done ? 'btn-sage text-xs sm:text-sm' : 'btn-ghost text-xs sm:text-sm'}
                          aria-pressed={done}
                        >
                          {done ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                          <span>{done ? 'Concluído' : 'Marcar como feita'}</span>
                        </button>
                      </div>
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
