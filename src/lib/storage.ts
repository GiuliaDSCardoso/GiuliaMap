import type { ProgressState, ScheduleConfig } from '../content/types'
import { getTodayISO } from './scheduler'

const STORAGE_KEY = 'giuliamap:progress:v1'

export function createDefaultProgress(): ProgressState {
  return {
    completedModules: [],
    completedSubtasks: {},
    learningNotes: {},
    activeDates: [],
    pomodoroCount: 0,
    tourSeen: false,
    dismissedTips: [],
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
    version: 1,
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
    pomodoroCount: typeof source.pomodoroCount === 'number' ? source.pomodoroCount : 0,
    tourSeen: typeof source.tourSeen === 'boolean' ? source.tourSeen : true,
    dismissedTips: Array.isArray(source.dismissedTips) ? source.dismissedTips : [],
    scheduleConfig: {
      ...defaults.scheduleConfig,
      ...(source.scheduleConfig as Partial<ScheduleConfig> | undefined),
    },
  }
}
