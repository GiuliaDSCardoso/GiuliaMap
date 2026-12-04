import { Download, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ProgressState } from '../content/types'
import { exportProgressJSON, parseImportedProgress } from '../lib/storage'

interface BackupModalProps {
  open: boolean
  progress: ProgressState
  onClose: () => void
  onImport: (next: ProgressState) => void
}

export function BackupModal({ open, progress, onClose, onImport }: BackupModalProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  if (!open) return null

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseImportedProgress(text)
      onImport(parsed)
      setMessage({ kind: 'ok', text: 'Progresso e registros importados com sucesso!' })
    } catch {
      setMessage({
        kind: 'err',
        text: 'Não foi possível ler este arquivo. Use um backup JSON exportado pelo GiuliaMap.',
      })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-title"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-md p-5 sm:p-6 flex flex-col gap-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="backup-title" className="text-lg font-bold">
            Salvar & Sincronizar Progresso
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost px-2 min-h-[36px]"
            aria-label="Fechar janela"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[var(--text-secondary)]">
          Nesta <strong>Etapa 1</strong>, seu progresso e registros ficam salvos automaticamente no
          navegador (<code className="text-xs">localStorage</code>). Você pode exportar um arquivo
          JSON para levar do computador para o celular — na <strong>Etapa 3</strong> adicionaremos
          sincronização automática em nuvem.
        </p>

        <div className="card-subtle p-3.5 text-xs font-mono text-[var(--text-secondary)] flex justify-between">
          <span>Módulos concluídos: {progress.completedModules.length}</span>
          <span>
            Registros escritos: {Object.values(progress.learningNotes).filter((v) => v.trim()).length}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportProgressJSON(progress)
              setMessage({ kind: 'ok', text: 'Backup JSON baixado.' })
            }}
            className="btn-primary flex-1 text-sm"
          >
            <Download className="w-4 h-4" />
            <span>Exportar JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="btn-secondary flex-1 text-sm"
          >
            <Upload className="w-4 h-4" />
            <span>Importar JSON</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {message && (
          <p
            role="status"
            className={`text-xs px-3 py-2 rounded-lg font-medium ${
              message.kind === 'ok'
                ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
            }`}
          >
            {message.text}
          </p>
        )}
      </div>
    </div>
  )
}
