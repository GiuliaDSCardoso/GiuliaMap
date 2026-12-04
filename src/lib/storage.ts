import type {
  FocusAudioPrefs,
  PomodoroPrefs,
  ProgressState,
  ScheduleConfig,
} from '../content/types'
import { getTodayISO } from './scheduler'

const STORAGE_KEY = 'giuliamap:progress:v1'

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
    scheduleConfig: {
      startDate: getTodayISO(),
      weekdayHours: 2,
      weekendHours: 4,
      includeOptionalTrackF: false,
    },
  }
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultProgress()
    const parsed = JSON.parse(raw) as Partial<ProgressState>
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
      focusAudioPrefs: {
        ...defaults.focusAudioPrefs,
        ...(parsed.focusAudioPrefs ?? {}),
        savedPlaylists:
          Array.isArray(parsed.focusAudioPrefs?.savedPlaylists) &&
          parsed.focusAudioPrefs.savedPlaylists.length > 0
            ? parsed.focusAudioPrefs.savedPlaylists
            : defaults.focusAudioPrefs.savedPlaylists,
      },
      scheduleConfig: {
        ...defaults.scheduleConfig,
        ...(parsed.scheduleConfig ?? {}),
      },
    }
  } catch {
    return createDefaultProgress()
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors silently
  }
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
    version: 2,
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
  const defaults = createDefaultProgress()
  return {
    ...defaults,
    ...source,
    completedModules: Array.isArray(source.completedModules)
      ? source.completedModules.filter((x): x is string => typeof x === 'string')
      : [],
    completedSubtasks:
      source.completedSubtasks && typeof source.completedSubtasks === 'object'
        ? source.completedSubtasks
        : {},
    learningNotes:
      source.learningNotes && typeof source.learningNotes === 'object' ? source.learningNotes : {},
    activeDates: Array.isArray(source.activeDates)
      ? source.activeDates.filter((x): x is string => typeof x === 'string')
      : [],
    pomodoroPrefs: {
      ...defaults.pomodoroPrefs,
      ...(source.pomodoroPrefs as Partial<PomodoroPrefs> | undefined),
    },
    focusAudioPrefs: {
      ...defaults.focusAudioPrefs,
      ...(source.focusAudioPrefs as Partial<FocusAudioPrefs> | undefined),
    },
    scheduleConfig: {
      ...defaults.scheduleConfig,
      ...(source.scheduleConfig as Partial<ScheduleConfig> | undefined),
    },
  }
}
