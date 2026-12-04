export type TrackId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'

export interface MaterialCurado {
  titulo: string
  tipo: 'doc' | 'artigo' | 'video' | 'guia'
  idioma: 'PT' | 'EN'
  tempoMin: number
  oQueVoceGanha: string
  url?: string
  verificadoEm?: string
  verificarLink?: boolean
  termoBusca?: string
}

export interface PerguntaRapida {
  pergunta: string
  dicaResposta: string
}

export interface MiniProjeto {
  titulo: string
  objetivo: string
  criteriosPronto: string[]
}

export interface MissaoPratica {
  tempoMin: number
  passo: string
  microPasso5Min: string
}

export interface MapaMental {
  mermaid: string
  resumoAcessivel: string[]
}

export interface TesteRapido {
  perguntas: PerguntaRapida[]
  desafioPratico: string
}

export interface RoadmapModule {
  id: string
  trackId: TrackId
  ordemNaTrilha: number
  titulo: string
  duracaoDias: number
  prerequisitos: string[]
  vagas: number[]
  statusConteudo: 'completo' | 'planejado_etapa2'
  porQueCurto: string
  porQue: string
  missaoPratica: MissaoPratica
  aprendaFazendo: MiniProjeto
  materiais: MaterialCurado[]
  mapaMental: MapaMental
  testeRapido: TesteRapido
  entregavelPortfolio: string
}

export interface RoadmapTrack {
  id: TrackId
  titulo: string
  subtitulo: string
  corToken: 'primary' | 'sage' | 'slate' | 'ochre'
  opcional?: boolean
  ordemPrioridade: number
  vagasPrincipais: number[]
  modules: RoadmapModule[]
}

export interface TargetJob {
  id: number
  titulo: string
  empresa: string
  modelo: string
  foco: string
  lacunasHard: string[]
  lacunasSoft: string[]
  modulosChave: string[]
}

export interface ScheduleConfig {
  startDate: string // YYYY-MM-DD
  weekdayHours: number // default 2
  weekendHours: number // default 4
  includeOptionalTrackF: boolean
  replanAnchorDate?: string // YYYY-MM-DD
}

export interface ProgressState {
  completedModules: string[]
  completedSubtasks: Record<string, string[]>
  learningNotes: Record<string, string>
  activeDates: string[]
  pomodoroCount: number
  tourSeen: boolean
  dismissedTips: string[]
  scheduleConfig: ScheduleConfig
}
