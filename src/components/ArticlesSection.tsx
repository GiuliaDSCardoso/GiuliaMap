import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Globe,
  Languages,
  PenLine,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import artigosData from '../content/artigos.json'
import type { AppLang, CuratedArticle } from '../content/types'
import { getGoogleTranslateUrl, t } from '../lib/i18n'
import { GlossaryText } from './GlossaryContext'

const ALL_ARTICLES = artigosData as CuratedArticle[]

interface ArticlesSectionProps {
  moduleId: string
  lang: AppLang
  articlesRead: string[]
  onMarkArticleRead: (articleId: string, discoveryNote?: string) => void
}

export function ArticlesSection({
  moduleId,
  lang,
  articlesRead,
  onMarkArticleRead,
}: ArticlesSectionProps) {
  const articles = ALL_ARTICLES.filter((a) => a.moduleId === moduleId)
  const [summaryLangById, setSummaryLangById] = useState<Record<string, 'pt' | 'en'>>({})
  const [openDiscoveryId, setOpenDiscoveryId] = useState<string | null>(null)
  const [draftNote, setDraftNote] = useState('')

  if (articles.length === 0) return null

  const nivelLabel = (n: CuratedArticle['nivel']) => {
    if (lang === 'en') return n === 'facil' ? 'Easy' : n === 'medio' ? 'Medium' : 'Advanced'
    return n === 'facil' ? 'Fácil' : n === 'medio' ? 'Médio' : 'Difícil'
  }

  return (
    <section className="card p-5 sm:p-6 flex flex-col gap-4" aria-labelledby="sec-artigos">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="meta-light text-xs text-[var(--accent-slate)]">
            {lang === 'pt' ? 'Artigos internacionais verificados' : 'Verified international articles'}
          </span>
          <h2 id="sec-artigos" className="text-lg sm:text-xl font-bold mt-0.5">
            {lang === 'pt'
              ? 'Leituras curtas + treino de inglês técnico'
              : 'Curated readings + technical English practice'}
          </h2>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-[var(--text-secondary)] card-subtle p-3 flex items-start gap-2">
        <Languages className="w-4 h-4 text-[var(--accent-slate)] shrink-0 mt-0.5" />
        <span>{t(lang, 'mobileTranslateTip')}</span>
      </p>

      <div className="flex flex-col gap-4">
        {articles.map((art) => {
          const isRead = articlesRead.includes(art.id)
          const cardLang = summaryLangById[art.id] ?? lang
          const points = cardLang === 'pt' ? art.pontosPt : art.pontosEn
          const why = cardLang === 'pt' ? art.porQueLerPt : art.porQueLerEn

          return (
            <article
              key={art.id}
              className={`rounded-2xl border p-4 sm:p-5 flex flex-col gap-3.5 ${
                art.comecePorEste
                  ? 'border-[var(--accent-primary)]/45 bg-[var(--bg-elevated)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
              }`}
            >
              {/* Meta badges */}
              <div className="flex flex-wrap items-center gap-1.5">
                {art.comecePorEste && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                    ★ {t(lang, 'startHere')}
                  </span>
                )}
                <span className="meta-light text-[10px] px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  {art.fonte} · {art.ano}
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--accent-slate-soft)] text-[var(--accent-slate)]">
                  {nivelLabel(art.nivel)} · ~{art.tempoMin} min
                </span>
                {art.verificadoEm && (
                  <span className="font-mono text-[10px] text-[var(--accent-sage)]">
                    · Verificado {art.verificadoEm}
                  </span>
                )}
              </div>

              {/* Title + 1-line why */}
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-start gap-2">
                  <BookOpen className="w-4 h-4 text-[var(--accent-primary)] mt-1 shrink-0" />
                  <span>{art.titulo}</span>
                </h3>
                <p className="text-sm text-[var(--text-secondary)] mt-1">
                  <strong className="text-[var(--text-primary)]">
                    {lang === 'pt' ? 'Por que ler:' : 'Why read:'}
                  </strong>{' '}
                  <GlossaryText text={why} />
                </p>
              </div>

              {/* Summary language switcher inside card */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSummaryLangById((prev) => ({ ...prev, [art.id]: 'pt' }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[34px] cursor-pointer border ${
                    cardLang === 'pt'
                      ? 'border-[var(--accent-slate)] bg-[var(--accent-slate-soft)] text-[var(--accent-slate)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {t(lang, 'summaryPt')}
                </button>
                <button
                  type="button"
                  onClick={() => setSummaryLangById((prev) => ({ ...prev, [art.id]: 'en' }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[34px] cursor-pointer border ${
                    cardLang === 'en'
                      ? 'border-[var(--accent-slate)] bg-[var(--accent-slate-soft)] text-[var(--accent-slate)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {t(lang, 'summaryEn')}
                </button>
              </div>

              {/* 3 key points in our own words */}
              <ul className="space-y-1.5 text-sm text-[var(--text-primary)] list-disc pl-5">
                {points.map((pt, idx) => (
                  <li key={idx}>
                    <GlossaryText text={pt} />
                  </li>
                ))}
              </ul>

              {/* Useful English words */}
              <div className="card-subtle p-3 flex flex-col gap-2">
                <span className="meta-light text-[10px] text-[var(--accent-slate)]">
                  {t(lang, 'usefulWords')}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {art.palavrasUteis.map((w, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    >
                      <strong className="font-mono text-[var(--accent-primary)]">{w.word}</strong>
                      <span className="text-[var(--text-secondary)]"> — {w.meaningPt}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions: Read original, Read translated, "Li!" */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {art.url && (
                  <>
                    <a
                      href={art.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary text-xs min-h-[40px]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t(lang, 'readOriginal')}</span>
                    </a>
                    <a
                      href={getGoogleTranslateUrl(art.url, 'pt')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary text-xs min-h-[40px]"
                    >
                      <Globe className="w-3.5 h-3.5 text-[var(--accent-slate)]" />
                      <span>{t(lang, 'readTranslated')}</span>
                    </a>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (!isRead) {
                      onMarkArticleRead(art.id)
                    }
                    setOpenDiscoveryId((cur) => (cur === art.id ? null : art.id))
                    setDraftNote('')
                  }}
                  className={isRead ? 'btn-sage text-xs min-h-[40px] ml-auto' : 'btn-secondary text-xs min-h-[40px] ml-auto border-[var(--accent-sage)] text-[var(--accent-sage)]'}
                >
                  {isRead ? <CheckCircle2 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  <span>{isRead ? t(lang, 'alreadyRead') : `${t(lang, 'markRead')} (+2 pts)`}</span>
                </button>
              </div>

              {/* Quick discovery capture straight into Learning Notes */}
              {openDiscoveryId === art.id && (
                <div className="rounded-xl p-3.5 bg-[var(--accent-sage-soft)]/70 border border-[var(--accent-sage)]/35 flex flex-col gap-2">
                  <label className="text-xs font-bold text-[var(--accent-sage)] flex items-center gap-1.5">
                    <PenLine className="w-3.5 h-3.5" />
                    <span>
                      {t(lang, 'whatDidIDiscover')}{' '}
                      ({lang === 'pt' ? 'vai direto para o seu registro de aprendizado' : 'saves straight to your learning note'})
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder={
                      lang === 'pt'
                        ? 'Escreva 1 frase curta sobre o que chamou atenção neste artigo...'
                        : 'Write 1 short sentence about what stood out...'
                    }
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (draftNote.trim()) {
                          onMarkArticleRead(art.id, `[${art.titulo}] ${draftNote.trim()}`)
                        }
                        setOpenDiscoveryId(null)
                        setDraftNote('')
                      }}
                      className="btn-sage text-xs min-h-[38px]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{lang === 'pt' ? 'Adicionar ao meu registro' : 'Add to my note'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenDiscoveryId(null)}
                      className="btn-ghost text-xs min-h-[38px]"
                    >
                      <span>{t(lang, 'close')}</span>
                    </button>
                  </div>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
