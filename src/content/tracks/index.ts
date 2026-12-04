import type { RoadmapModule, RoadmapTrack, TargetJob } from '../types'
import jobsData from '../jobs.json'
import trackA from './track-a.json'
import trackB from './track-b.json'
import tracksPlanned from './tracks-planned.json'

export const TRACKS: RoadmapTrack[] = [
  trackA as RoadmapTrack,
  trackB as RoadmapTrack,
  ...(tracksPlanned as RoadmapTrack[]),
].sort((a, b) => a.ordemPrioridade - b.ordemPrioridade)

export const ALL_MODULES: RoadmapModule[] = TRACKS.flatMap((t) => t.modules)

export const MODULES_BY_ID: Record<string, RoadmapModule> = Object.fromEntries(
  ALL_MODULES.map((m) => [m.id, m]),
)

export const JOBS: TargetJob[] = jobsData as TargetJob[]

export const JOBS_BY_ID: Record<number, TargetJob> = Object.fromEntries(
  JOBS.map((j) => [j.id, j]),
)

/**
 * Ordem pedagógica recomendada:
 * Intercala Trilha A (React+TS) e Trilha B (UI/UX) no início para resultados visuais
 * rápidos + variedade cognitiva (ideal para TDAH), inserindo pílulas transversais de
 * Soft Skills (G) e Pesquisa/Escrita (H), depois Dados (C), Backend/Cloud (D) e IA (E).
 */
export const RECOMMENDED_CORE_ORDER: string[] = [
  // Fase 1: Fundação rápida (React+TS intercalado com UI/UX + pílulas G/H)
  'A1', 'B1', 'A2', 'B2', 'G1', 'A3', 'B3', 'A4', 'B4', 'H1',
  // Fase 2: Qualidade, Pesquisa & Portfólio inicial
  'A5', 'B5', 'G2', 'A6', 'B6', 'B7', 'H2', 'A7', 'A8',
  // Fase 3: Dados, Analytics e Produto
  'C1', 'C2', 'G3', 'C3', 'C4', 'C5', 'C6', 'H3',
  // Fase 4: Backend, Cloud e DevOps
  'D1', 'D2', 'D3', 'G4', 'D4', 'D5', 'D6', 'D7',
  // Fase 5: IA Aplicada + Liderança & Autoria
  'E1', 'E2', 'E3', 'E4', 'E5', 'G5', 'H4',
]

export const OPTIONAL_ORDER: string[] = ['F1', 'F2', 'F3', 'F4', 'F5']

export const ORDER_JUSTIFICATION =
  'Começamos intercalando React + TypeScript (Trilha A) com UI/UX e Figma (Trilha B) porque juntas destravam 8 das 10 vagas do PDF, geram entregas visuais já na primeira semana (combustível de motivação para TDAH) e alternam código com design para evitar fadiga. Na sequência entram Dados & Produto (Trilha C) e Backend/Cloud/DevOps (Trilha D) — conectando interface a métricas reais e produção — e fechamos o núcleo com IA Aplicada (Trilha E), quando você já tem critério técnico e visual para governar a IA. Soft Skills (G) e Pesquisa/Escrita (H) aparecem em pílulas transversais ao longo do ano, enquanto a Trilha F (Extras) fica opcional sob demanda.'
