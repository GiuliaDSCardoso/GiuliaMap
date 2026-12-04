import { MODULES_BY_ID, OPTIONAL_ORDER, RECOMMENDED_CORE_ORDER } from '../content/tracks'
import type { RoadmapModule, ScheduleConfig } from '../content/types'

export interface DayTask {
  kind: 'study' | 'review' | 'recovery' | 'journal'
  moduleId?: string
  titulo: string
  detalhe: string
  porQueLinha: string
  tempoMin: number
  blocosSugeridos: string
  dayPart?: { current: number; total: number }
  reviewOffsetDays?: number
}

export interface ScheduledDay {
  date: string // YYYY-MM-DD
  weekNumber: number // 1..52
  dayOfWeek: number // 0 Sun .. 6 Sat
  isWeekend: boolean
  isRecoveryWeek: boolean
  mainTask: DayTask
  optionalTask?: DayTask
}

export interface MonthBucket {
  monthKey: string // YYYY-MM
  label: string
  moduleIds: string[]
  studyDays: number
  recoveryDays: number
}

export function getTodayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d + days)
  const yy = dt.getFullYear()
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatDateBR(iso: string): string {
  const dt = parseISODate(iso)
  return dt.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })
}

export function formatFocusBlocks(totalMin: number): string {
  if (totalMin <= 30) return `1 bloco de ${totalMin} min`
  if (totalMin <= 60) return `2 blocos de ${Math.round(totalMin / 2)} min (pausa 5 min)`
  if (totalMin <= 120) return `3 blocos de 35–40 min (pausas de 10 min)`
  return `4 blocos de 40–45 min (pausa longa no meio)`
}

/**
 * Generates a realistic 12-month (365-day) schedule tailored for ADHD:
 * - Max 1–2 new modules per week
 * - Short focus blocks (25–45 min) calculated from weekdayHours / weekendHours
 * - Spaced repetition reviews on D+1, D+3, D+7, D+21 after finishing a module
 * - Every 5th week is a gentle Recovery & Consolidation week
 * - Zero-guilt replanning: if replanAnchorDate is set, uncompleted modules flow cleanly from that date
 */
export function buildYearSchedule(
  config: ScheduleConfig,
  completedModules: string[],
): ScheduledDay[] {
  const anchor = config.replanAnchorDate || config.startDate || getTodayISO()
  const completedSet = new Set(completedModules)

  const orderedIds = [
    ...RECOMMENDED_CORE_ORDER,
    ...(config.includeOptionalTrackF ? OPTIONAL_ORDER : []),
  ]

  // Only queue modules that still need study if replanning from anchor;
  // otherwise keep the full sequence so the user can see their full 12-month map
  const moduleQueueIds = config.replanAnchorDate
    ? orderedIds.filter((id) => !completedSet.has(id))
    : orderedIds

  // Expand each module into its study day slices (adjusted slightly by hours/day)
  interface QueueSlice {
    module: RoadmapModule
    part: number
    totalParts: number
  }

  const hoursFactor = Math.max(0.5, Math.min(2, config.weekdayHours / 2))
  const slices: QueueSlice[] = []

  for (const id of moduleQueueIds) {
    const mod = MODULES_BY_ID[id]
    if (!mod) continue
    // If the user studies fewer hours/day, split into an extra calm day; if more, keep minimum 1 day
    const adjustedDays = Math.max(1, Math.round(mod.duracaoDias / hoursFactor))
    for (let part = 1; part <= adjustedDays; part++) {
      slices.push({ module: mod, part, totalParts: adjustedDays })
    }
  }

  // Track scheduled spaced reviews: date -> array of { moduleId, offset }
  const reviewMap = new Map<string, Array<{ module: RoadmapModule; offset: number }>>()
  const scheduleReview = (dateIso: string, module: RoadmapModule, offset: number) => {
    const existing = reviewMap.get(dateIso) ?? []
    existing.push({ module, offset })
    reviewMap.set(dateIso, existing)
  }

  const days: ScheduledDay[] = []
  let sliceIdx = 0
  let currentWeekModules = new Set<string>()
  let lastWeekNumber = 0

  for (let i = 0; i < 365; i++) {
    const date = addDaysISO(anchor, i)
    const dt = parseISODate(date)
    const dayOfWeek = dt.getDay() // 0 Sun, 6 Sat
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
    const weekNumber = Math.floor(i / 7) + 1
    const isRecoveryWeek = weekNumber % 5 === 0

    if (weekNumber !== lastWeekNumber) {
      currentWeekModules = new Set<string>()
      lastWeekNumber = weekNumber
    }

    const availableMin = Math.round((isWeekend ? config.weekendHours : config.weekdayHours) * 60)
    // Reserve Sunday for lighter consolidation/review or rest
    const isLightSunday = dayOfWeek === 0
    const dueReviews = reviewMap.get(date) ?? []

    let mainTask: DayTask
    let optionalTask: DayTask | undefined

    if (isRecoveryWeek) {
      const reviewPick = dueReviews[0]
      mainTask = reviewPick
        ? {
            kind: 'review',
            moduleId: reviewPick.module.id,
            titulo: `Semana de respiro · Revisão D+${reviewPick.offset}: ${reviewPick.module.id}`,
            detalhe: `Releia seu mapa mental e responda 2 perguntas do teste rápido de "${reviewPick.module.titulo}".`,
            porQueLinha: 'Consolidar sem pressa fixa a memória de longo prazo e evita burnout.',
            tempoMin: Math.min(35, availableMin),
            blocosSugeridos: '1 bloco leve de 25–35 min',
            reviewOffsetDays: reviewPick.offset,
          }
        : {
            kind: 'recovery',
            titulo: 'Semana de folga e consolidação',
            detalhe:
              'Sem módulo novo esta semana. Descanse, finalize um mini-projeto pendente ou transforme 1 registro de aprendizado em rascunho de artigo.',
            porQueLinha: 'Pausas planejadas a cada 4–5 semanas mantêm a constância ao longo de 12 meses.',
            tempoMin: 30,
            blocosSugeridos: 'Opcional · 1 bloco livre de 25–30 min',
          }
    } else if (isLightSunday) {
      const reviewPick = dueReviews[0]
      mainTask = reviewPick
        ? {
            kind: 'review',
            moduleId: reviewPick.module.id,
            titulo: `Revisão espaçada (D+${reviewPick.offset}): ${reviewPick.module.id} — ${reviewPick.module.titulo}`,
            detalhe: 'Refaça 2 perguntas de "explique por quê" em voz alta e confira seu registro de aprendizado.',
            porQueLinha: 'Revisar nos dias 1, 3, 7 e 21 multiplica retenção com esforço mínimo.',
            tempoMin: 25,
            blocosSugeridos: '1 bloco curto de 25 min',
            reviewOffsetDays: reviewPick.offset,
          }
        : {
            kind: 'recovery',
            titulo: 'Domingo leve — revisão ou descanso',
            detalhe: 'Sem pressão hoje. Se tiver energia, releia seu último registro de aprendizado ou descanse a mente.',
            porQueLinha: 'Descanso faz parte do plano para manter consistência sem culpa.',
            tempoMin: 20,
            blocosSugeridos: 'Opcional · 20 min ou folga total',
          }
    } else if (sliceIdx < slices.length) {
      const nextSlice = slices[sliceIdx]
      const wouldExceedWeeklyCap =
        !currentWeekModules.has(nextSlice.module.id) && currentWeekModules.size >= 2

      if (wouldExceedWeeklyCap) {
        const reviewPick = dueReviews[0]
        mainTask = reviewPick
          ? {
              kind: 'review',
              moduleId: reviewPick.module.id,
              titulo: `Revisão espaçada (D+${reviewPick.offset}): ${reviewPick.module.id}`,
              detalhe: `Revise o mapa mental e o entregável de "${reviewPick.module.titulo}".`,
              porQueLinha: 'Máximo de 2 módulos novos por semana protege seu foco e evita sobrecarga.',
              tempoMin: Math.min(45, availableMin),
              blocosSugeridos: '1 bloco de 30–40 min',
              reviewOffsetDays: reviewPick.offset,
            }
          : {
              kind: 'journal',
              titulo: 'Polimento do mini-projeto da semana',
              detalhe: 'Dedique o bloco de hoje para concluir o entregável de portfólio e escrever seu "o que descobri e por quê".',
              porQueLinha: 'Publicar e explicar o que aprendeu transforma estudo em prova de portfólio.',
              tempoMin: Math.min(60, availableMin),
              blocosSugeridos: formatFocusBlocks(Math.min(60, availableMin)),
            }
      } else {
        sliceIdx++
        currentWeekModules.add(nextSlice.module.id)

        const isFirstDay = nextSlice.part === 1
        const isLastDay = nextSlice.part === nextSlice.totalParts
        const stageHint = isFirstDay
          ? `Comece pela Missão Prática (${nextSlice.module.missaoPratica.tempoMin} min) e dê o pontapé no mini-projeto.`
          : isLastDay
            ? 'Finalize os critérios de pronto do mini-projeto, faça o Teste Rápido e escreva seu Registro de Aprendizado.'
            : 'Avance no mini-projeto "Aprenda Fazendo" consultando o material curado só quando travar.'

        const studyMin = Math.min(isWeekend ? Math.max(90, Math.round(availableMin * 0.75)) : availableMin, 150)

        mainTask = {
          kind: 'study',
          moduleId: nextSlice.module.id,
          titulo: `${nextSlice.module.id}: ${nextSlice.module.titulo}`,
          detalhe: stageHint,
          porQueLinha: nextSlice.module.porQueCurto,
          tempoMin: studyMin,
          blocosSugeridos: formatFocusBlocks(studyMin),
          dayPart: { current: nextSlice.part, total: nextSlice.totalParts },
        }

        // Schedule spaced repetition reviews (D+1, D+3, D+7, D+21) upon module completion day
        if (isLastDay) {
          for (const offset of [1, 3, 7, 21]) {
            scheduleReview(addDaysISO(date, offset), nextSlice.module, offset)
          }
        }

        // Add 1 optional task (either a due spaced review or a 15-min journal/English micro-habit)
        if (dueReviews.length > 0) {
          const rev = dueReviews[0]
          optionalTask = {
            kind: 'review',
            moduleId: rev.module.id,
            titulo: `Revisão rápida D+${rev.offset}: ${rev.module.id}`,
            detalhe: `Responda 2 perguntas do Teste Rápido de "${rev.module.titulo}".`,
            porQueLinha: 'Revisão espaçada garante que o tema não evapore em 1 semana.',
            tempoMin: 15,
            blocosSugeridos: '15 min (opcional)',
            reviewOffsetDays: rev.offset,
          }
        } else {
          optionalTask = {
            kind: 'journal',
            moduleId: nextSlice.module.id,
            titulo: 'Registro de aprendizado (3 linhas)',
            detalhe: 'Escreva em 3 frases o que você descobriu hoje e por que escolheu essa abordagem.',
            porQueLinha: 'Cada anotação vira matéria-prima direta para seus artigos técnicos.',
            tempoMin: 10,
            blocosSugeridos: '10 min (opcional)',
          }
        }
      }
    } else {
      mainTask = {
        kind: 'journal',
        titulo: 'Ciclo de Portfólio, Artigos e Candidaturas',
        detalhe: 'Todos os módulos planejados entraram no calendário! Use este bloco para aprofundar um projeto, revisar inglês ou ativar módulos extras da Trilha F.',
        porQueLinha: 'Prática contínua e escrita pública te colocam à frente na busca pelas vagas-alvo.',
        tempoMin: 60,
        blocosSugeridos: formatFocusBlocks(60),
      }
    }

    days.push({
      date,
      weekNumber,
      dayOfWeek,
      isWeekend,
      isRecoveryWeek,
      mainTask,
      optionalTask,
    })
  }

  return days
}

export function getTodayScheduledDay(schedule: ScheduledDay[]): ScheduledDay {
  const today = getTodayISO()
  return schedule.find((d) => d.date === today) ?? schedule[0]
}

export function summarizeByMonth(schedule: ScheduledDay[]): MonthBucket[] {
  const buckets = new Map<string, MonthBucket>()
  for (const day of schedule) {
    const monthKey = day.date.slice(0, 7)
    let bucket = buckets.get(monthKey)
    if (!bucket) {
      const dt = parseISODate(`${monthKey}-01`)
      const label = dt.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
      bucket = { monthKey, label, moduleIds: [], studyDays: 0, recoveryDays: 0 }
      buckets.set(monthKey, bucket)
    }
    if (day.mainTask.kind === 'study' && day.mainTask.moduleId) {
      bucket.studyDays++
      if (!bucket.moduleIds.includes(day.mainTask.moduleId)) {
        bucket.moduleIds.push(day.mainTask.moduleId)
      }
    } else if (day.isRecoveryWeek) {
      bucket.recoveryDays++
    }
  }
  return Array.from(buckets.values()).slice(0, 12)
}
