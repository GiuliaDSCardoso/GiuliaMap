import {
  ArrowRight,
  Coffee,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { RoadmapModule } from '../content/types'

interface Preset {
  label: string
  focusMin: number
  breakMin: number
}

const PRESETS: Preset[] = [
  { label: '25 / 5 min', focusMin: 25, breakMin: 5 },
  { label: '35 / 10 min', focusMin: 35, breakMin: 10 },
  { label: '45 / 10 min', focusMin: 45, breakMin: 10 },
]

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(528, ctx.currentTime)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.9)
  } catch {
    // Ignore audio errors if autoplay policy blocks it
  }
}

interface FocusViewProps {
  currentModule?: RoadmapModule
  pomodoroCount: number
  startInBreak?: boolean
  onSessionComplete: () => void
  onOpenModule: (moduleId: string) => void
  onGoToday: () => void
}

export function FocusView({
  currentModule,
  pomodoroCount,
  startInBreak = false,
  onSessionComplete,
  onOpenModule,
  onGoToday,
}: FocusViewProps) {
  const [focusMin, setFocusMin] = useState(25)
  const [breakMin, setBreakMin] = useState(5)
  const [mode, setMode] = useState<'focus' | 'break'>(startInBreak ? 'break' : 'focus')
  const [secondsLeft, setSecondsLeft] = useState((startInBreak ? 5 : 25) * 60)
  const [running, setRunning] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [finishedBanner, setFinishedBanner] = useState<'focus' | 'break' | null>(null)

  const onCompleteRef = useRef(onSessionComplete)
  useEffect(() => {
    onCompleteRef.current = onSessionComplete
  }, [onSessionComplete])

  const totalSeconds = (mode === 'focus' ? focusMin : breakMin) * 60
  const progressPct = Math.min(100, Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100))

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          if (soundOn) playGentleChime()
          if (mode === 'focus') {
            setFinishedBanner('focus')
            onCompleteRef.current()
            setMode('break')
            return breakMin * 60
          }
          setFinishedBanner('break')
          setMode('focus')
          return focusMin * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running, mode, breakMin, focusMin, soundOn])

  const applyPreset = (p: Preset) => {
    setRunning(false)
    setFocusMin(p.focusMin)
    setBreakMin(p.breakMin)
    setMode('focus')
    setSecondsLeft(p.focusMin * 60)
    setFinishedBanner(null)
  }

  const switchMode = (nextMode: 'focus' | 'break') => {
    setRunning(false)
    setMode(nextMode)
    setSecondsLeft((nextMode === 'focus' ? focusMin : breakMin) * 60)
    setFinishedBanner(null)
  }

  const handleReset = () => {
    setRunning(false)
    setSecondsLeft((mode === 'focus' ? focusMin : breakMin) * 60)
    setFinishedBanner(null)
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-5">
      <div>
        <p className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
          Foco · Blocos curtos sem sobrecarga
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold mt-1">Timer Pomodoro</h1>
      </div>

      {/* Main timer card — ONE giant colorful CTA */}
      <section className="card p-6 sm:p-8 flex flex-col items-center text-center gap-6">
        {/* Mode pills */}
        <div className="flex items-center gap-2 p-1 rounded-xl bg-[var(--bg-subtle)]">
          <button
            type="button"
            onClick={() => switchMode('focus')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold min-h-[40px] cursor-pointer transition-colors ${
              mode === 'focus'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Foco ({focusMin} min)
          </button>
          <button
            type="button"
            onClick={() => switchMode('break')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold min-h-[40px] cursor-pointer transition-colors ${
              mode === 'break'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-sage)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Pausa ({breakMin} min)
          </button>
        </div>

        {/* Clock */}
        <div className="py-2">
          <div
            className="font-mono text-6xl sm:text-7xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]"
            aria-live="off"
          >
            {mins}:{secs}
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-2">
            {mode === 'focus'
              ? 'Um bloco curto de cada vez. Você só precisa começar.'
              : 'Levante, beba água e descanse os olhos da tela.'}
          </p>
        </div>

        {/* Progress bar */}
        <div
          className="w-full h-3 rounded-full bg-[var(--bg-subtle)] overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(progressPct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso do bloco atual"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: mode === 'focus' ? 'var(--accent-primary)' : 'var(--accent-sage)',
            }}
          />
        </div>

        {/* ONE primary big CTA */}
        <button
          type="button"
          onClick={() => {
            setFinishedBanner(null)
            setRunning((r) => !r)
          }}
          className="btn-primary w-full sm:w-64 text-base"
        >
          {running ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          <span>
            {running
              ? mode === 'focus'
                ? 'Pausar foco'
                : 'Pausar descanso'
              : mode === 'focus'
                ? 'Iniciar foco'
                : 'Iniciar pausa'}
          </span>
        </button>

        {/* Secondary explicit icon+text controls */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={handleReset} className="btn-secondary text-sm">
            <RotateCcw className="w-4 h-4" />
            <span>Reiniciar</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="btn-secondary text-sm"
            aria-pressed={soundOn}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{soundOn ? 'Som ligado' : 'Som desligado'}</span>
          </button>
        </div>

        {/* Presets */}
        <div className="w-full pt-3 border-t border-[var(--border-subtle)] flex flex-col gap-2">
          <span className="text-xs font-mono uppercase text-[var(--text-muted)]">
            Escolher duração do bloco
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {PRESETS.map((p) => {
              const active = focusMin === p.focusMin && breakMin === p.breakMin
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`px-3.5 py-2 rounded-xl font-mono text-xs font-semibold min-h-[40px] cursor-pointer border transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Post-block celebration guidance */}
      {finishedBanner && (
        <section
          role="status"
          aria-live="polite"
          className="rounded-2xl p-5 bg-[var(--accent-sage-soft)] border border-[var(--accent-sage)]/40 flex flex-col gap-3"
        >
          <p className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--accent-sage)]" />
            <span>
              {finishedBanner === 'focus'
                ? 'Boa! Bloco de foco concluído.'
                : 'Pausa encerrada! Pronta para continuar?'}
            </span>
          </p>
          <p className="text-sm text-[var(--text-secondary)]">
            {finishedBanner === 'focus'
              ? 'Quer começar a pausa curta agora ou voltar para marcar sua missão?'
              : 'Você pode iniciar outro bloco de foco ou abrir sua missão de hoje.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setFinishedBanner(null)
                setRunning(true)
              }}
              className="btn-sage text-sm"
            >
              <Coffee className="w-4 h-4" />
              <span>{finishedBanner === 'focus' ? 'Começar pausa' : 'Começar próximo foco'}</span>
            </button>
            <button type="button" onClick={onGoToday} className="btn-secondary text-sm">
              <span>Voltar para Hoje</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Linked mission reminder */}
      <aside className="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono text-[var(--text-muted)] uppercase">
            Missão em andamento · {pomodoroCount}{' '}
            {pomodoroCount === 1 ? 'bloco feito' : 'blocos feitos'}
          </p>
          <p className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
            {currentModule
              ? `${currentModule.id}: ${currentModule.titulo}`
              : 'Foco livre de revisão ou descanso'}
          </p>
        </div>
        {currentModule && (
          <button
            type="button"
            onClick={() => onOpenModule(currentModule.id)}
            className="btn-secondary text-sm shrink-0"
          >
            <span>Ver missão</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </aside>
    </div>
  )
}
