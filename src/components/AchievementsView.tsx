import {
  ArrowRight,
  Award,
  BookMarked,
  CheckCircle2,
  Flame,
  PenLine,
  Sparkles,
  Timer,
} from 'lucide-react'
import { ALL_MODULES, TRACKS } from '../content/tracks'
import type { ProgressState } from '../content/types'
import { getGentleActivityStats } from '../lib/storage'

interface AchievementsViewProps {
  progress: ProgressState
  onGoToday: () => void
  onOpenTracks: () => void
}

interface BadgeDef {
  id: string
  titulo: string
  descricao: string
  unlocked: boolean
  icon: typeof Award
}

export function AchievementsView({
  progress,
  onGoToday,
  onOpenTracks,
}: AchievementsViewProps) {
  const completedCount = progress.completedModules.length
  const subtasksCount = Object.values(progress.completedSubtasks).reduce(
    (sum, list) => sum + list.length,
    0,
  )
  const notesCount = Object.values(progress.learningNotes).filter((t) => t.trim().length > 0).length
  const learnedGlossaryCount = Object.values(progress.glossaryStatus).filter((v) => v === 'learned').length
  const labEntries = Object.values(progress.labProgress)
  const labsSolvedCount = labEntries.filter((l) => l.editorSolved).length
  const labsFirstTryCount = labEntries.filter((l) => l.editorFirstTry).length
  const stats = getGentleActivityStats(progress.activeDates)

  const trackADone = TRACKS.find((t) => t.id === 'A')!.modules.filter((m) =>
    progress.completedModules.includes(m.id),
  ).length
  const trackBDone = TRACKS.find((t) => t.id === 'B')!.modules.filter((m) =>
    progress.completedModules.includes(m.id),
  ).length

  const badges: BadgeDef[] = [
    {
      id: 'first-step',
      titulo: 'Porta Aberta',
      descricao: 'Deu o primeiro passo marcando uma missão ou tarefa.',
      unlocked: subtasksCount > 0 || completedCount > 0,
      icon: Sparkles,
    },
    {
      id: 'first-module',
      titulo: 'Primeiro Módulo',
      descricao: 'Concluiu seu primeiro módulo completo do roadmap.',
      unlocked: completedCount >= 1,
      icon: CheckCircle2,
    },
    {
      id: 'first-focus',
      titulo: 'Foco Calmo',
      descricao: 'Completou 1 bloco inteiro no timer Pomodoro.',
      unlocked: progress.pomodoroCount >= 1,
      icon: Timer,
    },
    {
      id: 'first-note',
      titulo: 'Semente de Artigo',
      descricao: 'Escreveu seu primeiro registro "O que descobri e por quê".',
      unlocked: notesCount >= 1,
      icon: PenLine,
    },
    {
      id: 'three-days',
      titulo: 'Ritmo Gentil',
      descricao: 'Esteve ativa em 3 dias diferentes (sem precisar ser seguidos!).',
      unlocked: stats.totalActiveDays >= 3,
      icon: Flame,
    },
    {
      id: 'react-start',
      titulo: 'Raízes em React + TS',
      descricao: 'Concluiu pelo menos 2 módulos da Trilha A.',
      unlocked: trackADone >= 2,
      icon: BookMarked,
    },
    {
      id: 'ux-start',
      titulo: 'Olhar de UI/UX',
      descricao: 'Concluiu pelo menos 2 módulos da Trilha B.',
      unlocked: trackBDone >= 2,
      icon: Award,
    },
    {
      id: 'five-modules',
      titulo: 'Jardim Florescendo',
      descricao: 'Alcançou 5 módulos concluídos no roadmap.',
      unlocked: completedCount >= 5,
      icon: Sparkles,
    },
  ]

  const unlockedCount = badges.filter((b) => b.unlocked).length
  const overallPct = Math.round((completedCount / ALL_MODULES.length) * 100)

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
            Conquistas gentis · Sem punição por falhar
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">Sua coleção de passos</h1>
        </div>
        <button type="button" onClick={onGoToday} className="btn-primary text-sm">
          <span>Ir para a missão de hoje</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Gentle stats row */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card p-4">
          <p className="meta-light text-[11px] text-[var(--text-muted)]">Pontos</p>
          <p className="text-2xl font-bold font-mono text-[var(--accent-primary)] mt-1">
            {progress.points}
          </p>
        </div>
        <div className="card p-4">
          <p className="meta-light text-[11px] text-[var(--text-muted)]">Dias ativos (7d)</p>
          <p className="text-2xl font-bold font-mono text-[var(--accent-sage)] mt-1">
            {stats.daysLast7}
          </p>
        </div>
        <div className="card p-4">
          <p className="meta-light text-[11px] text-[var(--text-muted)]">Artigos lidos</p>
          <p className="text-2xl font-bold font-mono text-[var(--accent-slate)] mt-1">
            {progress.articlesRead.length}
          </p>
        </div>
        <div className="card p-4">
          <p className="meta-light text-[11px] text-[var(--text-muted)]">Glossário</p>
          <p className="text-2xl font-bold font-mono text-[var(--text-primary)] mt-1">
            {learnedGlossaryCount}
          </p>
        </div>
      </section>

      {labsSolvedCount > 0 && (
        <section className="card-subtle p-4 text-sm text-[var(--text-primary)] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Evolução nos laboratórios:</strong> você concluiu {labsSolvedCount}{' '}
            {labsSolvedCount === 1 ? 'laboratório' : 'laboratórios'} (acertou de primeira{' '}
            {labsFirstTryCount} de {labsSolvedCount}).
          </span>
          <span className="font-mono text-xs text-[var(--accent-sage)]">
            {notesCount} notas · {progress.pomodoroCount} Pomodoros
          </span>
        </section>
      )}

      {/* Friendly empty state when zero badges unlocked yet */}
      {unlockedCount === 0 && (
        <section className="card p-6 text-center flex flex-col items-center gap-3 bg-[var(--accent-ochre-soft)]/50">
          <Sparkles className="w-7 h-7 text-[var(--accent-ochre)]" />
          <h2 className="text-lg font-bold">Sua coleção está só começando</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md">
            Você ainda não desbloqueou selos. Conclua sua primeira missão de hoje ou um bloco curto de
            foco para ganhar o selo <strong>Porta Aberta</strong>.
          </p>
          <button type="button" onClick={onGoToday} className="btn-secondary text-sm mt-1">
            <span>Ver missão de hoje</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* Cozy badge collection grid */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">
            Selos desbloqueados ({unlockedCount}/{badges.length})
          </h2>
          <span className="font-mono text-xs text-[var(--text-muted)]">{overallPct}% geral</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {badges.map((badge) => {
            const Icon = badge.icon
            return (
              <div
                key={badge.id}
                className={`rounded-2xl p-4 border flex flex-col gap-2 transition-colors ${
                  badge.unlocked
                    ? 'bg-[var(--accent-sage-soft)]/70 border-[var(--accent-sage)]/40'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      badge.unlocked
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-sage)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                    {badge.unlocked ? 'Ganho' : 'A caminho'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">{badge.titulo}</h3>
                <p className="text-xs text-[var(--text-secondary)]">{badge.descricao}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Progress by track */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Progresso por trilha</h2>
          <button type="button" onClick={onOpenTracks} className="btn-ghost text-sm">
            <span>Abrir todas as trilhas</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {TRACKS.map((track) => {
            const done = track.modules.filter((m) =>
              progress.completedModules.includes(m.id),
            ).length
            const pct = Math.round((done / track.modules.length) * 100)
            return (
              <div key={track.id} className="card-subtle p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {track.id} · {track.titulo}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[var(--accent-sage)] shrink-0">
                    {done}/{track.modules.length} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: 'var(--accent-sage)' }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
