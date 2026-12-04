# Mini Design System — "Ateliê de Estudo" (GiuliaMap)

Identidade visual pensada especificamente para **clareza cognitiva e TDAH**: superfícies calmas de papel quente, um foco principal por tela, hierarquia explícita e contraste acessível (WCAG AA).

## 1. Paleta de Cores (Tokens CSS)

| Papel | Modo Claro | Modo Escuro | Uso |
|---|---|---|---|
| Fundo da página (`--bg-page`) | `#FAF8F5` | `#141311` | Fundo principal (papel quente / carvão quente) |
| Superfície (`--bg-surface`) | `#FFFFFF` | `#1D1B18` | Cartões de missão, módulos e controles |
| Superfície sutil (`--bg-subtle`) | `#F3EFE8` | `#26231F` | Blocos de destaque, caixas de código, pílulas |
| Borda sutil (`--border-subtle`) | `#E6DFD3` | `#312D27` | Separação leve sem ruído visual |
| Texto primário (`--text-primary`) | `#1C1917` | `#F4F1EB` | Títulos e leitura principal (contraste > 13:1) |
| Texto secundário (`--text-secondary`) | `#57534E` | `#B8B2A7` | Subtítulos, metadados e explicações (contraste > 7:1) |
| Acento Primário — Terracota (`--accent-primary`) | `#B84A22` | `#EB7E52` | Foco de hoje, CTA principal, timer ativo |
| Acento Progresso — Verde Sálvia (`--accent-sage`) | `#246350` | `#62BC9E` | Tarefas concluídas, barras de progresso, conquistas gentis |
| Acento Revisão — Azul Ardósia (`--accent-slate`) | `#24527A` | `#7BB2E3` | Revisões espaçadas (D+1/3/7/21), tags informativas |
| Acento Calma — Ocre (`--accent-ochre`) | `#8C5A0B` | `#E4B158` | Modo "Estou travada(o)" (passo de 5 min) e semanas de recuperação |

## 2. Tipografia

- **Display / Títulos:** `Plus Jakarta Sans` (600–800, tracking `-0.02em`)
- **Corpo / Leitura:** `Inter` (400–600, `line-height: 1.6`, largura máxima de leitura ~68ch)
- **Dados, Código e Tags de Vaga:** `JetBrains Mono` (400–600)

## 3. Princípios de Interface e Acessibilidade

1. **Um foco por tela:** A tela inicial "Hoje" apresenta apenas 1 missão principal + 1 opcional, evitando sobrecarga de listas.
2. **Alvos táteis generosos:** Todos os botões, abas e checkboxes respeitam altura mínima de `44px` no mobile.
3. **Sem punição:** Nenhuma barra vermelha de "atrasado". Reorganizar o plano recalcula datas com tranquilidade.
4. **Movimento discreto:** `prefers-reduced-motion: reduce` zera transições e animações automaticamente.
5. **Teclado e leitor de tela:** Foco visível em Terracota (`:focus-visible`), landmarks semânticos (`header`, `nav`, `main`), e alternativa em texto estruturado para os mapas mentais Mermaid.
