import {
  CalendarDays,
  Compass,
  HardDriveDownload,
  Map,
  Moon,
  Sun,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { BackupModal } from './components/BackupModal'
import { ModuleDetailView } from './components/ModuleDetailView'
import { ScheduleView } from './components/ScheduleView'
import { TodayView } from './components/TodayView'
import { TracksView } from './components/TracksView'
import { MODULES_BY_ID } from './content/tracks'
import type { ProgressState, ScheduleConfig } from './content/types'
import { buildYearSchedule, getTodayISO, getTodayScheduledDay } from './lib/scheduler'
import { loadProgress, saveProgress, touchActiveToday } from './lib/storage'

type Tab = 'today' | 'tracks' | 'schedule'

interface RouteState {
  tab: Tab
  moduleId?: string
}

function parseHash(): RouteState {
  const hash = window.location.hash.replace(/^#/, '')
  if (hash.startsWith('modulo/')) {
    const id = hash.slice('modulo/'.length).toUpperCase()
    if (MODULES_BY_ID[id]) return { tab: 'tracks', moduleId: id }
  }
  if (hash === 'trilhas') return { tab: 'tracks' }
  if (hash === 'plano') return { tab: 'schedule' }
  return { tab: 'today' }
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseHash())
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())
  const [backupOpen, setBackupOpen] = useState(false)
  const [isDark, setIsDark] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark'),
  )

  useEffect(() => {
    saveProgress(progress)
  }, [progress])

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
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
    const hash = tab === 'today' ? '#hoje' : tab === 'tracks' ? '#trilhas' : '#plano'
    window.location.hash = hash
    setRoute({ tab })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openModule = (moduleId: string) => {
    if (!MODULES_BY_ID[moduleId]) return
    window.location.hash = `#modulo/${moduleId}`
    setRoute((prev) => ({ tab: prev.tab, moduleId }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeModule = () => {
    navigateTab(route.tab)
  }

  const schedule = useMemo(
    () => buildYearSchedule(progress.scheduleConfig, progress.completedModules),
    [progress.scheduleConfig, progress.completedModules],
  )

  const todayEntry = useMemo(() => getTodayScheduledDay(schedule), [schedule])

  const handleToggleModuleComplete = (moduleId: string) => {
    setProgress((prev) => {
      const exists = prev.completedModules.includes(moduleId)
      const completedModules = exists
        ? prev.completedModules.filter((id) => id !== moduleId)
        : [...prev.completedModules, moduleId]
      return {
        ...prev,
        completedModules,
        activeDates: exists ? prev.activeDates : touchActiveToday(prev.activeDates),
      }
    })
  }

  const handleToggleSubtask = (moduleId: string, subtaskKey: string) => {
    setProgress((prev) => {
      const list = prev.completedSubtasks[moduleId] ?? []
      const exists = list.includes(subtaskKey)
      const nextList = exists ? list.filter((k) => k !== subtaskKey) : [...list, subtaskKey]
      return {
        ...prev,
        completedSubtasks: {
          ...prev.completedSubtasks,
          [moduleId]: nextList,
        },
        activeDates: exists ? prev.activeDates : touchActiveToday(prev.activeDates),
      }
    })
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
    handleUpdateScheduleConfig({ replanAnchorDate: getTodayISO() })
  }

  const handleRecordFocusStep = () => {
    setProgress((prev) => ({
      ...prev,
      activeDates: touchActiveToday(prev.activeDates),
    }))
  }

  const activeModule = route.moduleId ? MODULES_BY_ID[route.moduleId] : undefined

  const navItems: Array<{ id: Tab; label: string; icon: typeof Compass }> = [
    { id: 'today', label: 'Hoje', icon: Compass },
    { id: 'tracks', label: 'Trilhas', icon: Map },
    { id: 'schedule', label: 'Plano 12m', icon: CalendarDays },
  ]

  return (
    <div className="min-h-dvh flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 btn-primary text-sm"
      >
        Pular para o conteúdo
      </a>

      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigateTab('today')}
            className="flex items-center gap-2.5 cursor-pointer text-left min-h-[44px]"
          >
            <img src="/favicon.svg" alt="" className="w-8 h-8 rounded-lg" />
            <div>
              <span className="font-bold text-base tracking-tight block leading-none">
                GiuliaMap
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                Roadmap · Etapa 1
              </span>
            </div>
          </button>

          {/* Desktop nav */}
          <nav aria-label="Navegação principal" className="hidden sm:flex items-center gap-1">
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = !activeModule && route.tab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigateTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium min-h-[40px] inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              )
            })}
          </nav>

          {/* Utility controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setBackupOpen(true)}
              className="btn-ghost px-3 text-xs sm:text-sm"
              aria-label="Exportar ou importar progresso"
              title="Backup JSON"
            >
              <HardDriveDownload className="w-4 h-4" />
              <span className="hidden md:inline">Backup</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="btn-ghost px-3"
              aria-label={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              title={isDark ? 'Modo claro' : 'Modo escuro'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main
        id="main-content"
        className="flex-1 px-4 pt-6 pb-24 sm:pb-12"
      >
        {activeModule ? (
          <ModuleDetailView
            module={activeModule}
            progress={progress}
            isDark={isDark}
            onBack={closeModule}
            onOpenModule={openModule}
            onToggleModuleComplete={handleToggleModuleComplete}
            onToggleSubtask={handleToggleSubtask}
            onUpdateLearningNote={handleUpdateLearningNote}
          />
        ) : route.tab === 'today' ? (
          <TodayView
            todayEntry={todayEntry}
            progress={progress}
            onOpenModule={openModule}
            onReorganizeFromToday={handleReorganizeFromToday}
            onRecordFocusStep={handleRecordFocusStep}
          />
        ) : route.tab === 'tracks' ? (
          <TracksView
            progress={progress}
            onOpenModule={openModule}
            onToggleModuleComplete={handleToggleModuleComplete}
          />
        ) : (
          <ScheduleView
            schedule={schedule}
            config={progress.scheduleConfig}
            completedModules={progress.completedModules}
            onUpdateConfig={handleUpdateScheduleConfig}
            onReorganizeFromToday={handleReorganizeFromToday}
            onOpenModule={openModule}
          />
        )}
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Navegação mobile"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md"
      >
        <div className="grid grid-cols-3 px-2 py-1.5">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = !activeModule && route.tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-medium cursor-pointer transition-colors ${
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

      <BackupModal
        open={backupOpen}
        progress={progress}
        onClose={() => setBackupOpen(false)}
        onImport={(next) => setProgress(next)}
      />
    </div>
  )
}
