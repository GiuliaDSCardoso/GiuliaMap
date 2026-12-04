import {
  Award,
  Compass,
  Map,
  Moon,
  Sun,
  Timer,
  User,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AchievementsView } from './components/AchievementsView'
import { FocusView } from './components/FocusView'
import { ModuleDetailView } from './components/ModuleDetailView'
import { ProfileView } from './components/ProfileView'
import { TodayView } from './components/TodayView'
import { TracksView } from './components/TracksView'
import { UndoToast, type UndoNotice } from './components/UndoToast'
import { WelcomeTour } from './components/WelcomeTour'
import { MODULES_BY_ID } from './content/tracks'
import type { ProgressState, ScheduleConfig } from './content/types'
import { buildYearSchedule, getTodayISO, getTodayScheduledDay } from './lib/scheduler'
import { loadProgress, saveProgress, touchActiveToday } from './lib/storage'

type Tab = 'today' | 'tracks' | 'focus' | 'achievements' | 'profile'

interface RouteState {
  tab: Tab
  moduleId?: string
  originTab?: Tab
}

const NAV_ITEMS: Array<{ id: Tab; label: string; icon: typeof Compass; hash: string }> = [
  { id: 'today', label: 'Hoje', icon: Compass, hash: '#hoje' },
  { id: 'tracks', label: 'Trilhas', icon: Map, hash: '#trilhas' },
  { id: 'focus', label: 'Foco', icon: Timer, hash: '#foco' },
  { id: 'achievements', label: 'Conquistas', icon: Award, hash: '#conquistas' },
  { id: 'profile', label: 'Eu', icon: User, hash: '#eu' },
]

function parseHash(): RouteState {
  const hash = window.location.hash.replace(/^#/, '')
  if (hash.startsWith('modulo/')) {
    const id = hash.slice('modulo/'.length).toUpperCase()
    if (MODULES_BY_ID[id]) return { tab: 'tracks', moduleId: id, originTab: 'tracks' }
  }
  if (hash === 'trilhas') return { tab: 'tracks' }
  if (hash === 'foco') return { tab: 'focus' }
  if (hash === 'conquistas') return { tab: 'achievements' }
  if (hash === 'eu' || hash === 'plano') return { tab: 'profile' }
  return { tab: 'today' }
}

const TAB_BACK_LABELS: Record<Tab, string> = {
  today: 'Voltar para Hoje',
  tracks: 'Voltar para Trilhas',
  focus: 'Voltar para Foco',
  achievements: 'Voltar para Conquistas',
  profile: 'Voltar para Eu',
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseHash())
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())
  const [focusStartBreak, setFocusStartBreak] = useState(false)
  const [undoNotice, setUndoNotice] = useState<UndoNotice | null>(null)
  const undoTimerRef = useRef<number | null>(null)

  const [isDark, setIsDark] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark'),
  )

  useEffect(() => {
    saveProgress(progress)
  }, [progress])

  useEffect(() => {
    const onHashChange = () => {
      setRoute((prev) => {
        const parsed = parseHash()
        return parsed.moduleId ? { ...parsed, originTab: prev.originTab ?? prev.tab } : parsed
      })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const showUndo = useCallback((message: string, previousState: ProgressState) => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    setUndoNotice({
      id: Date.now(),
      message,
      onUndo: () => setProgress(previousState),
    })
    undoTimerRef.current = window.setTimeout(() => {
      setUndoNotice(null)
    }, 6500)
  }, [])

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev
      document.documentElement.classList.toggle('dark', next)
      try {
        localStorage.setItem('giuliamap:theme', next ? 'dark' : 'light')
      } catch {
        // Ignore
      }
      return next
    })
  }

  const navigateTab = (tab: Tab) => {
    const item = NAV_ITEMS.find((n) => n.id === tab)
    if (item) window.location.hash = item.hash
    setRoute({ tab })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openModule = (moduleId: string) => {
    if (!MODULES_BY_ID[moduleId]) return
    const origin = route.moduleId ? route.originTab ?? route.tab : route.tab
    window.location.hash = `#modulo/${moduleId}`
    setRoute({ tab: origin, moduleId, originTab: origin })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeModule = () => {
    navigateTab(route.originTab ?? 'today')
  }

  const goFocus = (startBreak = false) => {
    setFocusStartBreak(startBreak)
    navigateTab('focus')
  }

  const schedule = useMemo(
    () => buildYearSchedule(progress.scheduleConfig, progress.completedModules),
    [progress.scheduleConfig, progress.completedModules],
  )

  const todayEntry = useMemo(() => getTodayScheduledDay(schedule), [schedule])
  const todayModule = todayEntry.mainTask.moduleId
    ? MODULES_BY_ID[todayEntry.mainTask.moduleId]
    : undefined

  const handleToggleModuleComplete = (moduleId: string) => {
    const snapshot = progress
    const exists = progress.completedModules.includes(moduleId)
    const completedModules = exists
      ? progress.completedModules.filter((id) => id !== moduleId)
      : [...progress.completedModules, moduleId]

    setProgress({
      ...progress,
      completedModules,
      activeDates: exists ? progress.activeDates : touchActiveToday(progress.activeDates),
    })
    showUndo(
      exists ? `Módulo ${moduleId} voltou para pendente.` : `Módulo ${moduleId} marcado como feito.`,
      snapshot,
    )
  }

  const handleToggleSubtask = (moduleId: string, subtaskKey: string) => {
    const snapshot = progress
    const list = progress.completedSubtasks[moduleId] ?? []
    const exists = list.includes(subtaskKey)
    const nextList = exists ? list.filter((k) => k !== subtaskKey) : [...list, subtaskKey]

    setProgress({
      ...progress,
      completedSubtasks: {
        ...progress.completedSubtasks,
        [moduleId]: nextList,
      },
      activeDates: exists ? progress.activeDates : touchActiveToday(progress.activeDates),
    })

    if (subtaskKey === 'missao') {
      showUndo(
        exists ? `Missão prática de ${moduleId} desmarcada.` : `Missão prática de ${moduleId} feita!`,
        snapshot,
      )
    }
  }

  const handleUpdateLearningNote = (moduleId: string, text: string) => {
    setProgress((prev) => ({
      ...prev,
      learningNotes: {
        ...prev.learningNotes,
        [moduleId]: text,
      },
      activeDates: text.trim() ? touchActiveToday(prev.activeDates) : prev.activeDates,
    }))
  }

  const handleUpdateScheduleConfig = (patch: Partial<ScheduleConfig>) => {
    setProgress((prev) => ({
      ...prev,
      scheduleConfig: {
        ...prev.scheduleConfig,
        ...patch,
      },
    }))
  }

  const handleReorganizeFromToday = () => {
    const snapshot = progress
    setProgress({
      ...progress,
      scheduleConfig: {
        ...progress.scheduleConfig,
        replanAnchorDate: getTodayISO(),
      },
    })
    showUndo('Plano reorganizado a partir de hoje.', snapshot)
  }

  const handlePomodoroComplete = () => {
    setProgress((prev) => ({
      ...prev,
      pomodoroCount: prev.pomodoroCount + 1,
      activeDates: touchActiveToday(prev.activeDates),
    }))
  }

  const handleFinishTour = () => {
    setProgress((prev) => ({ ...prev, tourSeen: true }))
  }

  const handleReplayTour = () => {
    setProgress((prev) => ({ ...prev, tourSeen: false }))
  }

  const handleDismissTip = (tipId: string) => {
    setProgress((prev) => ({
      ...prev,
      dismissedTips: prev.dismissedTips.includes(tipId)
        ? prev.dismissedTips
        : [...prev.dismissedTips, tipId],
    }))
  }

  const activeModule = route.moduleId ? MODULES_BY_ID[route.moduleId] : undefined

  return (
    <div className="min-h-dvh flex flex-col md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 btn-primary text-sm"
      >
        Pular para o conteúdo
      </a>

      {/* Desktop & Tablet Fixed Left Sidebar (Sherwood cozy sanctuary style) */}
      <aside
        aria-label="Menu lateral"
        className="hidden md:flex md:flex-col md:w-64 lg:w-68 shrink-0 sticky top-0 h-dvh border-r p-4 justify-between"
        style={{
          backgroundColor: 'var(--sidebar-bg)',
          borderColor: 'var(--sidebar-border)',
          color: 'var(--sidebar-text)',
        }}
      >
        <div className="flex flex-col gap-6">
          {/* Brand + Giulia cozy pixel avatar */}
          <button
            type="button"
            onClick={() => navigateTab('today')}
            className="flex items-center gap-3 p-2 rounded-2xl text-left cursor-pointer hover:bg-white/10 transition-colors"
          >
            <img
              src="/art/giulia-avatar.jpg"
              alt="Avatar pixel art da Giulia"
              className="w-11 h-11 rounded-xl object-cover border-2 border-white/25 shrink-0"
            />
            <div className="min-w-0">
              <span className="font-bold text-base tracking-tight block leading-tight">
                GiuliaMap
              </span>
              <span className="font-mono text-[11px] block truncate opacity-75">
                Jardim de Estudos
              </span>
            </div>
          </button>

          {/* Same 5 items in exact same order */}
          <nav aria-label="Navegação principal" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = !activeModule && route.tab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigateTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-semibold cursor-pointer transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--sidebar-active-bg)',
                          color: 'var(--sidebar-active-text)',
                        }
                      : {
                          color: 'var(--sidebar-text)',
                        }
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom sidebar cozy tip + explicit labeled theme switch */}
        <div className="flex flex-col gap-3">
          <div className="rounded-xl p-3 bg-white/10 text-xs leading-relaxed">
            <span className="font-mono uppercase text-[10px] opacity-75 block mb-1">
              Lembrete gentil
            </span>
            Um passo de 5 minutos já conta como dia de estudo.
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{isDark ? 'Modo claro' : 'Modo noturno'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar (1-tap labeled Light/Dark button!) */}
      <header className="md:hidden sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/95 backdrop-blur-md">
        <div className="px-4 h-15 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigateTab('today')}
            className="flex items-center gap-2.5 cursor-pointer text-left min-h-[44px]"
          >
            <img
              src="/art/giulia-avatar.jpg"
              alt="Avatar da Giulia"
              className="w-9 h-9 rounded-xl object-cover border border-[var(--border-strong)]"
            />
            <div>
              <span className="font-bold text-base tracking-tight block leading-none">
                GiuliaMap
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                Salvo sozinho
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="btn-secondary px-3 py-1.5 min-h-[40px] text-xs"
            aria-label={isDark ? 'Trocar para modo claro' : 'Trocar para modo noturno'}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{isDark ? 'Claro' : 'Escuro'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-26 md:pb-12">
        {activeModule ? (
          <ModuleDetailView
            module={activeModule}
            backLabel={TAB_BACK_LABELS[route.originTab ?? 'today']}
            progress={progress}
            isDark={isDark}
            onBack={closeModule}
            onOpenModule={openModule}
            onGoFocus={goFocus}
            onToggleModuleComplete={handleToggleModuleComplete}
            onToggleSubtask={handleToggleSubtask}
            onUpdateLearningNote={handleUpdateLearningNote}
          />
        ) : route.tab === 'today' ? (
          <TodayView
            todayEntry={todayEntry}
            progress={progress}
            onOpenModule={openModule}
            onToggleModuleComplete={handleToggleModuleComplete}
            onToggleMissionDone={(id) => handleToggleSubtask(id, 'missao')}
            onGoFocus={goFocus}
            onReorganizeFromToday={handleReorganizeFromToday}
            onDismissTip={handleDismissTip}
          />
        ) : route.tab === 'tracks' ? (
          <TracksView
            progress={progress}
            onOpenModule={openModule}
            onToggleModuleComplete={handleToggleModuleComplete}
          />
        ) : route.tab === 'focus' ? (
          <FocusView
            key={focusStartBreak ? 'break' : 'focus'}
            currentModule={todayModule}
            pomodoroCount={progress.pomodoroCount}
            startInBreak={focusStartBreak}
            onSessionComplete={handlePomodoroComplete}
            onOpenModule={openModule}
            onGoToday={() => navigateTab('today')}
          />
        ) : route.tab === 'achievements' ? (
          <AchievementsView
            progress={progress}
            onGoToday={() => navigateTab('today')}
            onOpenTracks={() => navigateTab('tracks')}
          />
        ) : (
          <ProfileView
            progress={progress}
            schedule={schedule}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onUpdateConfig={handleUpdateScheduleConfig}
            onReorganizeFromToday={handleReorganizeFromToday}
            onOpenModule={openModule}
            onImportProgress={(next) => setProgress(next)}
            onReplayTour={handleReplayTour}
            onGoToday={() => navigateTab('today')}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Bar — EXACT same 5 items in EXACT same order */}
      <nav
        aria-label="Menu inferior"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md"
      >
        <div className="grid grid-cols-5 px-1 py-1.5 gap-0.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = !activeModule && route.tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Instant Undo toast */}
      <UndoToast notice={undoNotice} onDismiss={() => setUndoNotice(null)} />

      {/* First-visit 3-screen welcome tour */}
      <WelcomeTour open={!progress.tourSeen} onFinish={handleFinishTour} />
    </div>
  )
}
