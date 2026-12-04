import {
  Award,
  Compass,
  Eye,
  EyeOff,
  Languages,
  Map,
  Moon,
  Music,
  NotebookPen,
  Pen,
  Sun,
  Timer,
  User,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AchievementsView } from './components/AchievementsView'
import { AnnotationsView } from './components/AnnotationsView'
import { FloatingPomodoro } from './components/FloatingPomodoro'
import { FocusView } from './components/FocusView'
import { GlossaryProvider } from './components/GlossaryContext'
import { GlossaryView } from './components/GlossaryView'
import { ModuleDetailView } from './components/ModuleDetailView'
import { ProfileView } from './components/ProfileView'
import { StudyToolsDock } from './components/StudyToolsDock'
import { TodayView } from './components/TodayView'
import { TracksView } from './components/TracksView'
import { UndoToast, type UndoNotice } from './components/UndoToast'
import { WelcomeTour } from './components/WelcomeTour'
import { MODULES_BY_ID } from './content/tracks'
import type {
  FocusAudioPrefs,
  GlossaryEntry,
  HighlightColorId,
  LabProgressEntry,
  PageHighlight,
  PenStroke,
  PomodoroPrefs,
  PomodoroRuntime,
  ProgressState,
  ScheduleConfig,
} from './content/types'
import { t } from './lib/i18n'
import { buildYearSchedule, getTodayISO, getTodayScheduledDay } from './lib/scheduler'
import {
  hasLocalStorageValue,
  loadFromIdbMirror,
  loadProgress,
  saveProgress,
  touchActiveToday,
} from './lib/storage'

type Tab = 'today' | 'tracks' | 'focus' | 'annotations' | 'achievements' | 'profile'

interface RouteState {
  tab: Tab
  moduleId?: string
  glossaryOpen?: boolean
  originTab?: Tab
}

function parseHash(): RouteState {
  const hash = window.location.hash.replace(/^#/, '')
  if (hash.startsWith('modulo/')) {
    const id = hash.slice('modulo/'.length).toUpperCase()
    if (MODULES_BY_ID[id]) return { tab: 'tracks', moduleId: id, originTab: 'tracks' }
  }
  if (hash === 'glossario') return { tab: 'tracks', glossaryOpen: true, originTab: 'tracks' }
  if (hash === 'trilhas') return { tab: 'tracks' }
  if (hash === 'foco') return { tab: 'focus' }
  if (hash === 'anotacoes') return { tab: 'annotations' }
  if (hash === 'conquistas') return { tab: 'achievements' }
  if (hash === 'eu' || hash === 'plano') return { tab: 'profile' }
  return { tab: 'today' }
}

const DEFAULT_LAB: LabProgressEntry = {
  editorAttempts: 0,
  editorSolved: false,
  quizSolvedIds: [],
  quizWrongIds: [],
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseHash())
  const [progress, setProgressState] = useState<ProgressState>(() => loadProgress())
  const [undoNotice, setUndoNotice] = useState<UndoNotice | null>(null)
  const [pomodoroOpenSignal, setPomodoroOpenSignal] = useState(0)
  const [pomodoroBreakSignal, setPomodoroBreakSignal] = useState(0)
  const [spotifyMiniOpen, setSpotifyMiniOpen] = useState(false)
  const undoTimerRef = useRef<number | null>(null)
  const latestProgressRef = useRef<ProgressState>(progress)

  const [isDark, setIsDark] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark'),
  )

  const lang = progress.language

  // Synchronous state updater: saves to localStorage + sessionStorage + IndexedDB IMMEDIATELY
  const setProgress = useCallback(
    (updater: ProgressState | ((prev: ProgressState) => ProgressState)) => {
      setProgressState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater
        latestProgressRef.current = next
        saveProgress(next)
        return next
      })
    },
    [],
  )

  // Recover from IndexedDB mirror if localStorage was wiped on reload
  useEffect(() => {
    if (hasLocalStorageValue()) return
    let active = true
    loadFromIdbMirror().then((restored) => {
      if (active && restored) {
        latestProgressRef.current = restored
        setProgressState(restored)
        saveProgress(restored)
      }
    })
    return () => {
      active = false
    }
  }, [])

  // Guaranteed final synchronous flush before reload / tab close
  useEffect(() => {
    const flush = () => saveProgress(latestProgressRef.current)
    window.addEventListener('beforeunload', flush)
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('beforeunload', flush)
      window.removeEventListener('pagehide', flush)
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR'
  }, [lang])

  useEffect(() => {
    const onHashChange = () => {
      setRoute((prev) => {
        const parsed = parseHash()
        return parsed.moduleId || parsed.glossaryOpen
          ? { ...parsed, originTab: prev.originTab ?? prev.tab }
          : parsed
      })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const showUndo = useCallback(
    (message: string, previousState: ProgressState) => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
      setUndoNotice({
        id: Date.now(),
        message,
        onUndo: () => setProgress(previousState),
      })
      undoTimerRef.current = window.setTimeout(() => {
        setUndoNotice(null)
      }, 6500)
    },
    [setProgress],
  )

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

  const toggleLanguage = () => {
    setProgress((prev) => ({
      ...prev,
      language: prev.language === 'pt' ? 'en' : 'pt',
    }))
  }

  const desktopNavItems: Array<{ id: Tab; label: string; icon: typeof Compass; hash: string }> = [
    { id: 'today', label: t(lang, 'navToday'), icon: Compass, hash: '#hoje' },
    { id: 'tracks', label: t(lang, 'navTracks'), icon: Map, hash: '#trilhas' },
    { id: 'focus', label: t(lang, 'navFocus'), icon: Timer, hash: '#foco' },
    { id: 'annotations', label: lang === 'pt' ? 'Anotações' : 'Notes', icon: NotebookPen, hash: '#anotacoes' },
    { id: 'achievements', label: t(lang, 'navAchievements'), icon: Award, hash: '#conquistas' },
    { id: 'profile', label: t(lang, 'navMe'), icon: User, hash: '#eu' },
  ]

  // Mobile bottom bar stays clean with 5 comfortable items (Anotações directly visible!)
  const mobileNavItems = desktopNavItems.filter((item) => item.id !== 'achievements')

  const backLabels: Record<Tab, string> = {
    today: lang === 'pt' ? 'Voltar para Hoje' : 'Back to Today',
    tracks: lang === 'pt' ? 'Voltar para Trilhas' : 'Back to Tracks',
    focus: lang === 'pt' ? 'Voltar para Foco' : 'Back to Focus',
    annotations: lang === 'pt' ? 'Voltar para Anotações' : 'Back to Notes',
    achievements: lang === 'pt' ? 'Voltar para Conquistas' : 'Back to Badges',
    profile: lang === 'pt' ? 'Voltar para Eu' : 'Back to Me',
  }

  const navigateTab = (tab: Tab) => {
    const item = desktopNavItems.find((n) => n.id === tab)
    if (item) window.location.hash = item.hash
    setRoute({ tab })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openModule = (moduleId: string) => {
    if (!MODULES_BY_ID[moduleId]) return
    const origin = route.moduleId || route.glossaryOpen ? route.originTab ?? route.tab : route.tab
    window.location.hash = `#modulo/${moduleId}`
    setRoute({ tab: origin, moduleId, originTab: origin })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openGlossary = () => {
    const origin = route.moduleId || route.glossaryOpen ? route.originTab ?? route.tab : route.tab
    window.location.hash = '#glossario'
    setRoute({ tab: origin, glossaryOpen: true, originTab: origin })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const navigateToPageKey = (pageKey: string) => {
    if (pageKey.startsWith('#modulo/')) {
      openModule(pageKey.slice('#modulo/'.length))
      return
    }
    if (pageKey === '#glossario') {
      openGlossary()
      return
    }
    if (pageKey === '#trilhas') return navigateTab('tracks')
    if (pageKey === '#foco') return navigateTab('focus')
    if (pageKey === '#anotacoes') return navigateTab('annotations')
    if (pageKey === '#conquistas') return navigateTab('achievements')
    if (pageKey === '#eu') return navigateTab('profile')
    navigateTab('today')
  }

  const closeSubView = () => {
    navigateTab(route.originTab ?? 'today')
  }

  const toggleHidePomodoro = () => {
    setProgress((prev) => ({ ...prev, hidePomodoro: !prev.hidePomodoro }))
  }

  const toggleHideStudyDock = () => {
    setProgress((prev) => ({ ...prev, hideStudyDock: !prev.hideStudyDock }))
  }

  const goFocusOrBreak = (startBreak = false) => {
    if (startBreak) {
      setProgress((prev) => (prev.hidePomodoro ? { ...prev, hidePomodoro: false } : prev))
      setPomodoroBreakSignal((n) => n + 1)
    } else {
      navigateTab('focus')
    }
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
    const snapshot = latestProgressRef.current
    const exists = snapshot.completedModules.includes(moduleId)
    const completedModules = exists
      ? snapshot.completedModules.filter((id) => id !== moduleId)
      : [...snapshot.completedModules, moduleId]

    setProgress({
      ...snapshot,
      completedModules,
      points: exists ? Math.max(0, snapshot.points - 5) : snapshot.points + 5,
      activeDates: exists ? snapshot.activeDates : touchActiveToday(snapshot.activeDates),
    })
    showUndo(
      exists
        ? lang === 'pt'
          ? `Módulo ${moduleId} voltou para pendente.`
          : `Module ${moduleId} set back to pending.`
        : lang === 'pt'
          ? `Módulo ${moduleId} marcado como feito (+5 pts).`
          : `Module ${moduleId} marked done (+5 pts).`,
      snapshot,
    )
  }

  const handleToggleSubtask = (moduleId: string, subtaskKey: string) => {
    const snapshot = latestProgressRef.current
    const list = snapshot.completedSubtasks[moduleId] ?? []
    const exists = list.includes(subtaskKey)
    const nextList = exists ? list.filter((k) => k !== subtaskKey) : [...list, subtaskKey]

    setProgress({
      ...snapshot,
      completedSubtasks: {
        ...snapshot.completedSubtasks,
        [moduleId]: nextList,
      },
      points: exists ? snapshot.points : snapshot.points + 2,
      activeDates: exists ? snapshot.activeDates : touchActiveToday(snapshot.activeDates),
    })

    if (subtaskKey === 'missao') {
      showUndo(
        exists
          ? lang === 'pt'
            ? `Missão prática de ${moduleId} desmarcada.`
            : `Practice mission for ${moduleId} unchecked.`
          : lang === 'pt'
            ? `Missão prática de ${moduleId} feita! (+2 pts)`
            : `Practice mission for ${moduleId} done! (+2 pts)`,
        snapshot,
      )
    }
  }

  const handleUpdateLearningNote = (moduleId: string, text: string) => {
    setProgress((prev) => ({
      ...prev,
      learningNotes: { ...prev.learningNotes, [moduleId]: text },
      activeDates: text.trim() ? touchActiveToday(prev.activeDates) : prev.activeDates,
    }))
  }

  const handleMarkArticleRead = (moduleId: string, articleId: string, discoveryNote?: string) => {
    setProgress((prev) => {
      const already = prev.articlesRead.includes(articleId)
      const existingNote = prev.learningNotes[moduleId] ?? ''
      const nextNote = discoveryNote
        ? existingNote.trim()
          ? `${existingNote.trim()}\n• ${discoveryNote}`
          : `• ${discoveryNote}`
        : existingNote
      return {
        ...prev,
        articlesRead: already ? prev.articlesRead : [...prev.articlesRead, articleId],
        points: already ? prev.points : prev.points + 2,
        learningNotes: discoveryNote
          ? { ...prev.learningNotes, [moduleId]: nextNote }
          : prev.learningNotes,
        activeDates: touchActiveToday(prev.activeDates),
      }
    })
  }

  const handleUpdateLab = useCallback(
    (
      moduleId: string,
      updater: (prev: LabProgressEntry) => LabProgressEntry,
      pointsDelta = 0,
    ) => {
      setProgress((prev) => {
        const current = prev.labProgress[moduleId] ?? { ...DEFAULT_LAB }
        return {
          ...prev,
          labProgress: { ...prev.labProgress, [moduleId]: updater(current) },
          points: prev.points + pointsDelta,
          activeDates: touchActiveToday(prev.activeDates),
        }
      })
    },
    [setProgress],
  )

  const handleGlossarySeen = useCallback(
    (termId: string) => {
      setProgress((prev) =>
        prev.glossarySeen.includes(termId)
          ? prev
          : { ...prev, glossarySeen: [...prev.glossarySeen, termId] },
      )
    },
    [setProgress],
  )

  const handleGlossaryLearned = useCallback(
    (termId: string) => {
      setProgress((prev) => {
        const already = prev.glossaryStatus[termId] === 'learned'
        return {
          ...prev,
          glossaryStatus: { ...prev.glossaryStatus, [termId]: 'learned' },
          glossarySeen: prev.glossarySeen.includes(termId)
            ? prev.glossarySeen
            : [...prev.glossarySeen, termId],
          points: already ? prev.points : prev.points + 1,
          activeDates: touchActiveToday(prev.activeDates),
        }
      })
    },
    [setProgress],
  )

  const handleGlossaryDoubt = useCallback(
    (termId: string) => {
      setProgress((prev) => ({
        ...prev,
        glossaryStatus: { ...prev.glossaryStatus, [termId]: 'doubt' },
        glossarySeen: prev.glossarySeen.includes(termId)
          ? prev.glossarySeen
          : [...prev.glossarySeen, termId],
      }))
    },
    [setProgress],
  )

  const handleAddCustomTerm = (entry: GlossaryEntry) => {
    setProgress((prev) => ({
      ...prev,
      customGlossary: [...prev.customGlossary, entry],
      glossarySeen: [...prev.glossarySeen, entry.id],
    }))
  }

  const handleUpdateScheduleConfig = (patch: Partial<ScheduleConfig>) => {
    setProgress((prev) => ({
      ...prev,
      scheduleConfig: { ...prev.scheduleConfig, ...patch },
    }))
  }

  const handleUpdatePomodoroPrefs = (patch: Partial<PomodoroPrefs>) => {
    setProgress((prev) => ({
      ...prev,
      pomodoroPrefs: { ...prev.pomodoroPrefs, ...patch },
    }))
  }

  const handleUpdatePomodoroRuntime = (next: PomodoroRuntime) => {
    setProgress((prev) => ({ ...prev, pomodoroRuntime: next }))
  }

  const handleUpdateAudioPrefs = (patch: Partial<FocusAudioPrefs>) => {
    setProgress((prev) => ({
      ...prev,
      focusAudioPrefs: { ...prev.focusAudioPrefs, ...patch },
    }))
  }

  // Study tools handlers (Highlights, Meanings, Page Notebook, Pen Strokes)
  const handleUpdateHighlightMeaning = (color: HighlightColorId, label: string) => {
    setProgress((prev) => ({
      ...prev,
      highlightMeanings: { ...prev.highlightMeanings, [color]: label },
    }))
  }

  const handleAddHighlight = (hl: Omit<PageHighlight, 'id' | 'createdAt'>) => {
    const newHl: PageHighlight = {
      ...hl,
      id: `hl-${Date.now()}`,
      createdAt: new Date().toISOString(),
    }
    setProgress((prev) => ({
      ...prev,
      highlights: [...prev.highlights, newHl],
      points: prev.points + 1,
      activeDates: touchActiveToday(prev.activeDates),
    }))
  }

  const handleUpdateHighlightNote = (id: string, note: string) => {
    setProgress((prev) => ({
      ...prev,
      highlights: prev.highlights.map((h) => (h.id === id ? { ...h, note } : h)),
    }))
  }

  const handleRemoveHighlight = (id: string) => {
    const snapshot = latestProgressRef.current
    setProgress({
      ...snapshot,
      highlights: snapshot.highlights.filter((h) => h.id !== id),
    })
    showUndo('Marcação removida.', snapshot)
  }

  const handleReplacePageHighlights = (pageKey: string, nextPageHighlights: PageHighlight[]) => {
    setProgress((prev) => ({
      ...prev,
      highlights: [
        ...prev.highlights.filter((h) => h.pageKey !== pageKey),
        ...nextPageHighlights,
      ],
    }))
  }

  const handleUpdatePageNotebook = (pageKey: string, pageLabel: string, content: string) => {
    setProgress((prev) => ({
      ...prev,
      pageNotes: {
        ...prev.pageNotes,
        [pageKey]: {
          pageKey,
          pageLabel,
          content,
          updatedAt: new Date().toISOString(),
        },
      },
      activeDates: content.trim() ? touchActiveToday(prev.activeDates) : prev.activeDates,
    }))
  }

  const handleUpdatePageStrokes = (pageKey: string, strokes: PenStroke[]) => {
    setProgress((prev) => ({
      ...prev,
      pageDrawings: { ...prev.pageDrawings, [pageKey]: strokes },
    }))
  }

  const handleReorganizeFromToday = () => {
    const snapshot = latestProgressRef.current
    setProgress({
      ...snapshot,
      scheduleConfig: { ...snapshot.scheduleConfig, replanAnchorDate: getTodayISO() },
    })
    showUndo(
      lang === 'pt'
        ? 'Plano reorganizado a partir de hoje.'
        : 'Schedule replanned starting today.',
      snapshot,
    )
  }

  const handlePomodoroComplete = () => {
    setProgress((prev) => ({
      ...prev,
      pomodoroCount: prev.pomodoroCount + 1,
      points: prev.points + 3,
      activeDates: touchActiveToday(prev.activeDates),
    }))
  }

  const activeModule = route.moduleId ? MODULES_BY_ID[route.moduleId] : undefined

  // Unique per-page key & readable label for the Floating Study Toolkit (Pen, Highlighter, Notebook)
  const currentPageKey = route.glossaryOpen
    ? '#glossario'
    : activeModule
      ? `#modulo/${activeModule.id}`
      : route.tab === 'tracks'
        ? '#trilhas'
        : route.tab === 'focus'
          ? '#foco'
          : route.tab === 'annotations'
            ? '#anotacoes'
            : route.tab === 'achievements'
              ? '#conquistas'
              : route.tab === 'profile'
                ? '#eu'
                : '#hoje'

  const currentPageLabel = route.glossaryOpen
    ? 'Meu glossário'
    : activeModule
      ? `Módulo ${activeModule.id} · ${activeModule.titulo}`
      : route.tab === 'tracks'
        ? 'Trilhas'
        : route.tab === 'focus'
          ? 'Área de Foco'
          : route.tab === 'annotations'
            ? 'Anotações'
            : route.tab === 'achievements'
              ? 'Conquistas'
              : route.tab === 'profile'
                ? 'Meu espaço (Eu)'
                : 'Tela Hoje'

  const isOnFocusTab = !activeModule && !route.glossaryOpen && route.tab === 'focus'
  const pageHighlights = progress.highlights.filter((h) => h.pageKey === currentPageKey)
  const pageNotebook = progress.pageNotes[currentPageKey]
  const pageStrokes = progress.pageDrawings[currentPageKey] ?? []

  return (
    <GlossaryProvider
      lang={lang}
      scopeKey={`${currentPageKey}-${lang}`}
      customEntries={progress.customGlossary}
      glossaryStatus={progress.glossaryStatus}
      onMarkSeen={handleGlossarySeen}
      onMarkLearned={handleGlossaryLearned}
      onMarkDoubt={handleGlossaryDoubt}
    >
      <div className="min-h-dvh flex flex-col md:flex-row">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 btn-primary text-sm"
        >
          {lang === 'pt' ? 'Pular para o conteúdo' : 'Skip to content'}
        </a>

        {/* Desktop & Tablet Fixed Left Sidebar */}
        <aside
          aria-label="Menu lateral"
          className="hidden md:flex md:flex-col md:w-64 lg:w-68 shrink-0 sticky top-0 h-dvh border-r p-4 justify-between"
          style={{
            backgroundColor: 'var(--sidebar-bg)',
            borderColor: 'var(--sidebar-border)',
            color: 'var(--sidebar-text)',
          }}
        >
          <div className="flex flex-col gap-5">
            <button
              type="button"
              onClick={() => navigateTab('today')}
              className="flex items-center gap-3 p-2 rounded-2xl text-left cursor-pointer hover:bg-white/10 transition-colors"
            >
              <img
                src={`${import.meta.env.BASE_URL}art/giulia-avatar.jpg`}
                alt="Avatar pixel art da Giulia"
                className="w-11 h-11 rounded-xl object-cover border-2 border-white/25 shrink-0"
              />
              <div className="min-w-0">
                <span className="font-black text-base tracking-tight block leading-tight">
                  GiuliaMap
                </span>
                <span className="meta-light text-[10px] block truncate opacity-80">
                  {t(lang, 'appSubtitle')} · {progress.points} {t(lang, 'points')}
                </span>
              </div>
            </button>

            <nav aria-label="Navegação principal" className="flex flex-col gap-1">
              {desktopNavItems.map(({ id, label, icon: Icon }) => {
                const active = !activeModule && !route.glossaryOpen && route.tab === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigateTab(id)}
                    aria-current={active ? 'page' : undefined}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-bold cursor-pointer transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--sidebar-active-bg)',
                            color: 'var(--sidebar-active-text)',
                          }
                        : { color: 'var(--sidebar-text)' }
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-2">
            {/* Show / Hide Floating Menus (Pomodoro & Study Tools) */}
            <div className="flex flex-col gap-1.5 pb-1 border-b border-white/10">
              <button
                type="button"
                onClick={toggleHidePomodoro}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  {progress.hidePomodoro ? (
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {progress.hidePomodoro
                      ? lang === 'pt'
                        ? 'Mostrar Pomodoro'
                        : 'Show Pomodoro'
                      : lang === 'pt'
                        ? 'Esconder Pomodoro'
                        : 'Hide Pomodoro'}
                  </span>
                </span>
                <Timer className="w-3.5 h-3.5 opacity-70 shrink-0" />
              </button>

              <button
                type="button"
                onClick={toggleHideStudyDock}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  {progress.hideStudyDock ? (
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {progress.hideStudyDock
                      ? lang === 'pt'
                        ? 'Mostrar Caneta/Grifos'
                        : 'Show Study Tools'
                      : lang === 'pt'
                        ? 'Esconder Caneta/Grifos'
                        : 'Hide Study Tools'}
                  </span>
                </span>
                <Pen className="w-3.5 h-3.5 opacity-70 shrink-0" />
              </button>
            </div>

            {/* 1-tap peek at persistent Spotify mini-player from ANY page */}
            {!isOnFocusTab && (
              <button
                type="button"
                onClick={() => setSpotifyMiniOpen((v) => !v)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Music className="w-3.5 h-3.5" />
                <span>{spotifyMiniOpen ? 'Esconder Spotify' : 'Player Spotify'}</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="min-h-[42px] px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors"
              >
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{isDark ? t(lang, 'lightShort') : t(lang, 'darkShort')}</span>
              </button>

              <button
                type="button"
                onClick={toggleLanguage}
                aria-label={t(lang, 'translateLabel')}
                className="min-h-[42px] px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{t(lang, 'translateBtn')}</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/95 backdrop-blur-md">
          <div className="px-3 h-15 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => navigateTab('today')}
              className="flex items-center gap-2 cursor-pointer text-left min-h-[44px] min-w-0"
            >
              <img
                src={`${import.meta.env.BASE_URL}art/giulia-avatar.jpg`}
                alt="Avatar da Giulia"
                className="w-8 h-8 rounded-xl object-cover border border-[var(--border-strong)] shrink-0"
              />
              <div className="min-w-0">
                <span className="font-black text-sm tracking-tight block leading-none truncate">
                  GiuliaMap
                </span>
                <span className="meta-light text-[9px] text-[var(--text-muted)] block truncate">
                  {progress.points} {t(lang, 'points')}
                </span>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {!isOnFocusTab && (
                <button
                  type="button"
                  onClick={() => setSpotifyMiniOpen((v) => !v)}
                  className="btn-secondary px-2 py-1.5 min-h-[38px] text-xs"
                  aria-label="Abrir mini player Spotify"
                >
                  <Music className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                  <span>Som</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleLanguage}
                aria-label={t(lang, 'translateLabel')}
                className="btn-secondary px-2 py-1.5 min-h-[38px] text-xs"
              >
                <Languages className="w-3.5 h-3.5 text-[var(--accent-slate)]" />
                <span>{lang === 'pt' ? 'EN' : 'PT'}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="btn-secondary px-2 py-1.5 min-h-[38px] text-xs"
                aria-label={isDark ? t(lang, 'lightMode') : t(lang, 'darkMode')}
              >
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{isDark ? t(lang, 'lightShort') : t(lang, 'darkShort')}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main id="main-content" className="flex-1 px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-36 md:pb-24">
          {/* Mobile 1-tap restore pills whenever a floating menu is hidden */}
          {(progress.hidePomodoro || progress.hideStudyDock) && (
            <div className="md:hidden mb-4 flex flex-wrap items-center gap-2">
              {progress.hidePomodoro && (
                <button
                  type="button"
                  onClick={toggleHidePomodoro}
                  className="btn-secondary text-xs min-h-[38px] px-3 py-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>{lang === 'pt' ? 'Mostrar Pomodoro' : 'Show Pomodoro'}</span>
                </button>
              )}
              {progress.hideStudyDock && (
                <button
                  type="button"
                  onClick={toggleHideStudyDock}
                  className="btn-secondary text-xs min-h-[38px] px-3 py-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                  <span>{lang === 'pt' ? 'Mostrar Caneta e grifos' : 'Show Study Tools'}</span>
                </button>
              )}
            </div>
          )}
          {route.glossaryOpen ? (
            <GlossaryView
              lang={lang}
              glossarySeen={progress.glossarySeen}
              glossaryStatus={progress.glossaryStatus}
              onBack={closeSubView}
              onMarkLearned={handleGlossaryLearned}
              onMarkDoubt={handleGlossaryDoubt}
              onAddCustomTerm={handleAddCustomTerm}
            />
          ) : activeModule ? (
            <ModuleDetailView
              module={activeModule}
              lang={lang}
              backLabel={backLabels[route.originTab ?? 'today']}
              progress={progress}
              isDark={isDark}
              onBack={closeSubView}
              onOpenModule={openModule}
              onGoFocus={goFocusOrBreak}
              onToggleModuleComplete={handleToggleModuleComplete}
              onToggleSubtask={handleToggleSubtask}
              onUpdateLearningNote={handleUpdateLearningNote}
              onMarkArticleRead={(articleId, note) =>
                handleMarkArticleRead(activeModule.id, articleId, note)
              }
              onUpdateLab={handleUpdateLab}
            />
          ) : route.tab === 'today' ? (
            <TodayView
              todayEntry={todayEntry}
              progress={progress}
              onOpenModule={openModule}
              onToggleModuleComplete={handleToggleModuleComplete}
              onToggleMissionDone={(id) => handleToggleSubtask(id, 'missao')}
              onGoFocus={goFocusOrBreak}
              onReorganizeFromToday={handleReorganizeFromToday}
              onDismissTip={(tipId) =>
                setProgress((prev) => ({
                  ...prev,
                  dismissedTips: prev.dismissedTips.includes(tipId)
                    ? prev.dismissedTips
                    : [...prev.dismissedTips, tipId],
                }))
              }
            />
          ) : route.tab === 'tracks' ? (
            <TracksView
              progress={progress}
              onOpenModule={openModule}
              onToggleModuleComplete={handleToggleModuleComplete}
              onOpenGlossary={openGlossary}
            />
          ) : route.tab === 'focus' ? (
            <FocusView
              lang={lang}
              currentModule={activeModule ?? todayModule}
              pomodoroCount={progress.pomodoroCount}
              audioPrefs={progress.focusAudioPrefs}
              pomodoroPrefs={progress.pomodoroPrefs}
              onUpdateAudioPrefs={handleUpdateAudioPrefs}
              onUpdatePomodoroPrefs={handleUpdatePomodoroPrefs}
              onOpenFloatingPomodoro={() => {
                setProgress((prev) => (prev.hidePomodoro ? { ...prev, hidePomodoro: false } : prev))
                setPomodoroOpenSignal((n) => n + 1)
              }}
              onOpenModule={openModule}
            />
          ) : route.tab === 'annotations' ? (
            <AnnotationsView
              lang={lang}
              progress={progress}
              onNavigateToPage={navigateToPageKey}
              onUpdateMeaning={handleUpdateHighlightMeaning}
              onUpdateHighlightNote={handleUpdateHighlightNote}
              onRemoveHighlight={handleRemoveHighlight}
              onClearPageStrokes={(pk) => handleUpdatePageStrokes(pk, [])}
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
              onToggleLanguage={toggleLanguage}
              onToggleHidePomodoro={toggleHidePomodoro}
              onToggleHideStudyDock={toggleHideStudyDock}
              onOpenGlossary={openGlossary}
              onUpdateConfig={handleUpdateScheduleConfig}
              onReorganizeFromToday={handleReorganizeFromToday}
              onOpenModule={openModule}
              onImportProgress={(next) => setProgress(next)}
              onReplayTour={() => setProgress((prev) => ({ ...prev, tourSeen: false }))}
              onGoToday={() => navigateTab('today')}
            />
          )}

          {/* PERSISTENT SPOTIFY PLAYER — NEVER unmounts across page transitions!
              On Foco tab: displayed cleanly at full width (352px).
              On other tabs: stays mounted in the exact same DOM node so audio NEVER stops! */}
          <div
            aria-label="Player contínuo do Spotify"
            className={
              isOnFocusTab
                ? 'w-full max-w-6xl mx-auto mt-6 card p-4 flex flex-col gap-2'
                : spotifyMiniOpen
                  ? 'fixed bottom-34 md:bottom-20 right-3 md:right-6 z-43 w-[min(340px,calc(100vw-24px))] card p-2.5 shadow-2xl border-[var(--border-strong)]'
                  : 'fixed bottom-0 left-0 w-[300px] h-[80px] opacity-0 pointer-events-none -z-10 overflow-hidden'
            }
          >
            <div
              className={
                !isOnFocusTab && spotifyMiniOpen
                  ? 'flex items-center justify-between px-1 pb-1.5'
                  : 'hidden'
              }
            >
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                <span>Spotify contínuo</span>
              </span>
              <button
                type="button"
                onClick={() => setSpotifyMiniOpen(false)}
                className="px-2 py-0.5 rounded-md text-xs text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Minimizar</span>
              </button>
            </div>
            <iframe
              key="persistent-spotify-iframe"
              title="Player Spotify contínuo para estudos"
              src={`https://open.spotify.com/embed/playlist/${progress.focusAudioPrefs.activePlaylistId}?utm_source=generator`}
              width="100%"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              style={{ border: 0, borderRadius: '12px', height: isOnFocusTab ? '352px' : '80px' }}
            />
          </div>
        </main>

        {/* Mobile Fixed Bottom Bar — 5 items including Anotações! */}
        <nav
          aria-label="Menu inferior"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md"
        >
          <div className="grid grid-cols-5 px-1 py-1.5 gap-0.5">
            {mobileNavItems.map(({ id, label, icon: Icon }) => {
              const active = !activeModule && !route.glossaryOpen && route.tab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigateTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer transition-colors ${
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

        {/* Floating Study Toolkit per page (Caneta, Marca-texto com significado, Caderno) */}
        <StudyToolsDock
          lang={lang}
          pageKey={currentPageKey}
          pageLabel={currentPageLabel}
          highlightMeanings={progress.highlightMeanings}
          pageHighlights={pageHighlights}
          pageNotebook={pageNotebook}
          pageStrokes={pageStrokes}
          savedPos={progress.studyDockPos}
          hidden={Boolean(progress.hideStudyDock)}
          onHide={() => setProgress((prev) => ({ ...prev, hideStudyDock: true }))}
          onSavePos={(studyDockPos) => setProgress((prev) => ({ ...prev, studyDockPos }))}
          onUpdateMeaning={handleUpdateHighlightMeaning}
          onAddHighlight={handleAddHighlight}
          onRemoveHighlight={handleRemoveHighlight}
          onReplacePageHighlights={handleReplacePageHighlights}
          onUpdatePageNotebook={handleUpdatePageNotebook}
          onUpdatePageStrokes={handleUpdatePageStrokes}
          onOpenAllAnnotations={() => navigateTab('annotations')}
        />

        {/* Global Draggable Floating Pomodoro across ALL pages */}
        <FloatingPomodoro
          lang={lang}
          currentModule={activeModule ?? todayModule}
          prefs={progress.pomodoroPrefs}
          runtime={progress.pomodoroRuntime}
          audioPrefs={progress.focusAudioPrefs}
          externalOpenSignal={pomodoroOpenSignal}
          externalStartBreakSignal={pomodoroBreakSignal}
          hidden={Boolean(progress.hidePomodoro)}
          onHide={() => setProgress((prev) => ({ ...prev, hidePomodoro: true }))}
          onUpdatePrefs={handleUpdatePomodoroPrefs}
          onUpdateRuntime={handleUpdatePomodoroRuntime}
          onCompleteFocusBlock={handlePomodoroComplete}
          onOpenFocusArea={() => navigateTab('focus')}
        />

        {/* Instant Undo toast */}
        <UndoToast notice={undoNotice} onDismiss={() => setUndoNotice(null)} />

        {/* First-visit 3-screen welcome tour */}
        <WelcomeTour
          open={!progress.tourSeen}
          onFinish={() => setProgress((prev) => ({ ...prev, tourSeen: true }))}
        />
      </div>
    </GlossaryProvider>
  )
}
