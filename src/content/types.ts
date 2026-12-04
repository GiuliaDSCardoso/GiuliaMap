export type TrackId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'
export type AppLang = 'pt' | 'en'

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
  startDate: string
  weekdayHours: number
  weekendHours: number
  includeOptionalTrackF: boolean
  replanAnchorDate?: string
}

export interface GlossaryLocalized {
  oQueE: string
  exemplo: string
  porQueImporta: string
  saberMais: string
}

export interface GlossaryEntry {
  id: string
  termo: string
  apelidos: string[]
  trilha: TrackId
  pt: GlossaryLocalized
  en: GlossaryLocalized
  linkVerificado?: string
}

export interface UsefulWord {
  word: string
  meaningPt: string
}

export interface CuratedArticle {
  id: string
  moduleId: string
  titulo: string
  fonte: string
  ano: number
  tempoMin: number
  nivel: 'facil' | 'medio' | 'dificil'
  comecePorEste?: boolean
  url?: string
  verificadoEm?: string
  verificarLink?: boolean
  termoBusca?: string
  porQueLerPt: string
  porQueLerEn: string
  pontosPt: string[]
  pontosEn: string[]
  palavrasUteis: UsefulWord[]
}

export interface LabProgressEntry {
  demoExplored?: boolean
  editorAttempts: number
  editorSolved: boolean
  editorFirstTry?: boolean
  editorCode?: string
  reflection?: string
  savedToPortfolio?: boolean
  quizSolvedIds: string[]
  quizWrongIds: string[]
  nextReviewDate?: string
}

export interface SavedSpotifyPlaylist {
  id: string
  name: string
  playlistId: string
}

export interface PomodoroPrefs {
  focusMin: number
  breakMin: number
  soundId: 'sino' | 'acorde' | 'harpa' | 'gota' | 'marimba'
  volume: number
  autoStartNoise: boolean
  corner: 'br' | 'bl' | 'tr' | 'tl'
  customPos?: { x: number; y: number }
}

export interface FocusAudioPrefs {
  favorites: string[]
  lastNoiseA: string | null
  lastNoiseB: string | null
  volumeA: number
  volumeB: number
  savedPlaylists: SavedSpotifyPlaylist[]
  activePlaylistId: string
}

export type HighlightColorId = 'yellow' | 'blue' | 'pink' | 'green' | 'purple'

export interface PageHighlight {
  id: string
  pageKey: string
  pageLabel: string
  text: string
  color: HighlightColorId
  note?: string
  createdAt: string
}

export interface PageNotebookEntry {
  pageKey: string
  pageLabel: string
  content: string
  updatedAt: string
}

export interface PenStroke {
  id: string
  color: string
  width: number
  points: Array<[number, number]>
}

export interface PomodoroRuntime {
  mode: 'focus' | 'break'
  running: boolean
  endAt: number | null
  remainingMs: number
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
  language: AppLang
  points: number
  glossaryStatus: Record<string, 'learned' | 'doubt'>
  glossarySeen: string[]
  customGlossary: GlossaryEntry[]
  articlesRead: string[]
  labProgress: Record<string, LabProgressEntry>
  pomodoroPrefs: PomodoroPrefs
  pomodoroRuntime?: PomodoroRuntime
  focusAudioPrefs: FocusAudioPrefs
  highlightMeanings: Record<HighlightColorId, string>
  highlights: PageHighlight[]
  pageNotes: Record<string, PageNotebookEntry>
  pageDrawings: Record<string, PenStroke[]>
  studyDockPos?: { x: number; y: number }
  hidePomodoro?: boolean
  hideStudyDock?: boolean
}
