import type {
  FocusAudioPrefs,
  HighlightColorId,
  PomodoroPrefs,
  ProgressState,
  ScheduleConfig,
} from '../content/types'
import { getTodayISO } from './scheduler'

const STORAGE_KEY = 'giuliamap:progress:v1'
const IDB_NAME = 'giuliamap-persistence'
const IDB_STORE = 'state'

export const DEFAULT_HIGHLIGHT_MEANINGS: Record<HighlightColorId, string> = {
  yellow: 'Atenção',
  blue: 'Pesquisar',
  pink: 'Dúvida',
  green: 'Lembrar',
  purple: 'Ideia de artigo',
}

export const DEFAULT_POMODORO_PREFS: PomodoroPrefs = {
  focusMin: 25,
  breakMin: 5,
  soundId: 'sino',
  volume: 0.7,
  autoStartNoise: false,
  corner: 'br',
}

export const DEFAULT_AUDIO_PREFS: FocusAudioPrefs = {
  favorites: ['brown', 'rain'],
  lastNoiseA: 'brown',
  lastNoiseB: null,
  volumeA: 0.45,
  volumeB: 0.35,
  savedPlaylists: [
    { id: 'sp-lofi', name: 'lofi beats (Spotify)', playlistId: '37i9dQZF1DWWQRwui0ExPn' },
    { id: 'sp-deep', name: 'Deep Focus (Spotify)', playlistId: '37i9dQZF1DWZeKCadgRdKQ' },
    { id: 'sp-cafe', name: 'lofi cafe (Spotify)', playlistId: '37i9dQZF1DX9RwfGbeGQwP' },
    { id: 'sp-brain', name: 'Brain Food (Spotify)', playlistId: '37i9dQZF1DWXLeA8Omikj7' },
  ],
  activePlaylistId: '37i9dQZF1DWWQRwui0ExPn',
}

export function createDefaultProgress(): ProgressState {
  return {
    completedModules: [],
    completedSubtasks: {},
    learningNotes: {},
    activeDates: [],
    pomodoroCount: 0,
    tourSeen: false,
    dismissedTips: [],
    language: 'pt',
    points: 0,
    glossaryStatus: {},
    glossarySeen: [],
    customGlossary: [],
    articlesRead: [],
    labProgress: {},
    pomodoroPrefs: { ...DEFAULT_POMODORO_PREFS },
    focusAudioPrefs: {
      ...DEFAULT_AUDIO_PREFS,
      favorites: [...DEFAULT_AUDIO_PREFS.favorites],
      savedPlaylists: [...DEFAULT_AUDIO_PREFS.savedPlaylists],
    },
    highlightMeanings: { ...DEFAULT_HIGHLIGHT_MEANINGS },
    highlights: [],
    pageNotes: {},
    pageDrawings: {},
    scheduleConfig: {
      startDate: getTodayISO(),
      weekdayHours: 2,
      weekendHours: 4,
      includeOptionalTrackF: false,
    },
  }
}

function hydrateState(parsed: Partial<ProgressState>): ProgressState {
  const defaults = createDefaultProgress()
  return {
    completedModules: Array.isArray(parsed.completedModules) ? parsed.completedModules : [],
    completedSubtasks:
      parsed.completedSubtasks && typeof parsed.completedSubtasks === 'object'
        ? parsed.completedSubtasks
        : {},
    learningNotes:
      parsed.learningNotes && typeof parsed.learningNotes === 'object' ? parsed.learningNotes : {},
    activeDates: Array.isArray(parsed.activeDates) ? parsed.activeDates : [],
    pomodoroCount: typeof parsed.pomodoroCount === 'number' ? parsed.pomodoroCount : 0,
    tourSeen: Boolean(parsed.tourSeen),
    dismissedTips: Array.isArray(parsed.dismissedTips) ? parsed.dismissedTips : [],
    language: parsed.language === 'en' ? 'en' : 'pt',
    points: typeof parsed.points === 'number' ? parsed.points : 0,
    glossaryStatus:
      parsed.glossaryStatus && typeof parsed.glossaryStatus === 'object'
        ? parsed.glossaryStatus
        : {},
    glossarySeen: Array.isArray(parsed.glossarySeen) ? parsed.glossarySeen : [],
    customGlossary: Array.isArray(parsed.customGlossary) ? parsed.customGlossary : [],
    articlesRead: Array.isArray(parsed.articlesRead) ? parsed.articlesRead : [],
    labProgress:
      parsed.labProgress && typeof parsed.labProgress === 'object' ? parsed.labProgress : {},
    pomodoroPrefs: {
      ...defaults.pomodoroPrefs,
      ...(parsed.pomodoroPrefs ?? {}),
    },
    pomodoroRuntime: parsed.pomodoroRuntime,
    focusAudioPrefs: {
      ...defaults.focusAudioPrefs,
      ...(parsed.focusAudioPrefs ?? {}),
      savedPlaylists:
        Array.isArray(parsed.focusAudioPrefs?.savedPlaylists) &&
        parsed.focusAudioPrefs.savedPlaylists.length > 0
          ? parsed.focusAudioPrefs.savedPlaylists
          : defaults.focusAudioPrefs.savedPlaylists,
    },
    highlightMeanings: {
      ...defaults.highlightMeanings,
      ...(parsed.highlightMeanings ?? {}),
    },
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
    pageNotes: parsed.pageNotes && typeof parsed.pageNotes === 'object' ? parsed.pageNotes : {},
    pageDrawings:
      parsed.pageDrawings && typeof parsed.pageDrawings === 'object' ? parsed.pageDrawings : {},
    studyDockPos: parsed.studyDockPos,
    hidePomodoro: Boolean(parsed.hidePomodoro),
    hideStudyDock: Boolean(parsed.hideStudyDock),
    scheduleConfig: {
      ...defaults.scheduleConfig,
      ...(parsed.scheduleConfig ?? {}),
    },
  }
}

export function loadProgress(): ProgressState {
  // Try localStorage first, then sessionStorage mirror
  for (const store of [
    () => localStorage.getItem(STORAGE_KEY),
    () => sessionStorage.getItem(STORAGE_KEY),
  ]) {
    try {
      const raw = store()
      if (raw) {
        return hydrateState(JSON.parse(raw) as Partial<ProgressState>)
      }
    } catch {
      // Try next storage backend
    }
  }
  return createDefaultProgress()
}

function writeIdbMirror(serialized: string): void {
  try {
    if (typeof indexedDB === 'undefined') return
    const req = indexedDB.open(IDB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) {
        req.result.createObjectStore(IDB_STORE)
      }
    }
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction(IDB_STORE, 'readwrite')
        tx.objectStore(IDB_STORE).put(serialized, STORAGE_KEY)
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }
}

export function loadFromIdbMirror(): Promise<ProgressState | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null)
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE)
        }
      }
      req.onerror = () => resolve(null)
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction(IDB_STORE, 'readonly')
          const getReq = tx.objectStore(IDB_STORE).get(STORAGE_KEY)
          getReq.onsuccess = () => {
            if (typeof getReq.result === 'string') {
              try {
                resolve(hydrateState(JSON.parse(getReq.result) as Partial<ProgressState>))
                return
              } catch {
                // ignore
              }
            }
            resolve(null)
          }
          getReq.onerror = () => resolve(null)
        } catch {
          resolve(null)
        }
      }
    } catch {
      resolve(null)
    }
  })
}

export function hasLocalStorageValue(): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY))
  } catch {
    return false
  }
}

export function saveProgress(state: ProgressState): boolean {
  const serialized = JSON.stringify(state)
  let ok = false
  try {
    localStorage.setItem(STORAGE_KEY, serialized)
    ok = true
  } catch {
    // fallback below
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, serialized)
  } catch {
    // ignore
  }
  writeIdbMirror(serialized)
  return ok
}

export function touchActiveToday(dates: string[]): string[] {
  const today = getTodayISO()
  if (dates.includes(today)) return dates
  return [...dates, today].sort()
}

export function getGentleActivityStats(activeDates: string[]): {
  daysLast7: number
  totalActiveDays: number
} {
  const today = new Date()
  const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6)
  let daysLast7 = 0
  for (const iso of activeDates) {
    const [y, m, d] = iso.split('-').map(Number)
    const dt = new Date(y, m - 1, d)
    if (dt >= cutoff) daysLast7++
  }
  return { daysLast7, totalActiveDays: activeDates.length }
}

export function exportProgressJSON(state: ProgressState): void {
  const payload = {
    app: 'GiuliaMap',
    version: 3,
    exportedAt: new Date().toISOString(),
    data: state,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `giuliamap-backup-${getTodayISO()}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function parseImportedProgress(jsonText: string): ProgressState {
  const parsed = JSON.parse(jsonText) as { data?: Partial<ProgressState> } & Partial<ProgressState>
  const source = parsed.data ?? parsed
  if (!source || typeof source !== 'object') {
    throw new Error('Arquivo JSON inválido.')
  }
  return hydrateState({
    ...source,
    scheduleConfig: source.scheduleConfig as ScheduleConfig | undefined,
  })
}
