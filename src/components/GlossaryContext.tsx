import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Sparkles,
  X,
} from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import baseGlossaryData from '../content/glossario.json'
import type { AppLang, GlossaryEntry } from '../content/types'

const BASE_GLOSSARY = baseGlossaryData as GlossaryEntry[]

interface PopoverState {
  entry: GlossaryEntry
  history: GlossaryEntry[]
  rect: { top: number; bottom: number; left: number; width: number }
  expanded: boolean
}

interface GlossaryContextValue {
  lang: AppLang
  allEntries: GlossaryEntry[]
  glossaryStatus: Record<string, 'learned' | 'doubt'>
  openTerm: (entry: GlossaryEntry, targetEl: HTMLElement) => void
  patternSource: string | null
  lookupByLower: Map<string, GlossaryEntry>
}

const GlossaryContext = createContext<GlossaryContextValue | null>(null)

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

interface GlossaryProviderProps {
  lang: AppLang
  scopeKey: string
  customEntries: GlossaryEntry[]
  glossaryStatus: Record<string, 'learned' | 'doubt'>
  onMarkSeen: (termId: string) => void
  onMarkLearned: (termId: string) => void
  onMarkDoubt: (termId: string) => void
  children: ReactNode
}

export function GlossaryProvider({
  lang,
  scopeKey,
  customEntries,
  glossaryStatus,
  onMarkSeen,
  onMarkLearned,
  onMarkDoubt,
  children,
}: GlossaryProviderProps) {
  const [popover, setPopover] = useState<PopoverState | null>(null)
  const [lastScope, setLastScope] = useState(scopeKey)

  if (lastScope !== scopeKey) {
    setLastScope(scopeKey)
    if (popover) setPopover(null)
  }

  const allEntries = useMemo(() => {
    const map = new Map<string, GlossaryEntry>()
    for (const e of BASE_GLOSSARY) map.set(e.id, e)
    for (const c of customEntries) map.set(c.id, c)
    return Array.from(map.values())
  }, [customEntries])

  const { patternSource, lookupByLower } = useMemo(() => {
    const lookup = new Map<string, GlossaryEntry>()
    const tokens: string[] = []
    for (const entry of allEntries) {
      const variants = [entry.termo, ...(entry.apelidos ?? [])]
      for (const raw of variants) {
        const clean = raw.trim()
        if (clean.length < 2) continue
        const key = clean.toLowerCase()
        if (!lookup.has(key)) {
          lookup.set(key, entry)
          tokens.push(clean)
        }
      }
    }
    tokens.sort((a, b) => b.length - a.length)
    const pattern = tokens.map(escapeRegex).join('|')
    const source = pattern ? `(?<![\\p{L}\\p{N}_-])(${pattern})(?![\\p{L}\\p{N}_-])` : null
    return { patternSource: source, lookupByLower: lookup }
  }, [allEntries])

  const openTerm = useCallback(
    (entry: GlossaryEntry, targetEl: HTMLElement) => {
      const r = targetEl.getBoundingClientRect()
      onMarkSeen(entry.id)
      setPopover({
        entry,
        history: [],
        rect: { top: r.top, bottom: r.bottom, left: r.left, width: r.width },
        expanded: false,
      })
    },
    [onMarkSeen],
  )

  const openNestedTerm = useCallback(
    (nextEntry: GlossaryEntry) => {
      onMarkSeen(nextEntry.id)
      setPopover((prev) =>
        prev
          ? {
              ...prev,
              history: [...prev.history, prev.entry],
              entry: nextEntry,
              expanded: false,
            }
          : null,
      )
    },
    [onMarkSeen],
  )

  const goBackNested = () => {
    setPopover((prev) => {
      if (!prev || prev.history.length === 0) return prev
      const previous = prev.history[prev.history.length - 1]
      return {
        ...prev,
        entry: previous,
        history: prev.history.slice(0, -1),
        expanded: false,
      }
    })
  }

  useEffect(() => {
    if (!popover) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopover(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [popover])

  const renderDefinitionWithLinks = (text: string, currentId: string) => {
    if (!patternSource) return text
    const regex = new RegExp(patternSource, 'giu')
    const parts: ReactNode[] = []
    let lastIdx = 0
    const seenNested = new Set<string>([currentId])
    let match: RegExpExecArray | null
    while ((match = regex.exec(text)) !== null) {
      const found = match[0]
      const entry = lookupByLower.get(found.toLowerCase())
      if (!entry || seenNested.has(entry.id)) continue
      seenNested.add(entry.id)
      if (match.index > lastIdx) parts.push(text.slice(lastIdx, match.index))
      parts.push(
        <button
          key={`${entry.id}-${match.index}`}
          type="button"
          onClick={() => openNestedTerm(entry)}
          className="glossary-term"
        >
          {found}
        </button>,
      )
      lastIdx = match.index + found.length
    }
    if (lastIdx < text.length) parts.push(text.slice(lastIdx))
    return parts.length > 0 ? parts : text
  }

  const value = useMemo<GlossaryContextValue>(
    () => ({
      lang,
      allEntries,
      glossaryStatus,
      openTerm,
      patternSource,
      lookupByLower,
    }),
    [lang, allEntries, glossaryStatus, openTerm, patternSource, lookupByLower],
  )

  // Compute clamped popover screen position
  let popoverStyle: React.CSSProperties | undefined
  if (popover && typeof window !== 'undefined') {
    const cardWidth = Math.min(340, window.innerWidth - 24)
    const spaceBelow = window.innerHeight - popover.rect.bottom
    const showAbove = spaceBelow < 250 && popover.rect.top > 220
    const left = Math.max(
      12,
      Math.min(
        popover.rect.left + popover.rect.width / 2 - cardWidth / 2,
        window.innerWidth - cardWidth - 12,
      ),
    )
    popoverStyle = {
      position: 'fixed',
      width: `${cardWidth}px`,
      left: `${left}px`,
      ...(showAbove
        ? { bottom: `${window.innerHeight - popover.rect.top + 8}px` }
        : { top: `${Math.min(popover.rect.bottom + 8, window.innerHeight - 260)}px` }),
      zIndex: 60,
    }
  }

  const currentLocalized = popover ? popover.entry[lang] : null
  const currentStatus = popover ? glossaryStatus[popover.entry.id] : undefined

  return (
    <GlossaryContext.Provider value={value}>
      {children}

      {popover && currentLocalized && (
        <>
          <div
            className="fixed inset-0 z-50 bg-transparent"
            onClick={() => setPopover(null)}
            aria-hidden="true"
          />
          <div
            id="glossary-balloon"
            role="dialog"
            aria-label={popover.entry.termo}
            style={popoverStyle}
            className="card p-4 shadow-xl border-[var(--border-strong)] flex flex-col gap-2.5 text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {popover.history.length > 0 && (
                  <button
                    type="button"
                    onClick={goBackNested}
                    className="px-2 py-1 rounded-md text-xs font-semibold bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>{lang === 'pt' ? 'Voltar' : 'Back'}</span>
                  </button>
                )}
                <span className="font-bold text-sm text-[var(--text-primary)]">
                  {popover.entry.termo}
                </span>
                <span className="meta-light text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  {lang === 'pt' ? `Trilha ${popover.entry.trilha}` : `Track ${popover.entry.trilha}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPopover(null)}
                className="px-2 py-1 rounded-md text-xs text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>{lang === 'pt' ? 'Fechar' : 'Close'}</span>
              </button>
            </div>

            {/* Compact 4-line view */}
            <div className="text-xs sm:text-[13px] leading-snug text-[var(--text-primary)] flex flex-col gap-1.5">
              <p>
                <strong>{lang === 'pt' ? 'O que é:' : 'What it is:'}</strong>{' '}
                {renderDefinitionWithLinks(currentLocalized.oQueE, popover.entry.id)}
              </p>
              <p className="text-[var(--text-secondary)]">
                <strong>{lang === 'pt' ? 'Exemplo:' : 'Example:'}</strong>{' '}
                {currentLocalized.exemplo}
              </p>
              <p className="text-[var(--text-secondary)]">
                <strong>{lang === 'pt' ? 'Por que importa:' : 'Why it matters:'}</strong>{' '}
                {currentLocalized.porQueImporta}
              </p>
            </div>

            {popover.expanded && (
              <div className="rounded-lg p-2.5 bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)] flex flex-col gap-2">
                <p>{renderDefinitionWithLinks(currentLocalized.saberMais, popover.entry.id)}</p>
                {popover.entry.linkVerificado && (
                  <a
                    href={popover.entry.linkVerificado}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{lang === 'pt' ? 'Ler documentação verificada' : 'Read verified docs'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  onMarkLearned(popover.entry.id)
                  setPopover(null)
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 min-h-[34px] cursor-pointer ${
                  currentStatus === 'learned'
                    ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                    : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                }`}
              >
                {currentStatus === 'learned' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {currentStatus === 'learned'
                    ? lang === 'pt'
                      ? 'Já entendi'
                      : 'Learned'
                    : lang === 'pt'
                      ? 'Entendi (+1 pt)'
                      : 'Got it (+1 pt)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onMarkDoubt(popover.entry.id)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 min-h-[34px] cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{lang === 'pt' ? 'Revisar depois' : 'Review later'}</span>
              </button>

              <button
                type="button"
                onClick={() => setPopover((p) => (p ? { ...p, expanded: !p.expanded } : null))}
                className="ml-auto px-2 py-1.5 rounded-lg text-xs font-semibold text-[var(--accent-slate)] hover:bg-[var(--accent-slate-soft)] min-h-[34px] cursor-pointer"
              >
                {popover.expanded
                  ? lang === 'pt'
                    ? 'Menos'
                    : 'Less'
                  : lang === 'pt'
                    ? 'Saber mais'
                    : 'Learn more'}
              </button>
            </div>
          </div>
        </>
      )}
    </GlossaryContext.Provider>
  )
}

export function useGlossary() {
  const ctx = useContext(GlossaryContext)
  if (!ctx) throw new Error('useGlossary must be used inside GlossaryProvider')
  return ctx
}

/**
 * Auto-highlights glossary terms inside any text, only on the FIRST occurrence per screen.
 */
export function GlossaryText({ text }: { text: string }) {
  const ctx = useContext(GlossaryContext)

  const nodes = useMemo(() => {
    if (!ctx || !ctx.patternSource || !text) return text
    const { patternSource, lookupByLower, glossaryStatus, openTerm } = ctx
    const regex = new RegExp(patternSource, 'giu')
    const seenHere = new Set<string>()
    const parts: ReactNode[] = []
    let lastIdx = 0
    let match: RegExpExecArray | null

    while ((match = regex.exec(text)) !== null) {
      const matchedText = match[0]
      const entry = lookupByLower.get(matchedText.toLowerCase())
      if (!entry || seenHere.has(entry.id)) continue
      seenHere.add(entry.id)

      if (match.index > lastIdx) {
        parts.push(text.slice(lastIdx, match.index))
      }

      const isLearned = glossaryStatus[entry.id] === 'learned'
      parts.push(
        <button
          key={`${entry.id}-${match.index}`}
          type="button"
          className={`glossary-term ${isLearned ? 'glossary-term-learned' : ''}`}
          aria-describedby="glossary-balloon"
          onClick={(e) => {
            e.stopPropagation()
            openTerm(entry, e.currentTarget)
          }}
          onMouseEnter={(e) => {
            if (window.matchMedia('(hover: hover)').matches) {
              openTerm(entry, e.currentTarget)
            }
          }}
        >
          {matchedText}
        </button>,
      )

      lastIdx = match.index + matchedText.length
    }

    if (lastIdx === 0) return text
    if (lastIdx < text.length) parts.push(text.slice(lastIdx))
    return parts
  }, [ctx, text])

  return <>{nodes}</>
}
