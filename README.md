# GiuliaMap — Roadmap de Estudos Pessoal

Site pessoal, rápido e mobile-first baseado no arquivo `Vagas_Requisitos_Hard_Soft.pdf`, desenhado para aprendizado prático com **TDAH** (contexto → missão prática em até 15 min → mini-projeto → consolidação).

## Stack
- **Vite + React + TypeScript + Tailwind CSS**
- **Conteúdo desacoplado do código** em `src/content/`
- **Mapas mentais interativos** com Mermaid (carregados sob demanda + alternativa acessível em texto)
- **Persistência (Etapa 1):** `localStorage` + exportar/importar JSON (sincronização em nuvem na Etapa 3)

## Rodar localmente
```bash
npm install
npm run dev
```

## Como editar ou adicionar módulos (sem mexer nos componentes)
Todo o conteúdo fica em `src/content/`:
- `src/content/tracks/track-a.json` — Trilha A (React + TypeScript)
- `src/content/tracks/track-b.json` — Trilha B (UI/UX, Figma e Pesquisa)
- `src/content/tracks/tracks-planned.json` — Demais trilhas (detalhadas na Etapa 2)
- `src/content/jobs.json` — As 10 vagas-alvo e suas lacunas
- `src/content/tracks/index.ts` — Ordem pedagógica recomendada (`RECOMMENDED_CORE_ORDER`)

Para editar um módulo, basta alterar o JSON correspondente e fazer `git push` — o deploy é atualizado automaticamente.

## Como atualizar o plano de dias
Dentro do próprio site, abra **Plano 12m → Configurar ritmo** para ajustar data de início, horas por dia útil, horas no fim de semana ou incluir a Trilha F (opcionais). Se pular dias, clique em **Reorganizar a partir de hoje** (sem culpa e mantendo tudo o que já foi concluído).
