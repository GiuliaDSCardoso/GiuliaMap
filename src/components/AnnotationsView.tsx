import {
  ArrowRight,
  Highlighter,
  MapPin,
  NotebookPen,
  Pen,
  PenLine,
  Search,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { MODULES_BY_ID } from '../content/tracks'
import type { AppLang, HighlightColorId, ProgressState } from '../content/types'
import { HIGHLIGHT_PALETTE } from './StudyToolsDock'

interface AnnotationsViewProps {
  lang: AppLang
  progress: ProgressState
  onNavigateToPage: (pageKey: string) => void
  onUpdateMeaning: (color: HighlightColorId, label: string) => void
  onUpdateHighlightNote: (id: string, note: string) => void
  onRemoveHighlight: (id: string) => void
  onClearPageStrokes: (pageKey: string) => void
  onGoToday: () => void
}

export function AnnotationsView({
  lang,
  progress,
  onNavigateToPage,
  onUpdateMeaning,
  onUpdateHighlightNote,
  onRemoveHighlight,
  onClearPageStrokes,
  onGoToday,
}: AnnotationsViewProps) {
  const [query, setQuery] = useState('')
  const [colorFilter, setColorFilter] = useState<HighlightColorId | 'ALL'>('ALL')
  const [kindFilter, setKindFilter] = useState<'all' | 'highlights' | 'notes' | 'drawings'>('all')

  const q = query.trim().toLowerCase()

  const filteredHighlights = useMemo(() => {
    return progress.highlights
      .filter((hl) => {
        if (colorFilter !== 'ALL' && hl.color !== colorFilter) return false
        if (!q) return true
        return (
          hl.text.toLowerCase().includes(q) ||
          hl.pageLabel.toLowerCase().includes(q) ||
          (hl.note ?? '').toLowerCase().includes(q) ||
          (progress.highlightMeanings[hl.color] ?? '').toLowerCase().includes(q)
        )
      })
      .slice()
      .reverse()
  }, [progress.highlights, progress.highlightMeanings, colorFilter, q])

  const pageNotebookEntries = useMemo(() => {
    const list = Object.values(progress.pageNotes).filter((n) => n.content.trim().length > 0)
    // Also surface module learning notes right alongside so everything written lives in one place!
    for (const [modId, text] of Object.entries(progress.learningNotes)) {
      if (!text.trim()) continue
      list.push({
        pageKey: `#modulo/${modId}`,
        pageLabel: `Registro de aprendizado · ${modId} (${MODULES_BY_ID[modId]?.titulo ?? modId})`,
        content: text,
        updatedAt: '',
      })
    }
    return list.filter(
      (n) =>
        !q ||
        n.content.toLowerCase().includes(q) ||
        n.pageLabel.toLowerCase().includes(q),
    )
  }, [progress.pageNotes, progress.learningNotes, q])

  const drawingPages = useMemo(() => {
    return Object.entries(progress.pageDrawings)
      .filter(([, strokes]) => Array.isArray(strokes) && strokes.length > 0)
      .map(([pageKey, strokes]) => {
        const modMatch = pageKey.match(/^#modulo\/(.+)$/)
        const modId = modMatch ? modMatch[1] : null
        const label = modId
          ? `Módulo ${modId} · ${MODULES_BY_ID[modId]?.titulo ?? ''}`
          : pageKey === '#hoje'
            ? 'Tela Hoje'
            : pageKey === '#trilhas'
              ? 'Tela Trilhas'
              : pageKey === '#foco'
                ? 'Área Foco'
                : pageKey
        return { pageKey, label, count: strokes.length }
      })
      .filter((d) => !q || d.label.toLowerCase().includes(q))
  }, [progress.pageDrawings, q])

  const totalCount =
    progress.highlights.length + pageNotebookEntries.length + drawingPages.length

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
      {/* Header + ONE primary CTA */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="meta-light text-xs text-[var(--accent-primary)]">
              {progress.highlights.length} grifos · {pageNotebookEntries.length} cadernos ·{' '}
              {drawingPages.length} páginas com caneta
            </p>
            <h1 className="text-2xl sm:text-3xl mt-1">
              {lang === 'pt' ? 'Minhas Anotações e Marcações' : 'My Highlights & Notes'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Tudo o que você grifou, anotou no caderno ou rabiscou em cada página — mostrando
              exatamente <strong>onde</strong> foi feito.
            </p>
          </div>

          <button type="button" onClick={onGoToday} className="btn-primary text-sm shrink-0">
            <span>Ir para a missão de hoje</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Editable color legend */}
        <div className="card-subtle p-4 flex flex-col gap-2.5">
          <span className="meta-light text-[10px] text-[var(--text-secondary)]">
            Significado das cores do marca-texto (clique para editar — salva sozinho)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {HIGHLIGHT_PALETTE.map((c) => (
              <label
                key={c.id}
                className="flex items-center gap-2 p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              >
                <span
                  className="w-4 h-4 rounded-full shrink-0 border"
                  style={{ backgroundColor: c.dot, borderColor: c.border }}
                />
                <input
                  type="text"
                  aria-label={`Significado da cor ${c.namePt}`}
                  value={progress.highlightMeanings[c.id]}
                  onChange={(e) => onUpdateMeaning(c.id, e.target.value)}
                  className="w-full min-w-0 bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Search & filters */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nas suas anotações, grifos ou páginas..."
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-sm"
            />
          </div>

          <select
            aria-label="Filtrar por tipo"
            value={kindFilter}
            onChange={(e) =>
              setKindFilter(e.target.value as 'all' | 'highlights' | 'notes' | 'drawings')
            }
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
          >
            <option value="all">Tudo ({totalCount})</option>
            <option value="highlights">Marca-textos ({progress.highlights.length})</option>
            <option value="notes">Cadernos & Registros ({pageNotebookEntries.length})</option>
            <option value="drawings">Rabiscos da caneta ({drawingPages.length})</option>
          </select>

          <select
            aria-label="Filtrar por cor do marca-texto"
            value={colorFilter}
            onChange={(e) => setColorFilter(e.target.value as HighlightColorId | 'ALL')}
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
          >
            <option value="ALL">Todas as cores</option>
            {HIGHLIGHT_PALETTE.map((c) => (
              <option key={c.id} value={c.id}>
                {c.namePt} — {progress.highlightMeanings[c.id]}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Friendly empty state */}
      {totalCount === 0 && (
        <section className="card p-8 text-center flex flex-col items-center gap-3">
          <NotebookPen className="w-8 h-8 text-[var(--accent-sage)]" />
          <h2 className="text-lg font-bold">Você ainda não grifou nem anotou nada</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md">
            Use a barra flutuante <strong>Caneta · Grifar · Caderno</strong> no canto inferior
            esquerdo de qualquer página. Tudo o que você marcar aparece organizado aqui com o link
            exato de onde estava!
          </p>
          <button type="button" onClick={onGoToday} className="btn-secondary text-sm">
            <span>Abrir missão de hoje para testar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* 1. Highlights */}
      {(kindFilter === 'all' || kindFilter === 'highlights') && filteredHighlights.length > 0 && (
        <section className="card p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Highlighter className="w-5 h-5 text-[var(--accent-ochre)]" />
            <span>Trechos grifados ({filteredHighlights.length})</span>
          </h2>

          <div className="flex flex-col gap-3">
            {filteredHighlights.map((hl) => {
              const pal = HIGHLIGHT_PALETTE.find((p) => p.id === hl.color) ?? HIGHLIGHT_PALETTE[0]
              return (
                <article
                  key={hl.id}
                  className="rounded-2xl border border-[var(--border-subtle)] p-4 bg-[var(--bg-elevated)] flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-xs font-bold border"
                        style={{ backgroundColor: pal.bg, borderColor: pal.border }}
                      >
                        {progress.highlightMeanings[hl.color]}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-[var(--text-secondary)]">
                        <MapPin className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>Onde: {hl.pageLabel}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onNavigateToPage(hl.pageKey)}
                        className="btn-secondary text-xs min-h-[36px] py-1 px-2.5"
                      >
                        <span>Ir para a página</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveHighlight(hl.id)}
                        className="btn-ghost text-xs min-h-[36px] py-1 px-2 text-[var(--accent-primary)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remover</span>
                      </button>
                    </div>
                  </div>

                  <blockquote
                    className="rounded-xl p-3 text-sm sm:text-base font-medium border-l-4"
                    style={{ backgroundColor: pal.bg, borderLeftColor: pal.border }}
                  >
                    &ldquo;{hl.text}&rdquo;
                  </blockquote>

                  <input
                    type="text"
                    value={hl.note ?? ''}
                    onChange={(e) => onUpdateHighlightNote(hl.id, e.target.value)}
                    placeholder="Adicionar um comentário curto sobre este trecho (salva sozinho)..."
                    className="w-full min-h-[38px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs sm:text-sm"
                  />
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* 2. Per-page Notebooks & Learning Notes */}
      {(kindFilter === 'all' || kindFilter === 'notes') && pageNotebookEntries.length > 0 && (
        <section className="card p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <PenLine className="w-5 h-5 text-[var(--accent-sage)]" />
            <span>Cadernos e registros escritos ({pageNotebookEntries.length})</span>
          </h2>

          <div className="flex flex-col gap-3">
            {pageNotebookEntries.map((entry, idx) => (
              <article
                key={`${entry.pageKey}-${idx}`}
                className="card-subtle p-4 flex flex-col gap-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Onde: {entry.pageLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateToPage(entry.pageKey)}
                    className="btn-secondary text-xs min-h-[36px] py-1 px-2.5"
                  >
                    <span>Abrir página</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-sm sm:text-base text-[var(--text-primary)] whitespace-pre-wrap">
                  {entry.content}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 3. Pages with Pen Drawings */}
      {(kindFilter === 'all' || kindFilter === 'drawings') && drawingPages.length > 0 && (
        <section className="card p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Pen className="w-5 h-5 text-[var(--accent-primary)]" />
            <span>Páginas com rabiscos da caneta ({drawingPages.length})</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {drawingPages.map((d) => (
              <div
                key={d.pageKey}
                className="card-subtle p-4 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold">{d.label}</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {d.count} {d.count === 1 ? 'traço salvo' : 'traços salvos'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigateToPage(d.pageKey)}
                    className="btn-secondary text-xs min-h-[36px] py-1 px-2.5"
                  >
                    <span>Ver</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onClearPageStrokes(d.pageKey)}
                    className="btn-ghost text-xs min-h-[36px] py-1 px-2 text-[var(--accent-primary)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
