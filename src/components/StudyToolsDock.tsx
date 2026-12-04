import {
  BookOpen,
  Eraser,
  Eye,
  EyeOff,
  GripVertical,
  Highlighter,
  NotebookPen,
  Pen,
  Settings2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type {
  AppLang,
  HighlightColorId,
  PageHighlight,
  PageNotebookEntry,
  PenStroke,
} from '../content/types'

export const HIGHLIGHT_PALETTE: Array<{
  id: HighlightColorId
  namePt: string
  bg: string
  border: string
  dot: string
}> = [
  { id: 'yellow', namePt: 'Amarelo', bg: 'rgba(250, 214, 92, 0.45)', border: '#d9a416', dot: '#f0c43c' },
  { id: 'blue', namePt: 'Azul', bg: 'rgba(123, 189, 224, 0.42)', border: '#3d87ad', dot: '#6ab1d6' },
  { id: 'pink', namePt: 'Rosa', bg: 'rgba(242, 148, 165, 0.42)', border: '#c95c70', dot: '#eb8396' },
  { id: 'green', namePt: 'Verde', bg: 'rgba(130, 207, 166, 0.42)', border: '#2e855a', dot: '#69c293' },
  { id: 'purple', namePt: 'Lilás', bg: 'rgba(186, 158, 232, 0.42)', border: '#7b5cb0', dot: '#a889db' },
]

const PEN_COLORS = [
  { hex: '#c84b31', label: 'Coral' },
  { hex: '#246349', label: 'Pinho' },
  { hex: '#26596b', label: 'Azul' },
  { hex: '#8c5a0b', label: 'Ocre' },
  { hex: '#1e241f', label: 'Escuro' },
]

interface StudyToolsDockProps {
  lang: AppLang
  pageKey: string
  pageLabel: string
  highlightMeanings: Record<HighlightColorId, string>
  pageHighlights: PageHighlight[]
  pageNotebook?: PageNotebookEntry
  pageStrokes: PenStroke[]
  savedPos?: { x: number; y: number }
  hidden?: boolean
  onHide: () => void
  onSavePos: (pos: { x: number; y: number }) => void
  onUpdateMeaning: (color: HighlightColorId, label: string) => void
  onAddHighlight: (hl: Omit<PageHighlight, 'id' | 'createdAt'>) => void
  onRemoveHighlight: (id: string) => void
  onReplacePageHighlights: (pageKey: string, nextHighlights: PageHighlight[]) => void
  onUpdatePageNotebook: (pageKey: string, pageLabel: string, content: string) => void
  onUpdatePageStrokes: (pageKey: string, strokes: PenStroke[]) => void
  onOpenAllAnnotations: () => void
}

type ActiveTool = 'none' | 'pen' | 'highlighter' | 'notebook'

export function StudyToolsDock({
  lang,
  pageKey,
  pageLabel,
  highlightMeanings,
  pageHighlights,
  pageNotebook,
  pageStrokes,
  savedPos,
  hidden = false,
  onHide,
  onSavePos,
  onUpdateMeaning,
  onAddHighlight,
  onRemoveHighlight,
  onReplacePageHighlights,
  onUpdatePageNotebook,
  onUpdatePageStrokes,
  onOpenAllAnnotations,
}: StudyToolsDockProps) {
  const [tool, setTool] = useState<ActiveTool>('none')
  const [hlColor, setHlColor] = useState<HighlightColorId>('yellow')
  const [hlEraserMode, setHlEraserMode] = useState(false)
  const [hlUndoStack, setHlUndoStack] = useState<PageHighlight[][]>([])
  const [editingMeanings, setEditingMeanings] = useState(false)
  const [penColor, setPenColor] = useState('#c84b31')
  const [penWidth, setPenWidth] = useState(3)
  const [showInk, setShowInk] = useState(true)
  const [hlFeedback, setHlFeedback] = useState<string | null>(null)
  const [pendingSelection, setPendingSelection] = useState<string>('')

  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (savedPos) return savedPos
    if (typeof window !== 'undefined') {
      const isDesktop = window.innerWidth >= 768
      return {
        x: isDesktop ? 284 : 12,
        y: Math.max(72, window.innerHeight - (isDesktop ? 76 : 136)),
      }
    }
    return { x: 16, y: 500 }
  })

  const dragRef = useRef<{
    dragging: boolean
    moved: boolean
    captured: boolean
    startX: number
    startY: number
    origX: number
    origY: number
    latestX: number
    latestY: number
  }>({
    dragging: false,
    moved: false,
    captured: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    latestX: 0,
    latestY: 0,
  })

  const clampDockPos = (x: number, y: number) => {
    if (typeof window === 'undefined') return { x, y }
    const pillW = Math.min(390, window.innerWidth - 24)
    const pillH = 54
    const bottomSafe = window.innerWidth < 768 ? 78 : 16
    const topSafe = window.innerWidth < 768 ? 66 : 14
    return {
      x: Math.max(12, Math.min(x, window.innerWidth - pillW - 12)),
      y: Math.max(topSafe, Math.min(y, window.innerHeight - pillH - bottomSafe)),
    }
  }

  useEffect(() => {
    const onResize = () => setPos((p) => clampDockPos(p.x, p.y))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const onDragStart = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    dragRef.current = {
      dragging: true,
      moved: false,
      captured: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      latestX: pos.x,
      latestY: pos.y,
    }
  }

  const onDragMove = (e: React.PointerEvent) => {
    if (!dragRef.current.dragging) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    if (!dragRef.current.moved) {
      if (Math.abs(dx) <= 6 && Math.abs(dy) <= 6) return
      dragRef.current.moved = true
      if (!dragRef.current.captured) {
        try {
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
          dragRef.current.captured = true
        } catch {
          // ignore if capture unavailable
        }
      }
    }
    const next = clampDockPos(dragRef.current.origX + dx, dragRef.current.origY + dy)
    dragRef.current.latestX = next.x
    dragRef.current.latestY = next.y
    setPos(next)
  }

  const onDragEnd = (e: React.PointerEvent) => {
    if (!dragRef.current.dragging) return
    const wasMoved = dragRef.current.moved
    const wasCaptured = dragRef.current.captured
    dragRef.current.dragging = false
    dragRef.current.captured = false
    if (wasCaptured) {
      try {
        ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
      } catch {
        // ignore
      }
    }
    if (wasMoved) {
      onSavePos({ x: dragRef.current.latestX, y: dragRef.current.latestY })
      window.setTimeout(() => {
        dragRef.current.moved = false
      }, 0)
    } else {
      dragRef.current.moved = false
    }
  }

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef<{ active: boolean; current: PenStroke | null }>({
    active: false,
    current: null,
  })
  const strokesRef = useRef<PenStroke[]>(pageStrokes)
  strokesRef.current = pageStrokes

  // Sync visual highlights inside #main-content whenever pageHighlights change
  useEffect(() => {
    const root = document.getElementById('main-content')
    if (!root) return

    // Remove previously injected highlight wrappers
    root.querySelectorAll('mark[data-gm-hl]').forEach((mark) => {
      const parent = mark.parentNode
      if (!parent) return
      while (mark.firstChild) parent.insertBefore(mark.firstChild, mark)
      parent.removeChild(mark)
      parent.normalize()
    })

    if (pageHighlights.length === 0) return

    for (const hl of pageHighlights) {
      const needle = hl.text.trim()
      if (needle.length < 3) continue
      const pal = HIGHLIGHT_PALETTE.find((p) => p.id === hl.color) ?? HIGHLIGHT_PALETTE[0]
      const meaning = highlightMeanings[hl.color] || pal.namePt

      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parentEl = node.parentElement
          if (!parentEl) return NodeFilter.FILTER_REJECT
          if (
            parentEl.closest(
              'textarea, input, script, style, code, pre, button.glossary-term, mark[data-gm-hl]',
            )
          ) {
            return NodeFilter.FILTER_REJECT
          }
          return node.nodeValue && node.nodeValue.includes(needle)
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_SKIP
        },
      })

      const textNode = walker.nextNode() as Text | null
      if (!textNode || !textNode.nodeValue) continue
      const idx = textNode.nodeValue.indexOf(needle)
      if (idx === -1) continue

      const range = document.createRange()
      range.setStart(textNode, idx)
      range.setEnd(textNode, idx + needle.length)

      const mark = document.createElement('mark')
      mark.setAttribute('data-gm-hl', hl.id)
      mark.setAttribute(
        'title',
        hlEraserMode
          ? `Clique para apagar este grifo (${meaning})`
          : `${meaning}${hl.note ? ` — ${hl.note}` : ''}`,
      )
      mark.style.backgroundColor = pal.bg
      mark.style.borderBottom = `2px solid ${pal.border}`
      mark.style.borderRadius = '4px'
      mark.style.padding = '0 2px'
      mark.style.color = 'inherit'
      if (tool === 'highlighter' && hlEraserMode) {
        mark.style.outline = `2px dashed ${pal.border}`
        mark.style.cursor = 'pointer'
      }

      try {
        range.surroundContents(mark)
      } catch {
        // Skip complex cross-element ranges gracefully
      }
    }
  }, [pageHighlights, highlightMeanings, pageKey, tool, hlEraserMode])

  // Eraser click-to-remove on highlighted marks + Ctrl+Z / Cmd+Z shortcut for Highlighter & Pen!
  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (tool !== 'highlighter' || !hlEraserMode) return
      const target = e.target as HTMLElement | null
      const mark = target?.closest('mark[data-gm-hl]') as HTMLElement | null
      if (!mark) return
      const hlId = mark.getAttribute('data-gm-hl')
      if (!hlId) return
      e.preventDefault()
      e.stopPropagation()
      setHlUndoStack((st) => [...st.slice(-15), pageHighlights])
      onRemoveHighlight(hlId)
      setHlFeedback('Grifo apagado! Aperte Ctrl+Z para voltar.')
      window.setTimeout(() => setHlFeedback(null), 3200)
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const isUndoKey = (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z'
      if (!isUndoKey) return
      const activeTag = (document.activeElement?.tagName ?? '').toLowerCase()
      if (activeTag === 'input' || activeTag === 'textarea' || (document.activeElement as HTMLElement)?.isContentEditable) {
        return
      }

      if (tool === 'pen' && strokesRef.current.length > 0) {
        e.preventDefault()
        onUpdatePageStrokes(pageKey, strokesRef.current.slice(0, -1))
        return
      }

      if (hlUndoStack.length > 0) {
        e.preventDefault()
        const prevSnapshot = hlUndoStack[hlUndoStack.length - 1]
        setHlUndoStack((st) => st.slice(0, -1))
        onReplacePageHighlights(pageKey, prevSnapshot)
        setHlFeedback('Última ação desfeita (Ctrl+Z)!')
        window.setTimeout(() => setHlFeedback(null), 2800)
        return
      }

      if (tool === 'highlighter' && pageHighlights.length > 0) {
        e.preventDefault()
        setHlUndoStack((st) => [...st.slice(-15), pageHighlights])
        onRemoveHighlight(pageHighlights[pageHighlights.length - 1].id)
        setHlFeedback('Último grifo removido (Ctrl+Z)!')
        window.setTimeout(() => setHlFeedback(null), 2800)
      }
    }

    document.addEventListener('click', onDocumentClick, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('click', onDocumentClick, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [tool, hlEraserMode, pageHighlights, hlUndoStack, pageKey, onRemoveHighlight, onReplacePageHighlights, onUpdatePageStrokes])

  // Watch text selection when Highlighter tool is open
  useEffect(() => {
    if (tool !== 'highlighter') {
      setPendingSelection('')
      return
    }
    const onSelectionChange = () => {
      const sel = window.getSelection()?.toString().trim() ?? ''
      if (sel.length >= 3 && sel.length <= 500) {
        setPendingSelection(sel)
      }
    }
    const onPointerUp = () => {
      const selObj = window.getSelection()
      const sel = selObj?.toString().trim() ?? ''
      if (sel.length >= 3 && sel.length <= 500) {
        const anchorNode = selObj?.anchorNode
        const mainEl = document.getElementById('main-content')
        if (mainEl && anchorNode && mainEl.contains(anchorNode)) {
          setPendingSelection(sel)
        }
      }
    }
    document.addEventListener('selectionchange', onSelectionChange)
    document.addEventListener('mouseup', onPointerUp)
    document.addEventListener('touchend', onPointerUp)
    return () => {
      document.removeEventListener('selectionchange', onSelectionChange)
      document.removeEventListener('mouseup', onPointerUp)
      document.removeEventListener('touchend', onPointerUp)
    }
  }, [tool])

  const commitHighlight = (textToSave?: string) => {
    const clean = (textToSave ?? pendingSelection).trim()
    if (clean.length < 3) {
      setHlFeedback(
        lang === 'pt'
          ? 'Selecione um trecho de texto na página primeiro.'
          : 'Select some text on the page first.',
      )
      return
    }
    setHlUndoStack((st) => [...st.slice(-15), pageHighlights])
    setHlEraserMode(false)
    onAddHighlight({
      pageKey,
      pageLabel,
      text: clean,
      color: hlColor,
    })
    window.getSelection()?.removeAllRanges()
    setPendingSelection('')
    setHlFeedback(
      lang === 'pt'
        ? `Grifado como "${highlightMeanings[hlColor]}"! (Ctrl+Z para voltar)`
        : `Highlighted as "${highlightMeanings[hlColor]}"! (Ctrl+Z to undo)`,
    )
    window.setTimeout(() => setHlFeedback(null), 3200)
  }

  const handleUndoHighlightClick = () => {
    if (hlUndoStack.length > 0) {
      const prevSnapshot = hlUndoStack[hlUndoStack.length - 1]
      setHlUndoStack((st) => st.slice(0, -1))
      onReplacePageHighlights(pageKey, prevSnapshot)
      setHlFeedback('Última ação desfeita!')
      window.setTimeout(() => setHlFeedback(null), 2600)
      return
    }
    if (pageHighlights.length > 0) {
      setHlUndoStack((st) => [...st.slice(-15), pageHighlights])
      onRemoveHighlight(pageHighlights[pageHighlights.length - 1].id)
      setHlFeedback('Último grifo removido!')
      window.setTimeout(() => setHlFeedback(null), 2600)
    }
  }

  const handleEraseOneHighlight = (id: string) => {
    setHlUndoStack((st) => [...st.slice(-15), pageHighlights])
    onRemoveHighlight(id)
    setHlFeedback('Grifo apagado! Clique em Voltar ou aperte Ctrl+Z se quiser desfazer.')
    window.setTimeout(() => setHlFeedback(null), 3000)
  }

  const handleClearAllPageHighlights = () => {
    if (pageHighlights.length === 0) return
    setHlUndoStack((st) => [...st.slice(-15), pageHighlights])
    onReplacePageHighlights(pageKey, [])
    setHlFeedback('Todos os grifos desta página foram apagados (Ctrl+Z para voltar).')
    window.setTimeout(() => setHlFeedback(null), 3200)
  }

  // Render pen strokes onto the per-page overlay canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resizeAndDraw = () => {
      const dpr = window.devicePixelRatio || 1
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      if (!showInk) return
      const drawList = drawingRef.current.current
        ? [...strokesRef.current, drawingRef.current.current]
        : strokesRef.current
      for (const stroke of drawList) {
        if (stroke.points.length < 2) continue
        ctx.beginPath()
        ctx.strokeStyle = stroke.color
        ctx.lineWidth = stroke.width
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        const [x0, y0] = stroke.points[0]
        ctx.moveTo(x0 * w, y0 * h)
        for (let i = 1; i < stroke.points.length; i++) {
          const [xi, yi] = stroke.points[i]
          ctx.lineTo(xi * w, yi * h)
        }
        ctx.stroke()
      }
    }
    resizeAndDraw()
    window.addEventListener('resize', resizeAndDraw)
    return () => window.removeEventListener('resize', resizeAndDraw)
  }, [pageStrokes, showInk, pageKey, tool])

  const redrawLive = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = window.innerWidth
    const h = window.innerHeight
    const dpr = window.devicePixelRatio || 1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    if (!showInk) return
    const drawList = drawingRef.current.current
      ? [...strokesRef.current, drawingRef.current.current]
      : strokesRef.current
    for (const stroke of drawList) {
      if (stroke.points.length < 2) continue
      ctx.beginPath()
      ctx.strokeStyle = stroke.color
      ctx.lineWidth = stroke.width
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.moveTo(stroke.points[0][0] * w, stroke.points[0][1] * h)
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i][0] * w, stroke.points[i][1] * h)
      }
      ctx.stroke()
    }
  }

  const handleCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool !== 'pen') return
    e.currentTarget.setPointerCapture(e.pointerId)
    const nx = e.clientX / window.innerWidth
    const ny = e.clientY / window.innerHeight
    drawingRef.current = {
      active: true,
      current: {
        id: `st-${Date.now()}`,
        color: penColor,
        width: penWidth,
        points: [[nx, ny]],
      },
    }
    setShowInk(true)
  }

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current.active || !drawingRef.current.current) return
    const nx = e.clientX / window.innerWidth
    const ny = e.clientY / window.innerHeight
    drawingRef.current.current.points.push([nx, ny])
    redrawLive()
  }

  const handleCanvasUp = () => {
    if (!drawingRef.current.active || !drawingRef.current.current) return
    const finished = drawingRef.current.current
    drawingRef.current = { active: false, current: null }
    if (finished.points.length >= 2) {
      onUpdatePageStrokes(pageKey, [...strokesRef.current, finished])
    }
  }

  const hasPageActivity =
    pageHighlights.length > 0 || Boolean(pageNotebook?.content.trim()) || pageStrokes.length > 0

  const activeTool: ActiveTool = hidden ? 'none' : tool
  const clamped = clampDockPos(pos.x, pos.y)
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const openBelow = clamped.y < vh * 0.45
  const popoverW = Math.min(360, vw - 24)
  const popoverAbsLeft = Math.max(12, Math.min(clamped.x, vw - popoverW - 12))
  const popoverStyle: React.CSSProperties = {
    left: `${popoverAbsLeft - clamped.x}px`,
    width: `${popoverW}px`,
  }

  const popoverPosClass = `absolute z-45 ${openBelow ? 'top-full mt-2' : 'bottom-full mb-2'}`

  return (
    <>
      {/* Per-page Freehand Ink Canvas */}
      {(pageStrokes.length > 0 || activeTool === 'pen') && (
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasDown}
          onPointerMove={handleCanvasMove}
          onPointerUp={handleCanvasUp}
          onPointerCancel={handleCanvasUp}
          aria-label={lang === 'pt' ? 'Camada de caneta desta página' : 'Page ink layer'}
          className={`fixed inset-0 w-screen h-dvh z-35 ${
            activeTool === 'pen' ? 'pointer-events-auto cursor-crosshair touch-none' : 'pointer-events-none'
          }`}
        />
      )}

      {/* Draggable Floating Study Tools Bar — move anywhere like Pomodoro, or hide! */}
      {!hidden && (
      <div
        aria-label={lang === 'pt' ? 'Ferramentas de estudo da página' : 'Page study tools'}
        style={{ position: 'fixed', left: `${clamped.x}px`, top: `${clamped.y}px`, zIndex: 44 }}
      >
        {/* Expanded Tool Popover Panel */}
        {activeTool === 'pen' && (
          <div
            style={popoverStyle}
            className={`${popoverPosClass} card p-3.5 shadow-2xl border-[var(--border-strong)] flex flex-col gap-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Pen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>
                  {lang === 'pt' ? `Caneta · ${pageLabel}` : `Pen · ${pageLabel}`}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setTool('none')}
                className="px-2 py-1 rounded-lg text-xs text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1 cursor-pointer min-h-[32px]"
              >
                <X className="w-3.5 h-3.5" />
                <span>{lang === 'pt' ? 'Parar' : 'Done'}</span>
              </button>
            </div>

            <p className="text-[11px] text-[var(--text-secondary)]">
              {lang === 'pt'
                ? 'Rabisco livre salvo só para esta página. Clique em "Parar" para voltar a clicar nos botões.'
                : 'Freehand ink saved only for this page. Tap "Done" to resume clicking buttons.'}
            </p>

            {/* Ink colors */}
            <div className="flex items-center gap-2 flex-wrap">
              {PEN_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setPenColor(c.hex)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer min-h-[32px] ${
                    penColor === c.hex
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full inline-block border border-black/20"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>

            {/* Stroke width */}
            <div className="flex items-center gap-2">
              {[
                { w: 2, label: 'Fina' },
                { w: 4, label: 'Média' },
                { w: 7, label: 'Grossa' },
              ].map((s) => (
                <button
                  key={s.w}
                  type="button"
                  onClick={() => setPenWidth(s.w)}
                  className={`flex-1 py-1 rounded-lg text-xs font-semibold border cursor-pointer min-h-[34px] ${
                    penWidth === s.w
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Undo / Visibility / Clear */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={pageStrokes.length === 0}
                onClick={() => onUpdatePageStrokes(pageKey, pageStrokes.slice(0, -1))}
                className="btn-secondary text-xs min-h-[36px] py-1 px-2.5 disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Desfazer traço</span>
              </button>

              <button
                type="button"
                onClick={() => setShowInk((v) => !v)}
                className="btn-secondary text-xs min-h-[36px] py-1 px-2.5"
              >
                {showInk ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showInk ? 'Esconder' : 'Mostrar'}</span>
              </button>

              {pageStrokes.length > 0 && (
                <button
                  type="button"
                  onClick={() => onUpdatePageStrokes(pageKey, [])}
                  className="btn-ghost text-xs min-h-[36px] py-1 px-2 text-[var(--accent-primary)]"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>
        )}

        {activeTool === 'highlighter' && (
          <div
            style={popoverStyle}
            className={`${popoverPosClass} card p-3.5 shadow-2xl border-[var(--border-strong)] max-h-[68dvh] overflow-y-auto flex flex-col gap-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Highlighter className="w-3.5 h-3.5 text-[var(--accent-ochre)]" />
                <span>{lang === 'pt' ? 'Marca-texto com significado' : 'Color highlighter'}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setHlEraserMode(false)
                  setTool('none')
                }}
                className="px-2 py-1 rounded-lg text-xs text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1 cursor-pointer min-h-[32px]"
              >
                <X className="w-3.5 h-3.5" />
                <span>Fechar</span>
              </button>
            </div>

            <p className="text-[11px] text-[var(--text-secondary)]">
              {hlEraserMode
                ? 'Modo borracha ligado: clique em qualquer texto grifado na página (ou na lista abaixo) para apagar.'
                : lang === 'pt'
                  ? '1) Escolha a cor · 2) Selecione o texto na página · 3) Clique em "Grifar". Use Borracha ou Ctrl+Z para voltar.'
                  : '1) Pick color · 2) Select text · 3) Tap Highlight. Use Eraser or Ctrl+Z to undo.'}
            </p>

            {/* Color pills with custom meanings */}
            <div className="flex flex-wrap gap-1.5">
              {HIGHLIGHT_PALETTE.map((c) => {
                const active = !hlEraserMode && hlColor === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setHlEraserMode(false)
                      setHlColor(c.id)
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer min-h-[36px] ${
                      active
                        ? 'border-[var(--text-primary)] ring-2 ring-[var(--accent-primary)]/40'
                        : 'border-[var(--border-subtle)]'
                    }`}
                    style={{ backgroundColor: c.bg }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.border }}
                    />
                    <span>{highlightMeanings[c.id]}</span>
                  </button>
                )
              })}
            </div>

            {/* Active selection CTA */}
            <div className="flex flex-col gap-2">
              {pendingSelection && !hlEraserMode && (
                <p className="text-xs italic bg-[var(--bg-subtle)] p-2 rounded-lg line-clamp-2">
                  &ldquo;{pendingSelection}&rdquo;
                </p>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => commitHighlight()}
                  className="btn-primary text-xs flex-1 min-h-[40px] py-1.5"
                >
                  <Highlighter className="w-3.5 h-3.5" />
                  <span>
                    {pendingSelection
                      ? `Grifar como "${highlightMeanings[hlColor]}"`
                      : 'Grifar texto selecionado'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingMeanings((v) => !v)}
                  className="btn-secondary text-xs min-h-[40px] px-2.5 py-1.5"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Cores</span>
                </button>
              </div>

              {/* Eraser + Undo (Ctrl+Z) + Clear all */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setHlEraserMode((v) => !v)}
                  className={`text-xs min-h-[36px] py-1 px-2.5 rounded-xl font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                    hlEraserMode
                      ? 'bg-[var(--accent-primary)] text-white dark:text-[#141816] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]'
                  }`}
                  aria-pressed={hlEraserMode}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>{hlEraserMode ? 'Borracha ativa' : 'Borracha'}</span>
                </button>

                <button
                  type="button"
                  disabled={hlUndoStack.length === 0 && pageHighlights.length === 0}
                  onClick={handleUndoHighlightClick}
                  className="btn-secondary text-xs min-h-[36px] py-1 px-2.5 disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Voltar (Ctrl+Z)</span>
                </button>

                {pageHighlights.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllPageHighlights}
                    className="btn-ghost text-xs min-h-[36px] py-1 px-2 text-[var(--accent-primary)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Apagar todos</span>
                  </button>
                )}
              </div>
            </div>

            {hlFeedback && (
              <p className="text-xs font-semibold text-[var(--accent-sage)]">{hlFeedback}</p>
            )}

            {/* Quick list of highlights on this page with 1-click delete */}
            {pageHighlights.length > 0 && (
              <div className="flex flex-col gap-1.5 pt-1 border-t border-[var(--border-subtle)]">
                <span className="meta-light text-[10px] text-[var(--text-muted)]">
                  Grifados nesta página ({pageHighlights.length})
                </span>
                {pageHighlights.map((hl) => {
                  const pal = HIGHLIGHT_PALETTE.find((p) => p.id === hl.color) ?? HIGHLIGHT_PALETTE[0]
                  return (
                    <div
                      key={hl.id}
                      className="rounded-lg px-2.5 py-1.5 text-xs flex items-center justify-between gap-2"
                      style={{ backgroundColor: pal.bg }}
                    >
                      <span className="truncate">&ldquo;{hl.text}&rdquo;</span>
                      <button
                        type="button"
                        onClick={() => handleEraseOneHighlight(hl.id)}
                        className="px-2 py-0.5 rounded bg-black/10 hover:bg-black/20 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Apagar</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Edit custom meanings per color */}
            {editingMeanings && (
              <div className="card-subtle p-3 flex flex-col gap-2">
                <span className="text-[11px] font-bold">
                  Personalizar significado de cada cor (salva sozinho):
                </span>
                {HIGHLIGHT_PALETTE.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-xs">
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border"
                      style={{ backgroundColor: c.dot, borderColor: c.border }}
                    />
                    <input
                      type="text"
                      value={highlightMeanings[c.id]}
                      onChange={(e) => onUpdateMeaning(c.id, e.target.value)}
                      className="flex-1 min-h-[34px] px-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTool === 'notebook' && (
          <div
            style={popoverStyle}
            className={`${popoverPosClass} card p-4 shadow-2xl border-[var(--border-strong)] max-h-[64dvh] overflow-y-auto flex flex-col gap-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="meta-light text-[10px] text-[var(--accent-sage)] block">
                  Caderno desta página · salvo sozinho
                </span>
                <h3 className="text-sm font-bold truncate">{pageLabel}</h3>
              </div>
              <button
                type="button"
                onClick={() => setTool('none')}
                className="px-2 py-1 rounded-lg text-xs text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1 cursor-pointer min-h-[32px]"
              >
                <X className="w-3.5 h-3.5" />
                <span>Fechar</span>
              </button>
            </div>

            <textarea
              rows={6}
              value={pageNotebook?.content ?? ''}
              onChange={(e) => onUpdatePageNotebook(pageKey, pageLabel, e.target.value)}
              placeholder="Anote suas ideias, dúvidas ou rascunhos desta página aqui..."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 text-sm leading-relaxed"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(transparent, transparent 27px, var(--border-subtle) 28px)',
              }}
            />

            {pageHighlights.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="meta-light text-[10px] text-[var(--text-muted)]">
                  Marcações nesta página ({pageHighlights.length})
                </span>
                {pageHighlights.map((hl) => {
                  const pal = HIGHLIGHT_PALETTE.find((p) => p.id === hl.color) ?? HIGHLIGHT_PALETTE[0]
                  return (
                    <div
                      key={hl.id}
                      className="rounded-lg p-2 text-xs flex items-start justify-between gap-2"
                      style={{ backgroundColor: pal.bg }}
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[10px] uppercase block">
                          {highlightMeanings[hl.color]}
                        </span>
                        <span className="line-clamp-2">&ldquo;{hl.text}&rdquo;</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveHighlight(hl.id)}
                        className="p-1 rounded hover:bg-black/10 cursor-pointer shrink-0"
                        aria-label="Remover marcação"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setTool('none')
                onOpenAllAnnotations()
              }}
              className="btn-secondary text-xs w-full min-h-[38px]"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Ver todas as minhas anotações</span>
            </button>
          </div>
        )}

        {/* Compact Draggable Floating Study Toolkit Pill */}
        <div
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          className="card px-1.5 py-1.5 shadow-lg border-[var(--border-strong)] inline-flex items-center gap-0.5 sm:gap-1 max-w-[calc(100vw-24px)] touch-none select-none cursor-grab active:cursor-grabbing"
          title={lang === 'pt' ? 'Arraste para mover para qualquer lugar' : 'Drag to move anywhere'}
        >
          <span
            className="pl-1 pr-0.5 text-[var(--text-muted)] inline-flex items-center"
            aria-hidden="true"
          >
            <GripVertical className="w-4 h-4" />
          </span>

          <button
            type="button"
            onClick={() => {
              if (dragRef.current.moved) return
              setTool((cur) => (cur === 'pen' ? 'none' : 'pen'))
            }}
            className={`px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[38px] cursor-pointer transition-colors ${
              activeTool === 'pen'
                ? 'bg-[var(--accent-primary)] text-white dark:text-[#141816]'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <Pen className="w-3.5 h-3.5 shrink-0" />
            <span>Caneta</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (dragRef.current.moved) return
              setTool((cur) => (cur === 'highlighter' ? 'none' : 'highlighter'))
            }}
            className={`px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[38px] cursor-pointer transition-colors ${
              activeTool === 'highlighter'
                ? 'bg-[var(--accent-ochre)] text-white dark:text-[#141816]'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <Highlighter className="w-3.5 h-3.5 shrink-0" />
            <span>Grifar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (dragRef.current.moved) return
              setTool((cur) => (cur === 'notebook' ? 'none' : 'notebook'))
            }}
            className={`px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[38px] cursor-pointer transition-colors ${
              activeTool === 'notebook'
                ? 'bg-[var(--accent-sage)] text-white dark:text-[#141816]'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <NotebookPen className="w-3.5 h-3.5 shrink-0" />
            <span>
              Caderno{hasPageActivity ? ` (${pageHighlights.length + (pageNotebook?.content.trim() ? 1 : 0)})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (dragRef.current.moved) return
              setTool('none')
              setHlEraserMode(false)
              onHide()
            }}
            title={lang === 'pt' ? 'Esconder menu flutuante de caneta e grifos' : 'Hide floating study tools'}
            className="px-2 py-1.5 rounded-xl text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1 min-h-[38px] cursor-pointer transition-colors border-l border-[var(--border-subtle)] ml-0.5 pl-2"
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{lang === 'pt' ? 'Esconder' : 'Hide'}</span>
            <span className="sm:hidden">{lang === 'pt' ? 'Ocultar' : 'Hide'}</span>
          </button>
        </div>
      </div>
      )}
    </>
  )
}
