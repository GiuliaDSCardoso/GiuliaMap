import { ListTree, Network } from 'lucide-react'
import { useEffect, useId, useState } from 'react'

interface MermaidDiagramProps {
  chart: string
  accessibleOutline: string[]
  isDark: boolean
}

export function MermaidDiagram({ chart, accessibleOutline, isDark }: MermaidDiagramProps) {
  const reactId = useId().replace(/:/g, '')
  const [svg, setSvg] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'diagram' | 'outline'>('diagram')

  useEffect(() => {
    if (viewMode !== 'diagram') return
    let cancelled = false

    async function renderChart() {
      try {
        if ('fonts' in document) {
          await document.fonts.ready
        }
        const mermaid = (await import('mermaid')).default
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'loose',
          theme: isDark ? 'dark' : 'base',
          htmlLabels: false,
          markdownAutoWrap: false,
          flowchart: {
            htmlLabels: false,
            useMaxWidth: true,
            wrappingWidth: 420,
            padding: 18,
            nodeSpacing: 26,
            rankSpacing: 44,
          },
          themeVariables: isDark
            ? {
                primaryColor: '#2c2722',
                primaryTextColor: '#f4f1eb',
                primaryBorderColor: '#eb7e52',
                lineColor: '#968f83',
                secondaryColor: '#192d26',
                tertiaryColor: '#192634',
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '14px',
              }
            : {
                primaryColor: '#f9ebe4',
                primaryTextColor: '#1c1917',
                primaryBorderColor: '#b84a22',
                lineColor: '#78716c',
                secondaryColor: '#e6f3ee',
                tertiaryColor: '#e6eff7',
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '14px',
              },
        })
        const { svg: renderedSvg } = await mermaid.render(`m-${reactId}-${Date.now()}`, chart)
        if (!cancelled) {
          setSvg(renderedSvg)
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setError('Não foi possível renderizar o diagrama visual. Veja o resumo estruturado abaixo.')
        }
      }
    }

    renderChart()
    return () => {
      cancelled = true
    }
  }, [chart, isDark, reactId, viewMode])

  return (
    <div className="card-subtle p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
          Diagrama interativo (Mermaid)
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode('diagram')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'diagram'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            Mapa visual
          </button>
          <button
            type="button"
            onClick={() => setViewMode('outline')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'outline'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            <ListTree className="w-3.5 h-3.5" />
            Texto acessível
          </button>
        </div>
      </div>

      {viewMode === 'diagram' && !error ? (
        <div className="overflow-x-auto bg-[var(--bg-surface)] rounded-xl border border-[var(--border-subtle)] p-4">
          {svg ? (
            <div
              className="min-w-[560px] sm:min-w-0 [&_svg]:w-full [&_svg]:max-w-full [&_svg]:h-auto [&_svg]:block [&_svg]:mx-auto"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <p className="text-sm text-[var(--text-muted)] py-6 text-center">
              Carregando mapa mental…
            </p>
          )}
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] rounded-xl border border-[var(--border-subtle)] p-4">
          {error && <p className="text-xs text-[var(--accent-ochre)] mb-2">{error}</p>}
          <ul className="space-y-2 text-sm text-[var(--text-primary)] list-disc pl-5">
            {accessibleOutline.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
