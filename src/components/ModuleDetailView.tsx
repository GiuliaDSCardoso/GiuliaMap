import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  HeartHandshake,
  HelpCircle,
  PenLine,
  Search,
  Sparkles,
  Timer,
} from 'lucide-react'
import { useState } from 'react'
import {
  JOBS_BY_ID,
  MODULES_BY_ID,
  OPTIONAL_ORDER,
  RECOMMENDED_CORE_ORDER,
  TRACKS,
} from '../content/tracks'
import type { ProgressState, RoadmapModule } from '../content/types'
import { MermaidDiagram } from './MermaidDiagram'
import { NextStepBanner } from './NextStepBanner'

interface ModuleDetailViewProps {
  module: RoadmapModule
  backLabel: string
  progress: ProgressState
  isDark: boolean
  onBack: () => void
  onOpenModule: (moduleId: string) => void
  onGoFocus: (startBreak?: boolean) => void
  onToggleModuleComplete: (moduleId: string) => void
  onToggleSubtask: (moduleId: string, subtaskKey: string) => void
  onUpdateLearningNote: (moduleId: string, text: string) => void
}

export function ModuleDetailView({
  module,
  backLabel,
  progress,
  isDark,
  onBack,
  onOpenModule,
  onGoFocus,
  onToggleModuleComplete,
  onToggleSubtask,
  onUpdateLearningNote,
}: ModuleDetailViewProps) {
  const [showMicroStep, setShowMicroStep] = useState(false)
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({})
  const [justCompleted, setJustCompleted] = useState(false)

  const isDone = progress.completedModules.includes(module.id)
  const subtasks = progress.completedSubtasks[module.id] ?? []
  const isSubtaskDone = (key: string) => subtasks.includes(key)
  const note = progress.learningNotes[module.id] ?? ''

  const track = TRACKS.find((t) => t.id === module.trackId)
  const trackTotal = track?.modules.length ?? 1
  const nextInTrack = track?.modules.find((m) => m.ordemNaTrilha === module.ordemNaTrilha + 1)

  const fullOrder = [...RECOMMENDED_CORE_ORDER, ...OPTIONAL_ORDER]
  const currentIdx = fullOrder.indexOf(module.id)
  const prevId = currentIdx > 0 ? fullOrder[currentIdx - 1] : undefined
  const nextId =
    currentIdx >= 0 && currentIdx < fullOrder.length - 1 ? fullOrder[currentIdx + 1] : undefined
  const nextModule = nextId ? MODULES_BY_ID[nextId] : undefined

  const handleCompleteClick = () => {
    const wasDone = isDone
    onToggleModuleComplete(module.id)
    setJustCompleted(!wasDone)
  }

  return (
    <article className="max-w-3xl mx-auto flex flex-col gap-6 pb-8">
      {/* Always-visible Back + Position bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="btn-secondary text-sm">
          <ArrowLeft className="w-4 h-4" />
          <span>{backLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => onGoFocus(false)}
          className="btn-secondary text-sm"
        >
          <Timer className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>Iniciar Pomodoro</span>
        </button>
      </div>

      {/* Header showing EXACTLY where you are & what's next */}
      <header className="card p-5 sm:p-6 flex flex-col gap-3">
        <p className="font-mono text-xs font-semibold text-[var(--accent-primary)]">
          Trilha {module.trackId} · Módulo {module.ordemNaTrilha} de {trackTotal}
          {nextInTrack
            ? ` · próximo: ${nextInTrack.id} (${nextInTrack.titulo.slice(0, 30)}…)`
            : ' · último módulo da trilha'}
        </p>

        <h1 className="text-2xl sm:text-3xl font-bold">{module.titulo}</h1>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--bg-subtle)]">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {module.duracaoDias} {module.duracaoDias === 1 ? 'dia' : 'dias'}
            </span>
          </span>

          {module.prerequisitos.length > 0 && (
            <span className="px-2.5 py-1 rounded-md bg-[var(--bg-subtle)]">
              Antes deste:{' '}
              {module.prerequisitos.map((pre, i) => (
                <span key={pre}>
                  {i > 0 && ', '}
                  <button
                    type="button"
                    onClick={() => onOpenModule(pre)}
                    className="underline font-bold hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    {pre}
                  </button>
                </span>
              ))}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs text-[var(--text-muted)] mr-1">Destrava vagas:</span>
          {module.vagas.map((vId) => (
            <span
              key={vId}
              className="font-mono text-xs px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
              title={JOBS_BY_ID[vId]?.titulo}
            >
              V{vId} · {JOBS_BY_ID[vId]?.empresa.split(' ')[0]}
            </span>
          ))}
        </div>

        {module.statusConteudo === 'planejado_etapa2' && (
          <div className="rounded-xl p-3.5 bg-[var(--accent-ochre-soft)] text-[var(--accent-ochre)] text-xs sm:text-sm">
            Este módulo terá materiais completos, mini-projeto detalhado e teste expandido na{' '}
            <strong>Etapa 2</strong>. Você já pode fazer a missão prática e salvar suas anotações!
          </div>
        )}
      </header>

      {/* Post-completion guidance banner */}
      {justCompleted && isDone && (
        <NextStepBanner
          completedLabel={`o módulo ${module.id}`}
          nextModuleId={nextModule?.id}
          nextModuleTitle={nextModule?.titulo}
          onGoNext={nextModule ? () => onOpenModule(nextModule.id) : undefined}
          onTakeBreak={() => onGoFocus(true)}
          onUndo={() => {
            onToggleModuleComplete(module.id)
            setJustCompleted(false)
          }}
        />
      )}

      {/* 1. POR QUÊ? */}
      <section className="card p-5 sm:p-6 flex flex-col gap-2.5" aria-labelledby="sec-porque">
        <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-primary)]">
          01 · Por quê?
        </span>
        <h2 id="sec-porque" className="text-lg sm:text-xl font-bold">
          Por que isso existe e quando escolher (ou não)
        </h2>
        <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed max-w-[68ch]">
          {module.porQue}
        </p>
      </section>

      {/* 2. MISSÃO PRÁTICA */}
      <section
        className="card p-5 sm:p-6 flex flex-col gap-4 border-l-4 border-l-[var(--accent-primary)]"
        aria-labelledby="sec-missao"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-primary)]">
              02 · Missão prática (até {module.missaoPratica.tempoMin} min)
            </span>
            <h2 id="sec-missao" className="text-lg sm:text-xl font-bold mt-0.5">
              Faça funcionar antes de qualquer teoria
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onToggleSubtask(module.id, 'missao')}
            className={isSubtaskDone('missao') ? 'btn-sage text-xs sm:text-sm' : 'btn-secondary text-xs sm:text-sm'}
            aria-pressed={isSubtaskDone('missao')}
          >
            {isSubtaskDone('missao') ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Circle className="w-4 h-4 text-[var(--text-muted)]" />
            )}
            <span>{isSubtaskDone('missao') ? 'Missão feita' : 'Marcar como feita'}</span>
          </button>
        </div>

        <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
          {module.missaoPratica.passo}
        </p>

        <div>
          <button
            type="button"
            onClick={() => setShowMicroStep((v) => !v)}
            className="btn-secondary text-xs sm:text-sm"
            aria-expanded={showMicroStep}
          >
            <HeartHandshake className="w-4 h-4 text-[var(--accent-ochre)]" />
            <span>
              {showMicroStep ? 'Esconder passo de 5 min' : 'Estou travada(o) — ver passo de 5 min'}
            </span>
          </button>

          {showMicroStep && (
            <div className="mt-3 rounded-xl p-4 bg-[var(--accent-ochre-soft)] border border-[var(--accent-ochre)]/30 text-sm text-[var(--text-primary)]">
              <strong className="font-mono text-xs uppercase text-[var(--accent-ochre)] block mb-1">
                Versão de 5 minutos
              </strong>
              {module.missaoPratica.microPasso5Min}
            </div>
          )}
        </div>
      </section>

      {/* 3. APRENDA FAZENDO */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4" aria-labelledby="sec-projeto">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-sage)]">
            03 · Aprenda fazendo
          </span>
          <h2 id="sec-projeto" className="text-lg sm:text-xl font-bold mt-0.5">
            {module.aprendaFazendo.titulo}
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-1.5">
            {module.aprendaFazendo.objetivo}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Critérios de pronto (salva sozinho ao marcar)
          </p>
          {module.aprendaFazendo.criteriosPronto.map((crit, idx) => {
            const key = `criterio-${idx}`
            const checked = isSubtaskDone(key)
            return (
              <label
                key={key}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  checked
                    ? 'bg-[var(--accent-sage-soft)]/50 border-[var(--accent-sage)]/35'
                    : 'bg-[var(--bg-subtle)]/60 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleSubtask(module.id, key)}
                  className="mt-1 w-4 h-4 accent-[var(--accent-sage)] shrink-0"
                />
                <span
                  className={`text-sm ${checked ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}
                >
                  {crit}
                </span>
              </label>
            )
          })}
        </div>
      </section>

      {/* 4. MATERIAL CURADO */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4" aria-labelledby="sec-materiais">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-slate)]">
            04 · Material curado (PT-BR & EN)
          </span>
          <h2 id="sec-materiais" className="text-lg sm:text-xl font-bold mt-0.5">
            Consulte só quando precisar durante a prática
          </h2>
        </div>

        {module.materiais.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] card-subtle p-4">
            Links verificados deste módulo serão liberados na Etapa 2.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {module.materiais.map((mat, idx) => {
              const href = mat.url
                ? mat.url
                : mat.termoBusca
                  ? `https://www.youtube.com/results?search_query=${encodeURIComponent(mat.termoBusca)}`
                  : undefined
              return (
                <li
                  key={idx}
                  className="rounded-xl border border-[var(--border-subtle)] p-4 bg-[var(--bg-elevated)] flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[var(--accent-slate-soft)] text-[var(--accent-slate)]">
                      {mat.idioma}
                    </span>
                    <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                      {mat.tipo}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      ~{mat.tempoMin} min
                    </span>
                    {mat.verificadoEm && (
                      <span className="font-mono text-[10px] text-[var(--accent-sage)]">
                        · Verificado em {mat.verificadoEm}
                      </span>
                    )}
                    {mat.verificarLink && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--accent-ochre-soft)] text-[var(--accent-ochre)]">
                        Verificar link (busca sugerida)
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        <span>{mat.titulo}</span>
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                        {mat.oQueVoceGanha}
                      </p>
                    </div>

                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary text-xs shrink-0 self-start sm:self-center"
                      >
                        {mat.verificarLink ? (
                          <>
                            <Search className="w-3.5 h-3.5" />
                            <span>Buscar vídeo</span>
                          </>
                        ) : (
                          <>
                            <span>Abrir material</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </>
                        )}
                      </a>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* 5. MAPA MENTAL */}
      <section className="card p-5 sm:p-6 flex flex-col gap-3" aria-labelledby="sec-mapa">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-primary)]">
            05 · Mapa mental
          </span>
          <h2 id="sec-mapa" className="text-lg sm:text-xl font-bold mt-0.5">
            Visão rápida para revisar em 30 segundos
          </h2>
        </div>

        <MermaidDiagram
          chart={module.mapaMental.mermaid}
          accessibleOutline={module.mapaMental.resumoAcessivel}
          isDark={isDark}
        />
      </section>

      {/* 6. TESTE RÁPIDO */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4" aria-labelledby="sec-teste">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-slate)]">
            06 · Teste rápido (explique por quê)
          </span>
          <h2 id="sec-teste" className="text-lg sm:text-xl font-bold mt-0.5">
            Zero decoreba — explique com suas palavras
          </h2>
        </div>

        {module.testeRapido.perguntas.length > 0 && (
          <div className="flex flex-col gap-3">
            {module.testeRapido.perguntas.map((q, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--border-subtle)] p-4 bg-[var(--bg-elevated)] flex flex-col gap-2"
              >
                <p className="text-sm sm:text-base font-medium text-[var(--text-primary)] flex items-start gap-2">
                  <HelpCircle className="w-4 h-4 text-[var(--accent-slate)] mt-1 shrink-0" />
                  <span>{q.pergunta}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setOpenHints((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                  className="btn-ghost text-xs self-start ml-4 py-1 min-h-[36px] text-[var(--accent-primary)]"
                  aria-expanded={Boolean(openHints[idx])}
                >
                  <span>{openHints[idx] ? 'Esconder resposta guia' : 'Ver resposta guia'}</span>
                </button>
                {openHints[idx] && (
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] bg-[var(--bg-subtle)] rounded-lg p-3 ml-6">
                    {q.dicaResposta}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="card-subtle p-4 flex flex-col gap-2">
          <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-primary)]">
            Desafio prático rápido
          </span>
          <p className="text-sm text-[var(--text-primary)]">{module.testeRapido.desafioPratico}</p>
        </div>
      </section>

      {/* 7. ENTREGÁVEL DE PORTFÓLIO */}
      <section className="card p-5 sm:p-6 flex flex-col gap-3" aria-labelledby="sec-entregavel">
        <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-sage)]">
          07 · Entregável de portfólio
        </span>
        <h2 id="sec-entregavel" className="text-lg sm:text-xl font-bold">
          Prova pública no GitHub / portfólio
        </h2>
        <label className="flex items-start gap-3 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] cursor-pointer">
          <input
            type="checkbox"
            checked={isSubtaskDone('entregavel')}
            onChange={() => onToggleSubtask(module.id, 'entregavel')}
            className="mt-1 w-4 h-4 accent-[var(--accent-sage)] shrink-0"
          />
          <span className="text-sm sm:text-base text-[var(--text-primary)]">
            {module.entregavelPortfolio}
          </span>
        </label>
      </section>

      {/* 8. REGISTRO DE APRENDIZADO */}
      <section className="card p-5 sm:p-6 flex flex-col gap-3" aria-labelledby="sec-registro">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-primary)]">
              08 · Registro de aprendizado
            </span>
            <h2 id="sec-registro" className="text-lg sm:text-xl font-bold mt-0.5 flex items-center gap-2">
              <PenLine className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>O que descobri e por quê</span>
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-mono text-[var(--accent-sage)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{note.trim() ? 'Salvo sozinho' : 'Salva sozinho ao digitar'}</span>
          </span>
        </div>

        {!note.trim() && (
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Você ainda não escreveu nada aqui. Que tal anotar em 3 linhas o que descobriu hoje? Isso
            vira rascunho de artigo técnico depois.
          </p>
        )}

        <textarea
          value={note}
          onChange={(e) => onUpdateLearningNote(module.id, e.target.value)}
          rows={5}
          placeholder="Ex.: Descobri que usar <button> nativo evitou vários bugs de teclado e deixou o código menor..."
          className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 text-sm sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]"
          aria-label="Registro de aprendizado do módulo"
        />
      </section>

      {/* Bottom ONE big colorful primary button + clear Back/Prev/Next */}
      <footer className="card p-5 flex flex-col gap-4">
        <button
          type="button"
          onClick={handleCompleteClick}
          className={isDone ? 'btn-sage w-full text-base' : 'btn-primary w-full text-base'}
        >
          {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
          <span>{isDone ? 'Módulo concluído (clique para desfazer)' : 'Marcar módulo como feito'}</span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={onBack} className="btn-ghost text-sm">
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </button>

          <div className="flex items-center gap-2">
            {prevId && MODULES_BY_ID[prevId] && (
              <button
                type="button"
                onClick={() => onOpenModule(prevId)}
                className="btn-secondary text-xs sm:text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Anterior ({prevId})</span>
              </button>
            )}
            {nextModule && (
              <button
                type="button"
                onClick={() => onOpenModule(nextModule.id)}
                className="btn-secondary text-xs sm:text-sm"
              >
                <span>Próximo ({nextModule.id})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </footer>
    </article>
  )
}
