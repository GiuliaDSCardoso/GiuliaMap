import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface Preset {
  label: string
  focusMin: number
  breakMin: number
}

const PRESETS: Preset[] = [
  { label: '25 / 5', focusMin: 25, breakMin: 5 },
  { label: '35 / 10', focusMin: 35, breakMin: 10 },
  { label: '45 / 10', focusMin: 45, breakMin: 10 },
]

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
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
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

interface PomodoroTimerProps {
  onSessionComplete?: () => void
}

export function PomodoroTimer({ onSessionComplete }: PomodoroTimerProps) {
  const [focusMin, setFocusMin] = useState(25)
  const [breakMin, setBreakMin] = useState(5)
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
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
            setStatusMessage('Bloco concluído! Faça uma pausa curta e beba água.')
            onCompleteRef.current?.()
            setMode('break')
            return breakMin * 60
          } else {
            setStatusMessage('Pausa encerrada. Pronta para o próximo bloco quando quiser.')
            setMode('focus')
            return focusMin * 60
          }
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
    setStatusMessage(null)
  }

  const handleReset = () => {
    setRunning(false)
    setSecondsLeft((mode === 'focus' ? focusMin : breakMin) * 60)
    setStatusMessage(null)
  }

  const toggleMode = (nextMode: 'focus' | 'break') => {
    setRunning(false)
    setMode(nextMode)
    setSecondsLeft((nextMode === 'focus' ? focusMin : breakMin) * 60)
    setStatusMessage(null)
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')

  return (
    <section
      aria-label="Timer de foco Pomodoro"
      className="card p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleMode('focus')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium min-h-[36px] cursor-pointer transition-colors ${
              mode === 'focus'
                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            Foco ({focusMin}m)
          </button>
          <button
            type="button"
            onClick={() => toggleMode('break')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium min-h-[36px] cursor-pointer transition-colors ${
              mode === 'break'
                ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            Pausa ({breakMin}m)
          </button>
        </div>

        <div className="flex items-center gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p)}
              className={`px-2.5 py-1 rounded-md font-mono text-xs min-h-[32px] cursor-pointer border transition-colors ${
                focusMin === p.focusMin && breakMin === p.breakMin
                  ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
              title={`Usar bloco de ${p.focusMin} min foco e ${p.breakMin} min pausa`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div>
          <div
            className="font-mono text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums"
            aria-live="off"
          >
            {mins}:{secs}
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {mode === 'focus' ? 'Um único passo por vez.' : 'Levante, estique os ombros e respire.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setStatusMessage(null)
              setRunning((r) => !r)
            }}
            className="btn-primary px-4"
            aria-label={running ? 'Pausar timer' : 'Iniciar timer'}
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? 'Pausar' : 'Focar'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="btn-secondary px-3"
            aria-label="Reiniciar timer"
            title="Reiniciar timer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="btn-ghost px-2.5"
            aria-label={soundOn ? 'Silenciar sino ao concluir' : 'Ativar sino suave ao concluir'}
            title={soundOn ? 'Som ligado' : 'Som desligado'}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div
        className="w-full h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden"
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

      {statusMessage && (
        <p
          role="status"
          aria-live="polite"
          className="text-sm px-3 py-2 rounded-lg bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] font-medium"
        >
          {statusMessage}
        </p>
      )}
    </section>
  )
}
