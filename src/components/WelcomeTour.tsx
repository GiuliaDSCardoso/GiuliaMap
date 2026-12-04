import { ArrowLeft, ArrowRight, Compass, HeartHandshake, Sparkles, X } from 'lucide-react'
import { useState } from 'react'

interface WelcomeTourProps {
  open: boolean
  onFinish: () => void
}

const STEPS = [
  {
    badge: 'Tela 1 de 3',
    icon: Compass,
    title: 'Abra e comece em menos de 5 segundos',
    body: 'Na tela Hoje você vê apenas 1 missão principal por vez, o porquê em 1 linha e um único botão grande para começar — sem listas enormes que travam a mente.',
    tip: 'Sempre que quiser saber onde está ou mudar de área, use o menu fixo (embaixo no celular, à esquerda no computador).',
  },
  {
    badge: 'Tela 2 de 3',
    icon: HeartHandshake,
    title: 'Travou ou pulou dias? Zero culpa',
    body: 'Use o botão "Estou travada(o)" para reduzir qualquer missão a um passo de 5 minutos, ligue o timer na aba Foco e reorganize o plano a partir de hoje em 1 toque.',
    tip: 'Aqui não existem tarefas atrasadas em vermelho. O plano se adapta ao seu ritmo.',
  },
  {
    badge: 'Tela 3 de 3',
    icon: Sparkles,
    title: 'Tudo salva sozinho (e tem Desfazer)',
    body: 'Qualquer tarefa marcada ou anotação escrita fica salva automaticamente. Se clicar sem querer, basta tocar em "Desfazer" na barra que aparece embaixo.',
    tip: 'Pronta? Vamos direto para a sua primeira missão prática!',
  },
]

export function WelcomeTour({ open, onFinish }: WelcomeTourProps) {
  const [stepIndex, setStepIndex] = useState(0)

  if (!open) return null

  const step = STEPS[stepIndex]
  const Icon = step.icon
  const isLast = stepIndex === STEPS.length - 1

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
    >
      <div className="card w-full max-w-md overflow-hidden shadow-2xl">
        {/* Cozy banner header */}
        <div className="relative h-28 overflow-hidden bg-[var(--accent-sage-soft)]">
          <img
            src={`${import.meta.env.BASE_URL}art/sanctuary-banner.jpg`}
            alt=""
            className="w-full h-full object-cover object-center opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-transparent to-black/15" />
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
            <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--bg-surface)]/95 text-[var(--text-primary)]">
              {step.badge}
            </span>
            <button
              type="button"
              onClick={onFinish}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--bg-surface)]/95 text-[var(--text-primary)] inline-flex items-center gap-1 min-h-[36px] cursor-pointer hover:bg-[var(--bg-subtle)]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Pular tour</span>
            </button>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <h2 id="tour-title" className="text-xl font-bold leading-snug">
              {step.title}
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
            {step.body}
          </p>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)] card-subtle p-3">
            {step.tip}
          </p>

          {/* Progress dots */}
          <div className="flex items-center justify-center gap-2 pt-1" aria-hidden="true">
            {STEPS.map((_, idx) => (
              <span
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'w-7 bg-[var(--accent-primary)]'
                    : 'w-2 bg-[var(--border-strong)]'
                }`}
              />
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between gap-2 pt-1">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => i - 1)}
                className="btn-secondary text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onFinish}
                className="btn-ghost text-sm"
              >
                <span>Pular tour</span>
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={onFinish}
                className="btn-primary text-sm flex-1 sm:flex-none"
              >
                <span>Começar agora</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((i) => i + 1)}
                className="btn-primary text-sm"
              >
                <span>Próximo passo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
