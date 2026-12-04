import {
  ArrowRight,
  BookOpen,
  Compass,
  Download,
  Eye,
  EyeOff,
  FlaskConical,
  Languages,
  Moon,
  Pen,
  PenLine,
  Sun,
  Timer,
  Upload,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { MODULES_BY_ID } from '../content/tracks'
import type { ProgressState, ScheduleConfig } from '../content/types'
import type { ScheduledDay } from '../lib/scheduler'
import { exportProgressJSON, parseImportedProgress } from '../lib/storage'
import { ScheduleView } from './ScheduleView'

interface ProfileViewProps {
  progress: ProgressState
  schedule: ScheduledDay[]
  isDark: boolean
  onToggleTheme: () => void
  onToggleLanguage: () => void
  onToggleHidePomodoro: () => void
  onToggleHideStudyDock: () => void
  onOpenGlossary: () => void
  onUpdateConfig: (patch: Partial<ScheduleConfig>) => void
  onReorganizeFromToday: () => void
  onOpenModule: (moduleId: string) => void
  onImportProgress: (next: ProgressState) => void
  onReplayTour: () => void
  onGoToday: () => void
}

export function ProfileView({
  progress,
  schedule,
  isDark,
  onToggleTheme,
  onToggleLanguage,
  onToggleHidePomodoro,
  onToggleHideStudyDock,
  onOpenGlossary,
  onUpdateConfig,
  onReorganizeFromToday,
  onOpenModule,
  onImportProgress,
  onReplayTour,
  onGoToday,
}: ProfileViewProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const notesEntries = Object.entries(progress.learningNotes).filter(([, text]) => text.trim())

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseImportedProgress(text)
      onImportProgress(parsed)
      setBackupMsg({
        kind: 'ok',
        text: 'Pronto! Seu progresso e suas anotações foram restaurados.',
      })
    } catch {
      setBackupMsg({
        kind: 'err',
        text: 'Não consegui ler esse arquivo. Escolha um arquivo .json que você salvou usando o botão "Baixar cópia (JSON)" aqui mesmo.',
      })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
      {/* Identity & ONE primary action */}
      <section className="card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={`${import.meta.env.BASE_URL}art/giulia-avatar.jpg`}
            alt="Avatar pixel art da Giulia"
            className="w-16 h-16 rounded-2xl object-cover border-2 border-[var(--accent-sage)]/40 shrink-0"
          />
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-sage)]">
              Meu espaço · Salvo automaticamente
            </p>
            <h1 className="text-2xl font-bold mt-0.5">Giulia Cardoso</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Engenharia de Software (01/2027) · Front-end, UX/UI, Dados & IA
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            exportProgressJSON(progress)
            setBackupMsg({
              kind: 'ok',
              text: 'Cópia de segurança (.json) baixada! Guarde para levar para outro dispositivo.',
            })
          }}
          className="btn-primary text-sm shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Baixar cópia (JSON)</span>
        </button>
      </section>

      {/* Floating menus visibility (Pomodoro & Study Tools) */}
      <section className="card p-4 sm:p-5 flex flex-col gap-3">
        <div>
          <h2 className="text-sm font-bold">Menus flutuantes</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Esconda quando quiser tela mais limpa (suas marcações e o cronômetro continuam funcionando).
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onToggleHidePomodoro}
            className="btn-secondary text-xs w-full justify-between"
          >
            <span className="inline-flex items-center gap-2">
              <Timer className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>
                Pomodoro flutuante: <strong>{progress.hidePomodoro ? 'Escondido' : 'Visível'}</strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
              {progress.hidePomodoro ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{progress.hidePomodoro ? 'Mostrar' : 'Esconder'}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleHideStudyDock}
            className="btn-secondary text-xs w-full justify-between"
          >
            <span className="inline-flex items-center gap-2">
              <Pen className="w-4 h-4 text-[var(--accent-sage)]" />
              <span>
                Caneta, Grifar e Caderno: <strong>{progress.hideStudyDock ? 'Escondido' : 'Visível'}</strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--accent-sage)]">
              {progress.hideStudyDock ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{progress.hideStudyDock ? 'Mostrar' : 'Esconder'}</span>
            </span>
          </button>
        </div>
      </section>

      {/* Quick clear preferences: Theme, Language, Glossary, Restore, Replay Tour */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card p-4 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold">Aparência</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Modo atual: <strong>{isDark ? 'noturno' : 'claro'}</strong>.
            </p>
          </div>
          <button type="button" onClick={onToggleTheme} className="btn-secondary text-xs w-full">
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{isDark ? 'Modo claro' : 'Modo noturno'}</span>
          </button>
        </div>

        <div className="card p-4 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold">Idioma (treino EN)</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Atual: <strong>{progress.language === 'pt' ? 'Português' : 'English'}</strong>.
            </p>
          </div>
          <button type="button" onClick={onToggleLanguage} className="btn-secondary text-xs w-full">
            <Languages className="w-4 h-4 text-[var(--accent-slate)]" />
            <span>{progress.language === 'pt' ? 'Traduzir p/ English' : 'Mudar p/ Português'}</span>
          </button>
        </div>

        <div className="card p-4 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold">Meu glossário</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {Object.values(progress.glossaryStatus).filter((v) => v === 'learned').length} aprendidos ·{' '}
              {Object.values(progress.glossaryStatus).filter((v) => v === 'doubt').length} dúvidas.
            </p>
          </div>
          <button type="button" onClick={onOpenGlossary} className="btn-secondary text-xs w-full">
            <BookOpen className="w-4 h-4 text-[var(--accent-sage)]" />
            <span>Abrir glossário</span>
          </button>
        </div>

        <div className="card p-4 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold">Backup & Tour</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Traga seu JSON ou reveja o tour.
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-secondary text-xs flex-1 px-2"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restaurar</span>
            </button>
            <button
              type="button"
              onClick={onReplayTour}
              className="btn-secondary text-xs flex-1 px-2"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Tour</span>
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </section>

      {/* Portfolio Labs saved by user */}
      {Object.entries(progress.labProgress).some(([, l]) => l.savedToPortfolio) && (
        <section className="card p-5 flex flex-col gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-[var(--accent-sage)]" />
            <span>Laboratórios guardados no meu portfólio</span>
          </h2>
          <div className="flex flex-col gap-2">
            {Object.entries(progress.labProgress)
              .filter(([, l]) => l.savedToPortfolio)
              .map(([modId, l]) => (
                <div key={modId} className="card-subtle p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">
                      {modId} · {MODULES_BY_ID[modId]?.titulo}
                    </p>
                    {l.reflection && (
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        Por que funcionou: {l.reflection}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenModule(modId)}
                    className="btn-ghost text-xs shrink-0"
                  >
                    <span>Ver lab</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
          </div>
        </section>
      )}

      {backupMsg && (
        <p
          role="status"
          aria-live="polite"
          className={`text-sm px-4 py-3 rounded-xl font-medium ${
            backupMsg.kind === 'ok'
              ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
              : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
          }`}
        >
          {backupMsg.text}
        </p>
      )}

      {/* Learning journal notes with friendly empty state */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <PenLine className="w-5 h-5 text-[var(--accent-primary)]" />
            <span>Meus registros de aprendizado ({notesEntries.length})</span>
          </h2>
        </div>

        {notesEntries.length === 0 ? (
          <div className="card-subtle p-6 text-center flex flex-col items-center gap-3">
            <p className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
              Você ainda não escreveu nada. Que tal anotar o que descobriu hoje?
            </p>
            <p className="text-xs text-[var(--text-secondary)] max-w-md">
              Cada anotação curta salva sozinha e vai virar rascunho de artigo técnico no seu
              portfólio.
            </p>
            <button type="button" onClick={onGoToday} className="btn-secondary text-sm">
              <span>Abrir missão de hoje para anotar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {notesEntries.map(([modId, text]) => (
              <div key={modId} className="card-subtle p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">
                    {modId} · {MODULES_BY_ID[modId]?.titulo ?? 'Módulo'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenModule(modId)}
                    className="btn-ghost text-xs min-h-[36px] py-1"
                  >
                    <span>Editar nota</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap">{text}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Embedded 12-month schedule & settings */}
      <ScheduleView
        schedule={schedule}
        config={progress.scheduleConfig}
        completedModules={progress.completedModules}
        onUpdateConfig={onUpdateConfig}
        onReorganizeFromToday={onReorganizeFromToday}
        onOpenModule={onOpenModule}
      />
    </div>
  )
}
