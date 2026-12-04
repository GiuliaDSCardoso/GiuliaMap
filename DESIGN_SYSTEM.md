# Mini Design System — "Jardim de Estudos" (GiuliaMap)

Identidade visual cozy e calma inspirada em santuários digitais (papel creme, verde-pinho acolhedor, coral-terracota vibrante apenas na ação principal), projetada para **uso intuitivo sem instruções** e **foco com TDAH**.

## 1. Paleta de Cores (Tokens CSS — WCAG AA)

| Papel | Modo Claro | Modo Noturno | Uso |
|---|---|---|---|
| Fundo da página (`--bg-page`) | `#F5F2E9` | `#141816` | Papel creme / noite de floresta calma |
| Superfície (`--bg-surface`) | `#FFFDF8` | `#1D2320` | Cartões principais de missão e conteúdo |
| Menu lateral (`--sidebar-bg`) | `#2B3F33` | `#0F1311` | Sidebar fixa (tablet/desktop) com item ativo em creme |
| Ação principal única (`--accent-primary`) | `#C84B31` | `#EE7B62` | **Único botão grande e colorido por tela** |
| Progresso / Concluído (`--accent-sage`) | `#246349` | `#6AC49F` | Barras de progresso, tarefas feitas, conquistas |
| Revisão / Info (`--accent-slate`) | `#26596B` | `#7FB7C9` | Revisões espaçadas e tags de idioma |
| Calma / 5 minutos (`--accent-ochre`) | `#8C5A0B` | `#E7B55C` | Modo "Estou travada(o)" e avisos suaves |

## 2. Regras de Usabilidade (Seção 8 — Zero Explicação)

1. **Uma ação principal por tela:** Botão `.btn-primary` (coral, `min-height: 48px`) usado apenas na ação principal da tela.
2. **Menu fixo de 5 itens na mesma ordem:** `Hoje`, `Trilhas`, `Foco`, `Conquistas`, `Eu` — barra inferior fixa no celular e menu lateral esquerdo no tablet/computador.
3. **Ícone sempre com texto curto:** Nenhum ícone solitário ou misterioso em nenhuma tela.
4. **Orientação contínua:** Toda tela mostra onde você está e o próximo passo, sempre com botão explícito de voltar.
5. **Salvamento automático + Desfazer:** Tudo salva sozinho com aviso instantâneo de **Desfazer** caso clique sem querer.
6. **Tour de 3 telas na 1ª visita** (com botão "Pular tour") + estados vazios acolhedores + dicas contextuais que não se repetem.
7. **Regra dos 2 toques no celular:** Achar a missão de hoje, iniciar o Pomodoro, marcar tarefa como feita, ativar modo noturno e ver o progresso de uma trilha levam no máximo 2 toques.
