import {
  Bell,
  ChevronDown,
  EyeOff,
  GripHorizontal,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
  Volume2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type {
  AppLang,
  FocusAudioPrefs,
  PomodoroPrefs,
  PomodoroRuntime,
  RoadmapModule,
} from '../content/types'
import { CHIME_OPTIONS, focusAudio, type ChimeSoundId } from '../lib/audioEngine'

interface FloatingPomodoroProps {
  lang: AppLang
  currentModule?: RoadmapModule
  prefs: PomodoroPrefs
  runtime?: PomodoroRuntime
  audioPrefs: FocusAudioPrefs
  externalOpenSignal?: number
  externalStartBreakSignal?: number
  hidden?: boolean
  onHide: () => void
  onUpdatePrefs: (patch: Partial<PomodoroPrefs>) => void
  onUpdateRuntime: (next: PomodoroRuntime) => void
  onCompleteFocusBlock: () => void
  onOpenFocusArea: () => void
}

const PRESETS = [
  { label: '25 / 5', focusMin: 25, breakMin: 5 },
  { label: '35 / 10', focusMin: 35, breakMin: 10 },
  { label: '45 / 10', focusMin: 45, breakMin: 10 },
]

export function FloatingPomodoro({
  lang,
  currentModule,
  prefs,
  runtime,
  audioPrefs,
  externalOpenSignal,
  externalStartBreakSignal,
  hidden = false,
  onHide,
  onUpdatePrefs,
  onUpdateRuntime,
  onCompleteFocusBlock,
  onOpenFocusArea,
}: FloatingPomodoroProps) {
  const [expanded, setExpanded] = useState(false)
  const [mode, setMode] = useState<'focus' | 'break'>(() => runtime?.mode ?? 'focus')
  const [running, setRunning] = useState<boolean>(() =>
    Boolean(runtime?.running && runtime.endAt && runtime.endAt > Date.now()),
  )
  const [endAt, setEndAt] = useState<number | null>(() =>
    runtime?.running && runtime.endAt && runtime.endAt > Date.now() ? runtime.endAt : null,
  )
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (runtime?.running && runtime.endAt) {
      return Math.max(0, runtime.endAt - Date.now())
    }
    if (runtime && typeof runtime.remainingMs === 'number' && runtime.remainingMs > 0) {
      return runtime.remainingMs
    }
    return prefs.focusMin * 60 * 1000
  })
  const [alerting, setAlerting] = useState(false)
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported',
  )
  const [audioBlockedFallback, setAudioBlockedFallback] = useState(false)

  // Drag position state (remembered in prefs.customPos)
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (prefs.customPos) return prefs.customPos
    if (typeof window !== 'undefined') {
      const isMobile = window.innerWidth < 768
      return {
        x: Math.max(12, window.innerWidth - 236),
        y: isMobile ? 70 : 18,
      }
    }
    return { x: 16, y: 80 }
  })

  const dragRef = useRef<{
    dragging: boolean
    moved: boolean
    captured: boolean
    startX: number
    startY: number
    origX: number
    origY: number
    latestX: number
    latestY: number
  }>({
    dragging: false,
    moved: false,
    captured: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    latestX: 0,
    latestY: 0,
  })

  const onCompleteRef = useRef(onCompleteFocusBlock)
  useEffect(() => {
    onCompleteRef.current = onCompleteFocusBlock
  }, [onCompleteFocusBlock])

  // Clamp position safely so it never covers mobile bottom bar or leaves viewport
  const clampPos = (x: number, y: number, isOpen: boolean) => {
    if (typeof window === 'undefined') return { x, y }
    const boxW = isOpen ? Math.min(340, window.innerWidth - 24) : Math.min(224, window.innerWidth - 24)
    const boxH = isOpen ? 420 : 56
    const bottomSafe = window.innerWidth < 768 ? 80 : 18
    const topSafe = window.innerWidth < 768 ? 68 : 16
    return {
      x: Math.max(12, Math.min(x, window.innerWidth - boxW - 12)),
      y: Math.max(topSafe, Math.min(y, window.innerHeight - boxH - bottomSafe)),
    }
  }

  useEffect(() => {
    const onResize = () => setPos((p) => clampPos(p.x, p.y, expanded))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [expanded])

  const [lastOpenSig, setLastOpenSig] = useState(0)
  const [lastBreakSig, setLastBreakSig] = useState(0)

  if (externalOpenSignal && externalOpenSignal !== lastOpenSig) {
    setLastOpenSig(externalOpenSignal)
    setExpanded(true)
  }

  if (externalStartBreakSignal && externalStartBreakSignal !== lastBreakSig) {
    setLastBreakSig(externalStartBreakSignal)
    const ms = prefs.breakMin * 60 * 1000
    setMode('break')
    setRemainingMs(ms)
    setEndAt(Date.now() + ms)
    setRunning(true)
    setAlerting(false)
    setExpanded(true)
  }

  // Wall-clock timestamp ticker — survives tab switch, navigation, and phone lock!
  useEffect(() => {
    if (!running || !endAt) return
    const tick = () => {
      const left = endAt - Date.now()
      if (left <= 0) {
        setRunning(false)
        setEndAt(null)
        setRemainingMs(0)
        setAlerting(true)

        // 1. Pleasant sound alert
        focusAudio.playChime(prefs.soundId, prefs.volume)

        // 2. Vibration alert (where supported)
        try {
          if ('vibrate' in navigator) {
            navigator.vibrate([220, 100, 220, 100, 220])
          }
        } catch {
          // ignore
        }

        // 3. Browser/PWA Notification
        try {
          if ('Notification' in window && window.Notification.permission === 'granted') {
            new window.Notification(
              mode === 'focus'
                ? lang === 'pt'
                  ? 'Acabou o foco! Hora de uma pausa.'
                  : 'Focus done! Time for a short break.'
                : lang === 'pt'
                  ? 'Pausa encerrada! Pronta para focar?'
                  : 'Break finished! Ready to focus?',
              { icon: `${import.meta.env.BASE_URL}pwa-192.png` },
            )
          }
        } catch {
          // ignore
        }

        if (mode === 'focus') {
          onCompleteRef.current()
        }
        return
      }
      setRemainingMs(left)
    }

    tick()
    const id = window.setInterval(tick, 500)
    const onVisible = () => tick()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [running, endAt, mode, prefs.soundId, prefs.volume, lang])

  const startTimer = () => {
    setAlerting(false)
    const duration =
      remainingMs > 1000
        ? remainingMs
        : (mode === 'focus' ? prefs.focusMin : prefs.breakMin) * 60 * 1000
    const nextEnd = Date.now() + duration
    setRemainingMs(duration)
    setEndAt(nextEnd)
    setRunning(true)
    onUpdateRuntime({ mode, running: true, endAt: nextEnd, remainingMs: duration })

    if (mode === 'focus' && prefs.autoStartNoise) {
      const targetNoise = audioPrefs.lastNoiseA || 'brown'
      const ok = focusAudio.startChannel('A', targetNoise, audioPrefs.volumeA)
      if (!ok) setAudioBlockedFallback(true)
    }
  }

  const pauseTimer = () => {
    const left = endAt ? Math.max(0, endAt - Date.now()) : remainingMs
    setRemainingMs(left)
    setRunning(false)
    setEndAt(null)
    onUpdateRuntime({ mode, running: false, endAt: null, remainingMs: left })
  }

  const resetTimer = () => {
    const ms = (mode === 'focus' ? prefs.focusMin : prefs.breakMin) * 60 * 1000
    setRunning(false)
    setEndAt(null)
    setAlerting(false)
    setRemainingMs(ms)
    onUpdateRuntime({ mode, running: false, endAt: null, remainingMs: ms })
  }

  const skipPhase = () => {
    const nextMode = mode === 'focus' ? 'break' : 'focus'
    const ms = (nextMode === 'focus' ? prefs.focusMin : prefs.breakMin) * 60 * 1000
    setMode(nextMode)
    setRunning(false)
    setEndAt(null)
    setAlerting(false)
    setRemainingMs(ms)
    onUpdateRuntime({ mode: nextMode, running: false, endAt: null, remainingMs: ms })
  }

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) return
    try {
      const result = await window.Notification.requestPermission()
      setNotifPerm(result)
    } catch {
      // ignore
    }
  }

  const onPointerDownDrag = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    dragRef.current = {
      dragging: true,
      moved: false,
      captured: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      latestX: pos.x,
      latestY: pos.y,
    }
  }

  const onPointerMoveDrag = (e: React.PointerEvent) => {
    if (!dragRef.current.dragging) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    if (!dragRef.current.moved) {
      if (Math.abs(dx) <= 5 && Math.abs(dy) <= 5) return
      dragRef.current.moved = true
      if (!dragRef.current.captured) {
        try {
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
          dragRef.current.captured = true
        } catch {
          // ignore
        }
      }
    }
    const next = clampPos(dragRef.current.origX + dx, dragRef.current.origY + dy, expanded)
    dragRef.current.latestX = next.x
    dragRef.current.latestY = next.y
    setPos(next)
  }

  const onPointerUpDrag = (e?: React.PointerEvent) => {
    if (!dragRef.current.dragging) return
    const wasMoved = dragRef.current.moved
    const wasCaptured = dragRef.current.captured
    dragRef.current.dragging = false
    dragRef.current.captured = false
    if (wasCaptured && e) {
      try {
        ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
      } catch {
        // ignore
      }
    }
    if (wasMoved) {
      onUpdatePrefs({ customPos: { x: dragRef.current.latestX, y: dragRef.current.latestY } })
      window.setTimeout(() => {
        dragRef.current.moved = false
      }, 0)
    } else {
      dragRef.current.moved = false
    }
  }

  const totalSec = Math.ceil(remainingMs / 1000)
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0')
  const secs = String(totalSec % 60).padStart(2, '0')

  if (hidden) {
    return null
  }

  const clamped = clampPos(pos.x, pos.y, expanded)

  if (!expanded) {
    return (
      <div
        style={{ position: 'fixed', left: `${clamped.x}px`, top: `${clamped.y}px`, zIndex: 45 }}
        onPointerDown={onPointerDownDrag}
        onPointerMove={onPointerMoveDrag}
        onPointerUp={onPointerUpDrag}
        onPointerCancel={onPointerUpDrag}
        className={`rounded-full shadow-lg border-2 inline-flex items-center touch-none select-none cursor-grab active:cursor-grabbing transition-colors ${
          alerting
            ? 'pomodoro-done-pulse bg-[var(--accent-primary)] text-white dark:text-[#141816] border-[var(--accent-primary)]'
            : running
              ? 'bg-[var(--accent-sage)] text-white dark:text-[#141816] border-[var(--accent-sage)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)]'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (dragRef.current.moved) return
            setAlerting(false)
            setExpanded(true)
          }}
          className="min-h-[44px] pl-3.5 pr-2.5 py-2 flex items-center gap-2 font-mono text-sm font-bold cursor-pointer"
          aria-label={
            lang === 'pt'
              ? `Abrir Pomodoro flutuante (${mins}:${secs})`
              : `Open floating Pomodoro (${mins}:${secs})`
          }
        >
          <Timer className="w-4 h-4 shrink-0" />
          <span className="tabular-nums">{mins}:{secs}</span>
          <span className="font-sans text-[11px] font-semibold">
            {alerting
              ? lang === 'pt'
                ? 'Acabou!'
                : 'Done!'
              : mode === 'focus'
                ? lang === 'pt'
                  ? 'Foco'
                  : 'Focus'
                : lang === 'pt'
                  ? 'Pausa'
                  : 'Break'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (dragRef.current.moved) return
            onHide()
          }}
          title={lang === 'pt' ? 'Esconder Pomodoro flutuante' : 'Hide floating Pomodoro'}
          className="min-h-[44px] pr-3 pl-2 py-2 border-l border-current/15 inline-flex items-center gap-1 font-sans text-[11px] font-semibold opacity-75 hover:opacity-100 cursor-pointer"
        >
          <EyeOff className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'pt' ? 'Esconder' : 'Hide'}</span>
        </button>
      </div>
    )
  }

  return (
    <aside
      aria-label={lang === 'pt' ? 'Pomodoro flutuante' : 'Floating Pomodoro'}
      style={{
        position: 'fixed',
        left: `${clamped.x}px`,
        top: `${clamped.y}px`,
        width: `${Math.min(340, typeof window !== 'undefined' ? window.innerWidth - 24 : 340)}px`,
        zIndex: 45,
      }}
      className="card shadow-2xl border-[var(--border-strong)] overflow-hidden"
    >
      {/* Draggable handle header */}
      <div
        onPointerDown={onPointerDownDrag}
        onPointerMove={onPointerMoveDrag}
        onPointerUp={onPointerUpDrag}
        onPointerCancel={onPointerUpDrag}
        className="px-3.5 py-2.5 bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing touch-none select-none"
      >
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)] min-w-0">
          <GripHorizontal className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <span className="truncate">{lang === 'pt' ? 'Pomodoro' : 'Pomodoro'}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setExpanded(false)}
            className="px-2 py-1 rounded-lg text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] inline-flex items-center gap-1 cursor-pointer min-h-[32px]"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            <span>{lang === 'pt' ? 'Minimizar' : 'Minimize'}</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              setExpanded(false)
              onHide()
            }}
            className="px-2 py-1 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] inline-flex items-center gap-1 cursor-pointer min-h-[32px]"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>{lang === 'pt' ? 'Esconder' : 'Hide'}</span>
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-3 max-h-[75dvh] overflow-y-auto">
        {/* Current mission label */}
        <p className="text-xs text-[var(--text-secondary)] truncate">
          <strong className="text-[var(--text-primary)]">
            {lang === 'pt' ? 'Tarefa:' : 'Task:'}
          </strong>{' '}
          {currentModule ? `${currentModule.id} — ${currentModule.titulo}` : 'Foco livre'}
        </p>

        {/* Big clock */}
        <div className="text-center py-1">
          <span
            className="meta-light text-[10px] px-2.5 py-0.5 rounded-full"
            style={{
              backgroundColor:
                mode === 'focus' ? 'var(--accent-primary-soft)' : 'var(--accent-sage-soft)',
              color: mode === 'focus' ? 'var(--accent-primary)' : 'var(--accent-sage)',
            }}
          >
            {alerting
              ? lang === 'pt'
                ? 'Acabou o foco! Hora de uma pausa.'
                : 'Time is up! Take a short break.'
              : mode === 'focus'
                ? lang === 'pt'
                  ? 'Bloco de foco'
                  : 'Focus block'
                : lang === 'pt'
                  ? 'Pausa curta'
                  : 'Short break'}
          </span>
          <div className="font-mono text-4xl font-bold tabular-nums mt-1">
            {mins}:{secs}
          </div>
        </div>

        {/* Main controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={running ? pauseTimer : startTimer}
            className="btn-primary flex-1 text-sm min-h-[44px] py-2"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>
              {running
                ? lang === 'pt'
                  ? 'Pausar'
                  : 'Pause'
                : lang === 'pt'
                  ? 'Iniciar'
                  : 'Start'}
            </span>
          </button>

          <button
            type="button"
            onClick={resetTimer}
            className="btn-secondary text-xs px-3 min-h-[44px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'pt' ? 'Zerar' : 'Reset'}</span>
          </button>

          <button
            type="button"
            onClick={skipPhase}
            className="btn-secondary text-xs px-3 min-h-[44px]"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>{lang === 'pt' ? 'Pular' : 'Skip'}</span>
          </button>
        </div>

        {/* Autoplay blocked fallback */}
        {audioBlockedFallback && (
          <button
            type="button"
            onClick={() => {
              focusAudio.startChannel('A', audioPrefs.lastNoiseA || 'brown', audioPrefs.volumeA)
              setAudioBlockedFallback(false)
            }}
            className="btn-sage w-full text-sm"
          >
            <Play className="w-4 h-4" />
            <span>{lang === 'pt' ? 'Tocar som de foco' : 'Play focus sound'}</span>
          </button>
        )}

        {/* Presets */}
        <div className="flex items-center justify-between gap-1.5">
          {PRESETS.map((p) => {
            const active = prefs.focusMin === p.focusMin && prefs.breakMin === p.breakMin
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  onUpdatePrefs({ focusMin: p.focusMin, breakMin: p.breakMin })
                  setRunning(false)
                  setEndAt(null)
                  setRemainingMs((mode === 'focus' ? p.focusMin : p.breakMin) * 60 * 1000)
                }}
                className={`flex-1 py-1.5 rounded-lg font-mono text-xs font-semibold border cursor-pointer min-h-[34px] ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {p.label}
              </button>
            )
          })}
        </div>

        {/* Sound picker + volume + test */}
        <div className="card-subtle p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5" />
              <span>{lang === 'pt' ? 'Toque ao acabar' : 'Finish chime'}</span>
            </label>
            <button
              type="button"
              onClick={() => focusAudio.playChime(prefs.soundId, prefs.volume)}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              {lang === 'pt' ? 'Testar som' : 'Test sound'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Escolher som de aviso"
              value={prefs.soundId}
              onChange={(e) => onUpdatePrefs({ soundId: e.target.value as ChimeSoundId })}
              className="flex-1 min-h-[36px] px-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            >
              {CHIME_OPTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'pt' ? c.namePt : c.nameEn}
                </option>
              ))}
            </select>
            <input
              type="range"
              aria-label="Volume do toque"
              min={0.1}
              max={1}
              step={0.1}
              value={prefs.volume}
              onChange={(e) => onUpdatePrefs({ volume: Number(e.target.value) })}
              className="w-20 accent-[var(--accent-primary)]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={prefs.autoStartNoise}
              onChange={(e) => onUpdatePrefs({ autoStartNoise: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent-primary)]"
            />
            <span>
              {lang === 'pt'
                ? 'Começar meu ruído de foco junto com o timer'
                : 'Start my focus sound automatically with the timer'}
            </span>
          </label>
        </div>

        {/* Notification permission + honest iOS/mobile note */}
        <div className="rounded-xl p-3 bg-[var(--accent-slate-soft)]/60 text-xs text-[var(--text-secondary)] flex flex-col gap-1.5">
          {notifPerm === 'default' && (
            <button
              type="button"
              onClick={requestNotificationPermission}
              className="btn-secondary text-xs min-h-[36px] py-1"
            >
              <Bell className="w-3.5 h-3.5 text-[var(--accent-slate)]" />
              <span>
                {lang === 'pt'
                  ? 'Ativar aviso na tela quando o foco acabar'
                  : 'Allow gentle alert when focus ends'}
              </span>
            </button>
          )}
          {notifPerm === 'granted' && (
            <p className="font-semibold text-[var(--accent-sage)]">
              {lang === 'pt'
                ? 'Notificação ativa: vou te avisar assim que o tempo acabar.'
                : 'Notifications active: I will alert you as soon as time is up.'}
            </p>
          )}
          <p className="text-[11px] leading-snug">
            {lang === 'pt'
              ? 'Aviso honesto: no iPhone, o som pode não tocar com a tela bloqueada. Plano B: deixe as notificações e a vibração ligadas (ou instale o app na Tela de Início).'
              : 'Honest note: on iPhone, sound may pause while the screen is locked. Plan B: keep notifications + vibration on (and install the PWA).'}
          </p>
        </div>

        {/* Direct 1-tap bridge to Focus sounds & Spotify */}
        <button
          type="button"
          onClick={() => {
            setExpanded(false)
            onOpenFocusArea()
          }}
          className="btn-secondary w-full text-xs min-h-[40px]"
        >
          <Headphones className="w-4 h-4 text-[var(--accent-sage)]" />
          <span>{lang === 'pt' ? 'Abrir sons de foco e Spotify' : 'Open focus sounds & Spotify'}</span>
        </button>
      </div>
    </aside>
  )
}
