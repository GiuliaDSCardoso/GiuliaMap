import { Undo2, X } from 'lucide-react'

export interface UndoNotice {
  id: number
  message: string
  onUndo: () => void
}

interface UndoToastProps {
  notice: UndoNotice | null
  onDismiss: () => void
}

export function UndoToast({ notice, onDismiss }: UndoToastProps) {
  if (!notice) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-40"
    >
      <div className="card px-4 py-3 shadow-lg border-[var(--border-strong)] flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-[var(--text-primary)]">{notice.message}</p>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              notice.onUndo()
              onDismiss()
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] inline-flex items-center gap-1.5 min-h-[36px] cursor-pointer hover:brightness-95"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Desfazer</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1 min-h-[36px] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Fechar</span>
          </button>
        </div>
      </div>
    </div>
  )
}
