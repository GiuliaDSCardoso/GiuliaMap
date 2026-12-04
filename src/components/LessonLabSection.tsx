import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  Code2,
  Eye,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Undo2,
  Volume2,
  XCircle,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import labsData from '../content/labs.json'
import type { AppLang, LabProgressEntry } from '../content/types'
import { t } from '../lib/i18n'

interface LabCheck {
  id: string
  kind: 'dom' | 'dom-absent' | 'dom-label-for' | 'style-min-px' | 'contrast-min' | 'fn-call'
  selector?: string
  bgSelector?: string
  inputId?: string
  prop?: string
  min?: number
  minRatio?: number
  input?: Record<string, unknown>
  expectIncludes?: string
  passMsg: string
  failMsg: string
}

interface LabQuizMC {
  id: string
  type: 'multiple-choice'
  enunciado: string
  options: Array<{ label: string; correct: boolean; why: string }>
}
interface LabQuizBug {
  id: string
  type: 'find-bug'
  enunciado: string
  lines: string[]
  bugLineIndex: number
  explanation: string
}
interface LabQuizOrder {
  id: string
  type: 'order-steps'
  enunciado: string
  steps: string[]
}
interface LabQuizBlank {
  id: string
  type: 'fill-blank'
  enunciado: string
  codeTemplate: string
  acceptedAnswers: string[]
  explanation: string
}
interface LabQuizShort {
  id: string
  type: 'short-answer'
  enunciado: string
  expectedKeywords: string[]
  goodExample: string
}

type LabQuiz = LabQuizMC | LabQuizBug | LabQuizOrder | LabQuizBlank | LabQuizShort

interface LabDefinition {
  moduleId: string
  tituloPt: string
  tituloEn: string
  demoType: 'a1-semantic' | 'b1-ui' | 'a2-ts'
  porQueAcontecePt: string
  porQueAconteceEn: string
  editor: {
    objetivoPt: string
    objetivoEn: string
    starterCode: string
    solutionCode: string
    solutionWhyPt: string
    hints: string[]
    checks: LabCheck[]
  }
  quizzes: LabQuiz[]
}

const LABS = labsData as LabDefinition[]

function buildSandboxedDoc(userCode: string, checks: LabCheck[], runId: number): string {
  const checksJson = JSON.stringify(checks).replace(/</g, '\\u003c')
  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body>
${userCode}
<script>
(function(){
  function parseRgb(str){
    const m = (str || '').match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0,0,0];
  }
  function lum(rgb){
    const a = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function contrast(c1, c2){
    const l1 = lum(parseRgb(c1));
    const l2 = lum(parseRgb(c2));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  window.addEventListener('load', function(){
    const checks = ${checksJson};
    const results = checks.map(function(c){
      try {
        let pass = false;
        if (c.kind === 'dom') {
          pass = Boolean(document.querySelector(c.selector));
        } else if (c.kind === 'dom-absent') {
          pass = !document.querySelector(c.selector);
        } else if (c.kind === 'dom-label-for') {
          const inp = document.getElementById(c.inputId);
          const lbl = document.querySelector('label[for="' + c.inputId + '"]');
          pass = Boolean(inp && (lbl || inp.closest('label')));
        } else if (c.kind === 'style-min-px') {
          const el = document.querySelector(c.selector);
          if (el) {
            const val = parseFloat(getComputedStyle(el)[c.prop] || '0');
            pass = val >= c.min;
          }
        } else if (c.kind === 'contrast-min') {
          const el = document.querySelector(c.selector);
          const bg = document.querySelector(c.bgSelector) || document.body;
          if (el && bg) {
            const ratio = contrast(getComputedStyle(el).color, getComputedStyle(bg).backgroundColor);
            pass = ratio >= c.minRatio;
          }
        } else if (c.kind === 'fn-call') {
          if (typeof window.__testFn === 'function') {
            const out = String(window.__testFn(c.input) || '').toLowerCase();
            pass = out.includes(String(c.expectIncludes || '').toLowerCase());
          }
        }
        return { id: c.id, pass, message: pass ? c.passMsg : c.failMsg };
      } catch (err) {
        return { id: c.id, pass: false, message: 'Erro ao testar: ' + (err && err.message ? err.message : 'verifique a sintaxe') };
      }
    });
    parent.postMessage({ type: 'giuliamap-lab-result', runId: ${runId}, results }, '*');
  });
})();
</script>
</body>
</html>`
}

interface LessonLabSectionProps {
  moduleId: string
  lang: AppLang
  labState?: LabProgressEntry
  onUpdateLab: (
    moduleId: string,
    updater: (prev: LabProgressEntry) => LabProgressEntry,
    pointsDelta?: number,
  ) => void
}

const DEFAULT_LAB_STATE: LabProgressEntry = {
  editorAttempts: 0,
  editorSolved: false,
  quizSolvedIds: [],
  quizWrongIds: [],
}

export function LessonLabSection({
  moduleId,
  lang,
  labState,
  onUpdateLab,
}: LessonLabSectionProps) {
  const lab = LABS.find((l) => l.moduleId === moduleId)
  const state = labState ?? DEFAULT_LAB_STATE

  // Demo interactive states
  const [showWhyDemo, setShowWhyDemo] = useState(false)
  const [visionFilter, setVisionFilter] = useState<'normal' | 'low' | 'gray' | 'nomouse'>('normal')
  const [srTranscript, setSrTranscript] = useState<string | null>(null)
  const [badClicks, setBadClicks] = useState(0)
  const [goodClicks, setGoodClicks] = useState(0)
  const [goodKeysUsed, setGoodKeysUsed] = useState(false)
  const [badBoolLoading, setBadBoolLoading] = useState(true)
  const [badBoolError, setBadBoolError] = useState(true)
  const [goodUnionStatus, setGoodUnionStatus] = useState<'loading' | 'error' | 'success'>('loading')

  // Editor states
  const [code, setCode] = useState(() => state.editorCode ?? lab?.editor.starterCode ?? '')
  const [codeHistory, setCodeHistory] = useState<string[]>([])
  const [mobilePane, setMobilePane] = useState<'code' | 'preview'>('code')
  const [runId, setRunId] = useState(1)
  const [testResults, setTestResults] = useState<
    Array<{ id: string; pass: boolean; message: string }>
  >([])
  const [hintLevel, setHintLevel] = useState(0)
  const [reflection, setReflection] = useState(state.reflection ?? '')

  // Quiz states
  const [mcPick, setMcPick] = useState<Record<string, number>>({})
  const [bugPick, setBugPick] = useState<Record<string, number>>({})
  const [blankInput, setBlankInput] = useState<Record<string, string>>({})
  const [blankChecked, setBlankChecked] = useState<Record<string, boolean>>({})
  const [shortInput, setShortInput] = useState<Record<string, string>>({})
  const [shortChecked, setShortChecked] = useState<Record<string, boolean>>({})
  const [orderList, setOrderList] = useState<Record<string, string[]>>({})
  const [orderChecked, setOrderChecked] = useState<Record<string, boolean>>({})

  const latestRunIdRef = useRef(runId)
  useEffect(() => {
    latestRunIdRef.current = runId
  }, [runId])

  useEffect(() => {
    if (!lab) return
    const onMessage = (e: MessageEvent) => {
      const data = e.data as {
        type?: string
        runId?: number
        results?: Array<{ id: string; pass: boolean; message: string }>
      }
      if (!data || data.type !== 'giuliamap-lab-result') return
      if (data.runId !== latestRunIdRef.current) return
      const res = data.results ?? []
      setTestResults(res)
      const allPass = res.length > 0 && res.every((r) => r.pass)
      if (data.runId > 1) {
        onUpdateLab(
          moduleId,
          (prev) => {
            const nextAttempts = prev.editorAttempts + 1
            const alreadySolved = prev.editorSolved
            return {
              ...prev,
              editorAttempts: nextAttempts,
              editorSolved: alreadySolved || allPass,
              editorFirstTry: alreadySolved
                ? prev.editorFirstTry
                : allPass && nextAttempts === 1,
              editorCode: code,
            }
          },
          allPass && !state.editorSolved ? 5 : 0,
        )
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [lab, moduleId, code, state.editorSolved, onUpdateLab])

  if (!lab) return null

  const markDemoExplored = () => {
    if (state.demoExplored) return
    onUpdateLab(moduleId, (prev) => ({ ...prev, demoExplored: true }), 2)
  }

  const handleCodeChange = (next: string) => {
    setCodeHistory((h) => [...h.slice(-15), code])
    setCode(next)
    onUpdateLab(moduleId, (prev) => ({ ...prev, editorCode: next }))
  }

  const handleUndoCode = () => {
    if (codeHistory.length === 0) return
    const last = codeHistory[codeHistory.length - 1]
    setCodeHistory((h) => h.slice(0, -1))
    setCode(last)
  }

  const handleRunTests = () => {
    setRunId((n) => n + 1)
    setMobilePane('preview')
  }

  const visionStyle: React.CSSProperties =
    visionFilter === 'low'
      ? { filter: 'blur(1.4px) contrast(0.85)' }
      : visionFilter === 'gray'
        ? { filter: 'grayscale(100%)' }
        : {}

  const sandboxSrcDoc = buildSandboxedDoc(code, lab.editor.checks, runId)
  const solvedAllTests = testResults.length > 0 && testResults.every((r) => r.pass)

  return (
    <section
      className="card p-5 sm:p-6 flex flex-col gap-6 border-2 border-[var(--accent-sage)]/30"
      aria-labelledby="sec-lab"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="meta-light text-xs text-[var(--accent-sage)] flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5" />
            <span>{t(lang, 'labTitle')}</span>
          </span>
          <h2 id="sec-lab" className="text-xl sm:text-2xl font-bold mt-1">
            {lang === 'pt' ? lab.tituloPt : lab.tituloEn}
          </h2>
        </div>

        {state.editorSolved && (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {state.editorFirstTry
                ? lang === 'pt'
                  ? 'Acertou de primeira!'
                  : 'First-try pass!'
                : lang === 'pt'
                  ? 'Lab concluído'
                  : 'Lab solved'}
            </span>
          </span>
        )}
      </div>

      {/* ================= 15.1 DEMO "VEJA A DIFERENÇA" ================= */}
      <div className="card-subtle p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">
            {lang === 'pt' ? '1. Veja a diferença (antes e depois)' : '1. See the difference (before vs after)'}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(lab.demoType === 'a1-semantic' || lab.demoType === 'b1-ui') && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setVisionFilter((v) => (v === 'low' ? 'normal' : 'low'))
                    markDemoExplored()
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold min-h-[34px] cursor-pointer border ${
                    visionFilter === 'low'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 inline mr-1" />
                  <span>{lang === 'pt' ? 'Baixa visão' : 'Low vision'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVisionFilter((v) => (v === 'gray' ? 'normal' : 'gray'))
                    markDemoExplored()
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold min-h-[34px] cursor-pointer border ${
                    visionFilter === 'gray'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span>{lang === 'pt' ? 'Daltonismo / Sem cor' : 'Color-blind sim'}</span>
                </button>
              </>
            )}
            {lab.demoType === 'a1-semantic' && (
              <button
                type="button"
                onClick={() => {
                  setVisionFilter((v) => (v === 'nomouse' ? 'normal' : 'nomouse'))
                  markDemoExplored()
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold min-h-[34px] cursor-pointer border ${
                  visionFilter === 'nomouse'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                <span>{lang === 'pt' ? 'Simular sem mouse' : 'No-mouse mode'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Demo A1: <div> vs <button> */}
        {lab.demoType === 'a1-semantic' && (
          <div style={visionStyle} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl p-4 bg-[var(--bg-surface)] border border-[var(--accent-primary)]/40 flex flex-col gap-3">
              <span className="text-xs font-bold text-[var(--accent-primary)]">
                ❌ {lang === 'pt' ? 'Jeito ruim (<div> clicável)' : 'Bad way (clickable <div>)'}
              </span>
              <div
                onClick={() => {
                  if (visionFilter === 'nomouse') return
                  setBadClicks((c) => c + 1)
                  markDemoExplored()
                }}
                className={`px-4 py-3 rounded-xl bg-[var(--accent-primary)] text-white dark:text-[#141816] font-bold text-center text-sm select-none ${
                  visionFilter === 'nomouse' ? 'pointer-events-none opacity-80' : 'cursor-pointer'
                }`}
              >
                Enviar ({badClicks})
              </div>
              <ul className="text-xs text-[var(--text-secondary)] space-y-1">
                <li>Teclado (Tab / Enter / Espaço): ❌ não funciona</li>
                <li>Leitor de tela diria: &ldquo;texto solto: Enviar&rdquo; (não avisa que é botão!)</li>
                <li>Foco visível: ❌ não</li>
              </ul>
              <button
                type="button"
                onClick={() => {
                  setSrTranscript('Leitor de tela no jeito ruim: "Enviar" — sem anunciar que é clicável e inacessível pela tecla Tab.')
                  markDemoExplored()
                }}
                className="btn-ghost text-xs self-start -ml-2 min-h-[34px]"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Simular leitor de tela</span>
              </button>
            </div>

            <div className="rounded-xl p-4 bg-[var(--bg-surface)] border border-[var(--accent-sage)]/50 flex flex-col gap-3">
              <span className="text-xs font-bold text-[var(--accent-sage)]">
                ✅ {lang === 'pt' ? 'Jeito bom (<button> de verdade)' : 'Good way (real <button>)'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setGoodClicks((c) => c + 1)
                  markDemoExplored()
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setGoodKeysUsed(true)
                    markDemoExplored()
                  }
                }}
                className="px-4 py-3 rounded-xl bg-[var(--accent-sage)] text-white dark:text-[#141816] font-bold text-sm cursor-pointer focus-visible:ring-4 focus-visible:ring-[var(--accent-primary)]"
              >
                Enviar ({goodClicks})
              </button>
              <ul className="text-xs text-[var(--text-secondary)] space-y-1">
                <li>
                  Teclado (Tab / Enter / Espaço): ✅ funciona{' '}
                  {goodKeysUsed && <strong className="text-[var(--accent-sage)]">(você testou!)</strong>}
                </li>
                <li>Leitor de tela diria: &ldquo;botão, Enviar&rdquo;</li>
                <li>Foco visível: ✅ sim (tente apertar Tab!)</li>
              </ul>
              <button
                type="button"
                onClick={() => {
                  setSrTranscript('Leitor de tela no jeito bom: "Enviar, botão. Pressione Enter ou Espaço para ativar."')
                  markDemoExplored()
                }}
                className="btn-ghost text-xs self-start -ml-2 min-h-[34px]"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Simular leitor de tela</span>
              </button>
            </div>
          </div>
        )}

        {/* Demo B1: Low contrast cramped vs High contrast calm */}
        {lab.demoType === 'b1-ui' && (
          <div style={visionStyle} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl p-2 bg-white border border-gray-200 text-left">
              <span className="text-[11px] font-bold text-red-700 block mb-1">
                ❌ Jeito ruim (contraste 2.1:1 · 11px · apertado)
              </span>
              <p style={{ color: '#b5b5b5', fontSize: '11px', lineHeight: 1.2 }}>
                Aviso importante: seu prazo termina hoje às 18h. Revise antes de enviar.
              </p>
              <div className="flex gap-1 mt-1">
                <span className="px-2 py-0.5 text-[10px] bg-red-500 text-white rounded">Cancelar</span>
                <span className="px-2 py-0.5 text-[10px] bg-blue-500 text-white rounded">Salvar</span>
                <span className="px-2 py-0.5 text-[10px] bg-green-500 text-white rounded">Exportar</span>
              </div>
              <p className="text-xs text-gray-700 mt-2">
                Contraste: ❌ reprova WCAG AA · 3 cores gritando juntas
              </p>
            </div>

            <div className="rounded-xl p-5 bg-[#fffdf8] border border-[#dfd8c8] text-left flex flex-col gap-2.5">
              <span className="text-xs font-bold text-[#246349]">
                ✅ Jeito bom (contraste 11.4:1 · 16px · 1 ação principal)
              </span>
              <p style={{ color: '#262d27', fontSize: '16px', lineHeight: 1.55 }}>
                Seu prazo termina hoje às 18h. Revise antes de enviar.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="px-4 py-2 text-sm font-bold bg-[#c84b31] text-white rounded-xl">
                  Salvar agora
                </span>
                <span className="px-3 py-2 text-sm font-medium border border-[#c4baa5] text-[#1e241f] rounded-xl">
                  Cancelar
                </span>
              </div>
              <p className="text-xs text-[#246349] font-medium">
                Contraste: ✅ passa WCAG AAA · 1 foco claro
              </p>
            </div>
          </div>
        )}

        {/* Demo A2: 3 loose booleans vs Discriminated Union */}
        {lab.demoType === 'a2-ts' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl p-4 bg-[var(--bg-surface)] border border-[var(--accent-primary)]/40 flex flex-col gap-3">
              <span className="text-xs font-bold text-[var(--accent-primary)]">
                ❌ Jeito ruim (booleanos soltos)
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBadBoolLoading((v) => !v)
                    markDemoExplored()
                  }}
                  className="btn-secondary text-xs min-h-[34px] py-1"
                >
                  isLoading: {String(badBoolLoading)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBadBoolError((v) => !v)
                    markDemoExplored()
                  }}
                  className="btn-secondary text-xs min-h-[34px] py-1"
                >
                  isError: {String(badBoolError)}
                </button>
              </div>
              <div className="card-subtle p-3 text-xs font-mono">
                {badBoolLoading && <p>⏳ Carregando...</p>}
                {badBoolError && <p className="text-[var(--accent-primary)]">⚠️ Falha na rede!</p>}
                {badBoolLoading && badBoolError && (
                  <p className="mt-1 font-sans font-bold text-[var(--accent-primary)]">
                    Bug real: carregando E erro aparecendo ao mesmo tempo!
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl p-4 bg-[var(--bg-surface)] border border-[var(--accent-sage)]/50 flex flex-col gap-3">
              <span className="text-xs font-bold text-[var(--accent-sage)]">
                ✅ Jeito bom (1 único campo `status`)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['loading', 'error', 'success'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setGoodUnionStatus(st)
                      markDemoExplored()
                    }}
                    className={`px-2.5 py-1 rounded-lg font-mono text-xs min-h-[34px] cursor-pointer border ${
                      goodUnionStatus === st
                        ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] font-bold'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="card-subtle p-3 text-xs font-mono">
                {goodUnionStatus === 'loading' && '⏳ Carregando dados...'}
                {goodUnionStatus === 'error' && '⚠️ Erro: tente novamente.'}
                {goodUnionStatus === 'success' && '✅ Dados carregados com segurança!'}
              </div>
            </div>
          </div>
        )}

        {srTranscript && (
          <p
            role="status"
            className="rounded-xl p-3 bg-[var(--accent-slate-soft)] text-[var(--accent-slate)] text-xs sm:text-sm font-medium"
          >
            🗣️ {srTranscript}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowWhyDemo((v) => !v)
              markDemoExplored()
            }}
            className="btn-secondary text-xs"
            aria-expanded={showWhyDemo}
          >
            <HelpCircle className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>{lang === 'pt' ? 'Por que isso acontece?' : 'Why does this happen?'}</span>
          </button>
          {state.demoExplored && (
            <span className="text-xs font-mono text-[var(--accent-sage)]">
              ✓ {lang === 'pt' ? 'Demo explorada (+2 pts)' : 'Demo explored (+2 pts)'}
            </span>
          )}
        </div>

        {showWhyDemo && (
          <p className="text-sm text-[var(--text-primary)] bg-[var(--bg-surface)] rounded-xl p-3.5 border border-[var(--border-subtle)]">
            {lang === 'pt' ? lab.porQueAcontecePt : lab.porQueAconteceEn}
          </p>
        )}
      </div>

      {/* ================= 15.3 MINI EDITOR COM CORREÇÃO AUTOMÁTICA ================= */}
      <div className="card-subtle p-4 sm:p-5 flex flex-col gap-4">
        <div>
          <h3 className="text-base font-bold flex items-center gap-2">
            <Code2 className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>
              {lang === 'pt'
                ? '2. Mini editor com teste automático (roda isolado com segurança)'
                : '2. Interactive editor with auto-tests (sandboxed safely)'}
            </span>
          </h3>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            <strong className="text-[var(--text-primary)]">
              {lang === 'pt' ? 'Objetivo:' : 'Goal:'}
            </strong>{' '}
            {lang === 'pt' ? lab.editor.objetivoPt : lab.editor.objetivoEn}
          </p>
        </div>

        {/* Mobile pane switcher */}
        <div className="flex md:hidden gap-1.5">
          <button
            type="button"
            onClick={() => setMobilePane('code')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold min-h-[40px] cursor-pointer ${
              mobilePane === 'code'
                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            {lang === 'pt' ? 'Ver código' : 'Code'}
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold min-h-[40px] cursor-pointer ${
              mobilePane === 'preview'
                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            {lang === 'pt' ? 'Ver resultado' : 'Preview'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Code editor */}
          <div className={`${mobilePane === 'preview' ? 'hidden md:block' : 'block'}`}>
            <textarea
              aria-label="Editor de código do laboratório"
              value={code}
              onChange={(e) => handleCodeChange(e.target.value)}
              spellCheck={false}
              rows={13}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[#191d1a] text-[#eef2ec] font-mono text-xs sm:text-[13px] p-3.5 leading-relaxed"
            />
          </div>

          {/* Sandboxed live preview iframe (ZERO parent/network access!) */}
          <div className={`${mobilePane === 'code' ? 'hidden md:block' : 'block'}`}>
            <iframe
              key={runId}
              title="Pré-visualização isolada do laboratório"
              sandbox="allow-scripts"
              srcDoc={sandboxSrcDoc}
              className="w-full h-[270px] rounded-xl border border-[var(--border-strong)] bg-[#faf8f2]"
            />
          </div>
        </div>

        {/* Editor action bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleRunTests} className="btn-primary text-sm">
            <Play className="w-4 h-4" />
            <span>{t(lang, 'testCode')}</span>
          </button>

          <button
            type="button"
            onClick={handleUndoCode}
            disabled={codeHistory.length === 0}
            className="btn-secondary text-xs disabled:opacity-45"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>{t(lang, 'undo')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleCodeChange(lab.editor.starterCode)
              setTestResults([])
              setRunId((n) => n + 1)
            }}
            className="btn-secondary text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t(lang, 'resetExercise')}</span>
          </button>

          <button
            type="button"
            onClick={() => setHintLevel((lvl) => Math.min(3, lvl + 1))}
            className="btn-ghost text-xs ml-auto"
          >
            <Lightbulb className="w-4 h-4 text-[var(--accent-ochre)]" />
            <span>
              {hintLevel === 0
                ? lang === 'pt'
                  ? 'Pedir pista (1/3)'
                  : 'Hint (1/3)'
                : hintLevel === 1
                  ? lang === 'pt'
                    ? 'Pista maior (2/3)'
                    : 'Bigger hint (2/3)'
                  : lang === 'pt'
                    ? 'Ver resposta explicada (3/3)'
                    : 'Show explained solution (3/3)'}
            </span>
          </button>
        </div>

        {/* 3-level progressive hints */}
        {hintLevel >= 1 && (
          <div className="rounded-xl p-3.5 bg-[var(--accent-ochre-soft)] text-xs sm:text-sm text-[var(--text-primary)] flex flex-col gap-2">
            <p>{lab.editor.hints[0]}</p>
            {hintLevel >= 2 && lab.editor.hints[1] && <p>{lab.editor.hints[1]}</p>}
            {hintLevel >= 3 && (
              <div className="pt-2 border-t border-[var(--accent-ochre)]/30 flex flex-col gap-2">
                <p className="font-semibold">{lab.editor.solutionWhyPt}</p>
                <button
                  type="button"
                  onClick={() => {
                    handleCodeChange(lab.editor.solutionCode)
                    setRunId((n) => n + 1)
                  }}
                  className="btn-secondary text-xs self-start"
                >
                  <span>{lang === 'pt' ? 'Carregar resposta no editor' : 'Load solution in editor'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Automated test results */}
        {testResults.length > 0 && (
          <ul className="flex flex-col gap-2" aria-live="polite">
            {testResults.map((r) => (
              <li
                key={r.id}
                className={`rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium flex items-start gap-2 ${
                  r.pass
                    ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                    : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                }`}
              >
                {r.pass ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{r.message}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Cozy celebration + "Por que isso funcionou?" + Save to portfolio */}
        {(solvedAllTests || state.editorSolved) && (
          <div className="rounded-2xl p-4 bg-[var(--accent-sage-soft)] border border-[var(--accent-sage)]/40 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <img
                src={`${import.meta.env.BASE_URL}art/giulia-avatar.jpg`}
                alt=""
                className="w-11 h-11 rounded-xl object-cover border-2 border-[var(--accent-sage)]"
              />
              <div>
                <p className="font-bold text-sm sm:text-base text-[var(--text-primary)] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[var(--accent-sage)]" />
                  <span>
                    {lang === 'pt'
                      ? 'Mandou bem! Todos os testes passaram (+5 pts).'
                      : 'Nice work! Every test passed (+5 pts).'}
                  </span>
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {lang === 'pt'
                    ? 'Escreva 1 frase curta: por que isso funcionou?'
                    : 'Write 1 short sentence: why did that work?'}
                </p>
              </div>
            </div>

            <input
              type="text"
              value={reflection}
              onChange={(e) => {
                setReflection(e.target.value)
                onUpdateLab(moduleId, (prev) => ({ ...prev, reflection: e.target.value }))
              }}
              placeholder={
                lang === 'pt'
                  ? 'Ex.: Funcionou porque a tag nativa já entrega foco de teclado e semântica...'
                  : 'E.g. It worked because the native element provides keyboard focus...'
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
            />

            <button
              type="button"
              onClick={() =>
                onUpdateLab(moduleId, (prev) => ({
                  ...prev,
                  savedToPortfolio: !prev.savedToPortfolio,
                }))
              }
              className={state.savedToPortfolio ? 'btn-sage text-xs self-start' : 'btn-secondary text-xs self-start'}
            >
              {state.savedToPortfolio ? (
                <BookmarkCheck className="w-4 h-4" />
              ) : (
                <BookmarkPlus className="w-4 h-4" />
              )}
              <span>
                {state.savedToPortfolio ? t(lang, 'savedToPortfolio') : t(lang, 'saveToPortfolio')}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* ================= 15.4 MULTI-TYPE AUTO-GRADED EXERCISES ================= */}
      <div className="flex flex-col gap-4">
        <h3 className="text-base font-bold">
          {lang === 'pt' ? '3. Exercícios rápidos com explicação' : '3. Quick auto-checked exercises'}
        </h3>

        {lab.quizzes.map((q) => {
          if (q.type === 'multiple-choice') {
            const chosenIdx = mcPick[q.id]
            return (
              <div key={q.id} className="card-subtle p-4 flex flex-col gap-2.5">
                <p className="text-sm font-bold">{q.enunciado}</p>
                <div className="flex flex-col gap-2">
                  {q.options.map((opt, idx) => {
                    const selected = chosenIdx === idx
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setMcPick((p) => ({ ...p, [q.id]: idx }))
                          onUpdateLab(
                            moduleId,
                            (prev) => ({
                              ...prev,
                              quizSolvedIds: opt.correct
                                ? Array.from(new Set([...prev.quizSolvedIds, q.id]))
                                : prev.quizSolvedIds,
                              quizWrongIds: !opt.correct
                                ? Array.from(new Set([...prev.quizWrongIds, q.id]))
                                : prev.quizWrongIds.filter((x) => x !== q.id),
                            }),
                            opt.correct && !state.quizSolvedIds.includes(q.id) ? 2 : 0,
                          )
                        }}
                        className={`text-left p-3 rounded-xl border text-xs sm:text-sm cursor-pointer transition-colors ${
                          selected
                            ? opt.correct
                              ? 'bg-[var(--accent-sage-soft)] border-[var(--accent-sage)] text-[var(--text-primary)]'
                              : 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span className="font-mono">{opt.label}</span>
                        {selected && (
                          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                            {opt.correct ? '✅ ' : '❌ '}
                            {opt.why}
                          </p>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          }

          if (q.type === 'find-bug') {
            const picked = bugPick[q.id]
            return (
              <div key={q.id} className="card-subtle p-4 flex flex-col gap-2.5">
                <p className="text-sm font-bold">{q.enunciado}</p>
                <div className="rounded-xl overflow-hidden border border-[var(--border-strong)] bg-[#191d1a]">
                  {q.lines.map((line, idx) => {
                    const isPicked = picked === idx
                    const isBug = idx === q.bugLineIndex
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setBugPick((p) => ({ ...p, [q.id]: idx }))
                          if (isBug && !state.quizSolvedIds.includes(q.id)) {
                            onUpdateLab(
                              moduleId,
                              (prev) => ({
                                ...prev,
                                quizSolvedIds: [...prev.quizSolvedIds, q.id],
                              }),
                              2,
                            )
                          }
                        }}
                        className={`w-full text-left px-3 py-2 font-mono text-xs flex items-center gap-3 cursor-pointer border-b border-white/10 last:border-0 ${
                          isPicked
                            ? isBug
                              ? 'bg-[#246349] text-white'
                              : 'bg-[#8f3020] text-white'
                            : 'text-[#eef2ec] hover:bg-white/10'
                        }`}
                      >
                        <span className="opacity-50 w-4">{idx + 1}</span>
                        <span>{line}</span>
                      </button>
                    )
                  })}
                </div>
                {picked !== undefined && (
                  <p className="text-xs sm:text-sm text-[var(--text-primary)]">
                    {picked === q.bugLineIndex ? '✅ Acertou! ' : '❌ Tente outra linha — '}
                    {picked === q.bugLineIndex
                      ? q.explanation
                      : 'procure qual linha cria uma ação clicável usando uma tag genérica.'}
                  </p>
                )}
              </div>
            )
          }

          if (q.type === 'order-steps') {
            const items = orderList[q.id] ?? [...q.steps].reverse()
            const move = (idx: number, dir: -1 | 1) => {
              const target = idx + dir
              if (target < 0 || target >= items.length) return
              const copy = [...items]
              const tmp = copy[idx]
              copy[idx] = copy[target]
              copy[target] = tmp
              setOrderList((p) => ({ ...p, [q.id]: copy }))
              setOrderChecked((p) => ({ ...p, [q.id]: false }))
            }
            const isExactOrder = items.every((val, i) => val === q.steps[i])
            return (
              <div key={q.id} className="card-subtle p-4 flex flex-col gap-2.5">
                <p className="text-sm font-bold">{q.enunciado}</p>
                <div className="flex flex-col gap-2">
                  {items.map((st, idx) => (
                    <div
                      key={st}
                      className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs sm:text-sm"
                    >
                      <span>{st}</span>
                      <div className="flex gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => move(idx, -1)}
                          className="btn-ghost px-2 min-h-[34px] text-xs"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                          <span>Subir</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => move(idx, 1)}
                          className="btn-ghost px-2 min-h-[34px] text-xs"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                          <span>Descer</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOrderChecked((p) => ({ ...p, [q.id]: true }))
                    if (isExactOrder && !state.quizSolvedIds.includes(q.id)) {
                      onUpdateLab(
                        moduleId,
                        (prev) => ({
                          ...prev,
                          quizSolvedIds: [...prev.quizSolvedIds, q.id],
                        }),
                        2,
                      )
                    }
                  }}
                  className="btn-secondary text-xs self-start"
                >
                  <span>Conferir ordem</span>
                </button>
                {orderChecked[q.id] && (
                  <p className="text-xs font-medium">
                    {isExactOrder
                      ? '✅ Perfeito! Primeiro o foco principal, depois agrupamento com respiro e validação de contraste.'
                      : '❌ Quase lá! Dica: antes de ajustar detalhes de contraste, precisamos saber qual é a ação principal da tela.'}
                  </p>
                )}
              </div>
            )
          }

          if (q.type === 'fill-blank') {
            const val = blankInput[q.id] ?? ''
            const checked = blankChecked[q.id]
            const correct = q.acceptedAnswers.some(
              (a) => a.toLowerCase() === val.trim().toLowerCase(),
            )
            return (
              <div key={q.id} className="card-subtle p-4 flex flex-col gap-2.5">
                <p className="text-sm font-bold">{q.enunciado}</p>
                <code className="block p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
                  {q.codeTemplate}
                </code>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => {
                      setBlankInput((p) => ({ ...p, [q.id]: e.target.value }))
                      setBlankChecked((p) => ({ ...p, [q.id]: false }))
                    }}
                    placeholder="Digite a palavra que completa _____"
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setBlankChecked((p) => ({ ...p, [q.id]: true }))
                      if (correct && !state.quizSolvedIds.includes(q.id)) {
                        onUpdateLab(
                          moduleId,
                          (prev) => ({
                            ...prev,
                            quizSolvedIds: [...prev.quizSolvedIds, q.id],
                          }),
                          2,
                        )
                      }
                    }}
                    className="btn-secondary text-xs"
                  >
                    <span>Conferir resposta</span>
                  </button>
                </div>
                {checked && (
                  <p className="text-xs sm:text-sm">
                    {correct ? '✅ Boa! ' : '❌ Quase. Dica: começa com "u" e obriga checar antes de usar. '}
                    {q.explanation}
                  </p>
                )}
              </div>
            )
          }

          // short-answer with honest keyword check & uncertainty fallback
          const ans = shortInput[q.id] ?? ''
          const checked = shortChecked[q.id]
          const norm = ans.toLowerCase()
          const matchedCount = q.expectedKeywords.filter((k) => norm.includes(k)).length
          return (
            <div key={q.id} className="card-subtle p-4 flex flex-col gap-2.5">
              <p className="text-sm font-bold">{q.enunciado}</p>
              <textarea
                rows={2}
                value={ans}
                onChange={(e) => {
                  setShortInput((p) => ({ ...p, [q.id]: e.target.value }))
                  setShortChecked((p) => ({ ...p, [q.id]: false }))
                }}
                placeholder="Escreva com suas palavras..."
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-sm"
              />
              <button
                type="button"
                onClick={() => setShortChecked((p) => ({ ...p, [q.id]: true }))}
                className="btn-secondary text-xs self-start"
              >
                <span>Avaliar minha resposta</span>
              </button>
              {checked && (
                <div className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs sm:text-sm flex flex-col gap-1.5">
                  {matchedCount >= 2 ? (
                    <p className="font-semibold text-[var(--accent-sage)]">
                      ✅ Muito bom! Você captou a ideia central sobre leitores de tela pularem enfeites visuais.
                    </p>
                  ) : (
                    <p className="font-semibold text-[var(--accent-ochre)]">
                      🤔 Não tenho certeza automática sobre sua frase (não vou inventar nota!). Compare com este bom exemplo:
                    </p>
                  )}
                  <p className="text-[var(--text-secondary)]">
                    <strong>Exemplo de boa resposta:</strong> {q.goodExample}
                  </p>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
