import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  HelpCircle,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { AppLang, GlossaryEntry, TrackId } from '../content/types'
import { useGlossary } from './GlossaryContext'

interface GlossaryViewProps {
  lang: AppLang
  glossarySeen: string[]
  glossaryStatus: Record<string, 'learned' | 'doubt'>
  onBack: () => void
  onMarkLearned: (termId: string) => void
  onMarkDoubt: (termId: string) => void
  onAddCustomTerm: (entry: GlossaryEntry) => void
}

const TRACK_IDS: TrackId[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

export function GlossaryView({
  lang,
  glossarySeen,
  glossaryStatus,
  onBack,
  onMarkLearned,
  onMarkDoubt,
  onAddCustomTerm,
}: GlossaryViewProps) {
  const { allEntries } = useGlossary()
  const [query, setQuery] = useState('')
  const [trackFilter, setTrackFilter] = useState<TrackId | 'ALL'>('ALL')
  const [statusFilter, setStatusFilter] = useState<'all' | 'seen' | 'doubt' | 'learned'>('all')
  const [reviewMode, setReviewMode] = useState(false)
  const [reviewIndex, setReviewIndex] = useState(0)
  const [revealTerm, setRevealTerm] = useState(false)
  const [addingOpen, setAddingOpen] = useState(false)

  // Custom term form state
  const [newTerm, setNewTerm] = useState('')
  const [newWhat, setNewWhat] = useState('')
  const [newExample, setNewExample] = useState('')
  const [newWhy, setNewWhy] = useState('')
  const [newTrack, setNewTrack] = useState<TrackId>('A')

  const seenSet = useMemo(() => new Set(glossarySeen), [glossarySeen])

  const doubtEntries = useMemo(
    () => allEntries.filter((e) => glossaryStatus[e.id] === 'doubt'),
    [allEntries, glossaryStatus],
  )

  const reviewDeck = useMemo(() => {
    const pool = doubtEntries.length > 0 ? doubtEntries : allEntries.filter((e) => glossaryStatus[e.id] !== 'learned')
    return pool.slice(0, 5)
  }, [doubtEntries, allEntries, glossaryStatus])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allEntries.filter((e) => {
      if (trackFilter !== 'ALL' && e.trilha !== trackFilter) return false
      if (statusFilter === 'seen' && !seenSet.has(e.id)) return false
      if (statusFilter === 'doubt' && glossaryStatus[e.id] !== 'doubt') return false
      if (statusFilter === 'learned' && glossaryStatus[e.id] !== 'learned') return false
      if (!q) return true
      const loc = e[lang]
      return (
        e.termo.toLowerCase().includes(q) ||
        e.apelidos.some((a) => a.toLowerCase().includes(q)) ||
        loc.oQueE.toLowerCase().includes(q)
      )
    })
  }, [allEntries, query, trackFilter, statusFilter, seenSet, glossaryStatus, lang])

  const learnedCount = Object.values(glossaryStatus).filter((v) => v === 'learned').length

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTerm.trim() || !newWhat.trim()) return
    const id = `custom-${Date.now()}`
    onAddCustomTerm({
      id,
      termo: newTerm.trim(),
      apelidos: [],
      trilha: newTrack,
      pt: {
        oQueE: newWhat.trim(),
        exemplo: newExample.trim() || 'Exemplo pessoal anotado por você.',
        porQueImporta: newWhy.trim() || 'Termo importante para sua rotina de estudos e vagas.',
        saberMais: newWhat.trim(),
      },
      en: {
        oQueE: newWhat.trim(),
        exemplo: newExample.trim() || 'Personal example saved by you.',
        porQueImporta: newWhy.trim() || 'Useful term for your study goals.',
        saberMais: newWhat.trim(),
      },
    })
    setNewTerm('')
    setNewWhat('')
    setNewExample('')
    setNewWhy('')
    setAddingOpen(false)
  }

  // Review Flashcards Mode (5 cards at a time — "por quê / o que é" FIRST, technical name AFTER!)
  if (reviewMode) {
    const card = reviewDeck[reviewIndex]
    return (
      <div className="max-w-xl mx-auto flex flex-col gap-5">
        <button
          type="button"
          onClick={() => {
            setReviewMode(false)
            setReviewIndex(0)
            setRevealTerm(false)
          }}
          className="btn-secondary text-sm self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'pt' ? 'Voltar para Meu glossário' : 'Back to My glossary'}</span>
        </button>

        {!card ? (
          <div className="card p-6 text-center flex flex-col items-center gap-3">
            <Sparkles className="w-7 h-7 text-[var(--accent-sage)]" />
            <h1 className="text-xl font-bold">
              {lang === 'pt' ? 'Revisão de 5 cartinhas concluída!' : '5-card review done!'}
            </h1>
            <button
              type="button"
              onClick={() => {
                setReviewMode(false)
                setReviewIndex(0)
              }}
              className="btn-primary text-sm"
            >
              <span>{lang === 'pt' ? 'Voltar ao glossário' : 'Back to glossary'}</span>
            </button>
          </div>
        ) : (
          <section className="card p-6 flex flex-col gap-4">
            <p className="meta-light text-xs text-[var(--accent-primary)]">
              {lang === 'pt'
                ? `Cartinha ${reviewIndex + 1} de ${reviewDeck.length} · Primeiro o porquê, depois o nome`
                : `Card ${reviewIndex + 1} of ${reviewDeck.length} · Why first, term second`}
            </p>

            <div className="card-subtle p-4 flex flex-col gap-2 text-base">
              <p>
                <strong>{lang === 'pt' ? 'Por que isso existe:' : 'Why it exists:'}</strong>{' '}
                {card[lang].porQueImporta}
              </p>
              <p>
                <strong>{lang === 'pt' ? 'O que é:' : 'What it is:'}</strong> {card[lang].oQueE}
              </p>
              <p className="text-sm text-[var(--text-secondary)]">
                <strong>{lang === 'pt' ? 'Exemplo:' : 'Example:'}</strong> {card[lang].exemplo}
              </p>
            </div>

            {!revealTerm ? (
              <button
                type="button"
                onClick={() => setRevealTerm(true)}
                className="btn-primary w-full"
              >
                <Eye className="w-4 h-4" />
                <span>{lang === 'pt' ? 'Revelar o nome técnico' : 'Reveal technical term'}</span>
              </button>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="rounded-xl p-4 bg-[var(--accent-sage-soft)] text-center">
                  <span className="meta-light text-[11px] text-[var(--accent-sage)] block">
                    {lang === 'pt' ? 'Nome técnico' : 'Technical term'}
                  </span>
                  <p className="text-2xl font-black text-[var(--text-primary)] mt-1">
                    {card.termo}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onMarkLearned(card.id)
                      setRevealTerm(false)
                      setReviewIndex((i) => i + 1)
                    }}
                    className="btn-sage text-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{lang === 'pt' ? 'Entendi agora (+1 pt)' : 'Got it now (+1 pt)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMarkDoubt(card.id)
                      setRevealTerm(false)
                      setReviewIndex((i) => i + 1)
                    }}
                    className="btn-secondary text-sm"
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>{lang === 'pt' ? 'Ainda tenho dúvida' : 'Still unsure'}</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    )
  }

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="btn-secondary text-sm">
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'pt' ? 'Voltar' : 'Back'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setReviewIndex(0)
            setRevealTerm(false)
            setReviewMode(true)
          }}
          className="btn-primary text-sm"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {lang === 'pt'
              ? `Revisar 5 cartinhas (${doubtEntries.length} dúvidas)`
              : `Review 5 flashcards (${doubtEntries.length} unsure)`}
          </span>
        </button>
      </div>

      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="meta-light text-xs text-[var(--accent-slate)]">
              {allEntries.length} {lang === 'pt' ? 'termos' : 'terms'} · {learnedCount}{' '}
              {lang === 'pt' ? 'aprendidos' : 'learned'} · {doubtEntries.length}{' '}
              {lang === 'pt' ? 'em revisão' : 'to review'}
            </p>
            <h1 className="text-2xl sm:text-3xl mt-1">
              {lang === 'pt' ? 'Meu glossário' : 'My glossary'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {lang === 'pt'
                ? 'Todo termo com sublinhado pontilhado no site abre esta explicação simples na hora.'
                : 'Every dotted-underlined term across the app opens a plain-language explanation on the spot.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAddingOpen((v) => !v)}
            className="btn-secondary text-xs sm:text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'pt' ? 'Adicionar termo' : 'Add term'}</span>
          </button>
        </div>

        {/* Add custom term form */}
        {addingOpen && (
          <form onSubmit={handleSaveCustom} className="card-subtle p-4 flex flex-col gap-3">
            <h2 className="text-sm font-bold">
              {lang === 'pt' ? 'Novo termo no seu glossário' : 'New personal glossary term'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={newTerm}
                onChange={(e) => setNewTerm(e.target.value)}
                placeholder={lang === 'pt' ? 'Nome do termo (ex.: WebSocket)' : 'Term name'}
                className="min-h-[44px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
              />
              <select
                value={newTrack}
                onChange={(e) => setNewTrack(e.target.value as TrackId)}
                className="min-h-[44px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
              >
                {TRACK_IDS.map((tid) => (
                  <option key={tid} value={tid}>
                    {lang === 'pt' ? `Trilha ${tid}` : `Track ${tid}`}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              value={newWhat}
              onChange={(e) => setNewWhat(e.target.value)}
              placeholder={lang === 'pt' ? 'O que é (em 1 frase simples)' : 'What it is (1 simple sentence)'}
              className="min-h-[44px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
            />
            <input
              type="text"
              value={newExample}
              onChange={(e) => setNewExample(e.target.value)}
              placeholder={lang === 'pt' ? 'Exemplo do dia a dia (opcional)' : 'Everyday example (optional)'}
              className="min-h-[44px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
            />
            <input
              type="text"
              value={newWhy}
              onChange={(e) => setNewWhy(e.target.value)}
              placeholder={lang === 'pt' ? 'Por que isso importa (opcional)' : 'Why it matters (optional)'}
              className="min-h-[44px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
            />
            <div className="flex gap-2">
              <button type="submit" className="btn-sage text-sm">
                <Plus className="w-4 h-4" />
                <span>{lang === 'pt' ? 'Guardar termo' : 'Save term'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAddingOpen(false)}
                className="btn-ghost text-sm"
              >
                <span>{lang === 'pt' ? 'Cancelar' : 'Cancel'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'pt' ? 'Buscar termo (ex.: WCAG, RAG, SQL...)' : 'Search term (e.g. WCAG, RAG, SQL...)'
              }
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-sm"
            />
          </div>

          <select
            aria-label="Filtrar por trilha"
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as TrackId | 'ALL')}
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
          >
            <option value="ALL">{lang === 'pt' ? 'Todas as trilhas' : 'All tracks'}</option>
            {TRACK_IDS.map((tid) => (
              <option key={tid} value={tid}>
                {lang === 'pt' ? `Trilha ${tid}` : `Track ${tid}`}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'seen' | 'doubt' | 'learned')
            }
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
          >
            <option value="all">{lang === 'pt' ? 'Todos' : 'All'}</option>
            <option value="seen">{lang === 'pt' ? 'Já abertos por mim' : 'Seen by me'}</option>
            <option value="doubt">{lang === 'pt' ? 'Ainda tenho dúvida' : 'Still unsure'}</option>
            <option value="learned">{lang === 'pt' ? 'Entendi' : 'Learned'}</option>
          </select>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="card p-6 text-center flex flex-col items-center gap-3">
          <BookOpen className="w-6 h-6 text-[var(--text-muted)]" />
          <p className="text-sm font-medium">
            {lang === 'pt'
              ? 'Nenhum termo encontrado com esse filtro.'
              : 'No glossary terms match that filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setTrackFilter('ALL')
              setStatusFilter('all')
            }}
            className="btn-secondary text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{lang === 'pt' ? 'Mostrar todos os termos' : 'Show all terms'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((entry) => {
            const loc = entry[lang]
            const st = glossaryStatus[entry.id]
            return (
              <article key={entry.id} className="card p-4 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="meta-light text-[10px] text-[var(--accent-primary)]">
                      {lang === 'pt' ? `Trilha ${entry.trilha}` : `Track ${entry.trilha}`}
                    </span>
                    <h2 className="text-base font-bold mt-0.5">{entry.termo}</h2>
                  </div>
                  {st === 'learned' && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]">
                      {lang === 'pt' ? 'Entendi' : 'Learned'}
                    </span>
                  )}
                  {st === 'doubt' && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-ochre-soft)] text-[var(--accent-ochre)]">
                      {lang === 'pt' ? 'Dúvida' : 'Unsure'}
                    </span>
                  )}
                </div>

                {/* Why first, then meaning & example */}
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">
                    {lang === 'pt' ? 'Por que existe:' : 'Why it matters:'}
                  </strong>{' '}
                  {loc.porQueImporta}
                </p>
                <p className="text-sm text-[var(--text-primary)]">{loc.oQueE}</p>
                <p className="text-xs text-[var(--text-secondary)] card-subtle p-2.5">
                  <strong>{lang === 'pt' ? 'Exemplo:' : 'Example:'}</strong> {loc.exemplo}
                </p>

                <div className="flex flex-wrap gap-2 pt-1 mt-auto">
                  <button
                    type="button"
                    onClick={() => onMarkLearned(entry.id)}
                    className={st === 'learned' ? 'btn-sage text-xs min-h-[38px] py-1.5' : 'btn-secondary text-xs min-h-[38px] py-1.5'}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{lang === 'pt' ? 'Entendi' : 'Got it'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkDoubt(entry.id)}
                    className="btn-ghost text-xs min-h-[38px] py-1.5"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{lang === 'pt' ? 'Ainda tenho dúvida' : 'Still unsure'}</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
