# GiuliaMap — Jardim de Estudos (Roadmap Pessoal)

Site pessoal, rápido, instalável (**PWA offline**) e mobile-first baseado no PDF `Vagas_Requisitos_Hard_Soft.pdf`, pensado para aprendizado prático com **TDAH**.

## O que está incluído
- **Tipografia Satoshi (self-hosted):** pesos Light (300), Regular (400), Medium (500), Bold (700) e Black (900) hospedados localmente em `public/fonts/` (fallback `system-ui`), sob a **ITF Free Font License** (Fontshare — gratuita para uso pessoal e comercial com arquivos oficiais sem modificação; consulte `fontshare.com/licenses/itf-ffl`).
- **UX intuitiva (Seção 8):** 1 ação principal destacada por tela, menu fixo de 5 itens na mesma ordem (**Hoje · Trilhas · Foco · Conquistas · Eu**), ícones sempre acompanhados de texto, tour inicial de 3 telas, salvamento automático e botão **Desfazer**.
- **Pomodoro flutuante (Seção 12):** acompanha todas as páginas, arrastável, calculado por relógio real (continua ao trocar de aba ou bloquear o celular), com 5 sons agradáveis, vibração e notificação.
- **Música e 11 ruídos para focar (Seção 13):** ruídos branco, marrom, rosa, verde, chuva, ondas, ventilador, cafeteria, floresta, lareira e noite com grilos gerados offline via Web Audio API (com mistura de 2 sons, favoritos, timer e botão **Silêncio**) + player incorporado do **Spotify** com playlists verificadas e campo para salvar suas próprias playlists.
- **Glossário na hora (Seção 14):** **293 termos bilíngues (PT/EN)** em `src/content/glossario.json`, detectados automaticamente com sublinhado pontilhado suave, balão curto + *"Saber mais"* + *"Entendi"* + página **Meu glossário** com revisão em 5 cartinhas.
- **Laboratórios dentro da lição (Seção 15):** demos *"Veja a diferença"*, mini editor com preview isolado (`iframe sandbox="allow-scripts"`) e testes automáticos, 3 níveis de pistas e exercícios interativos em **A1**, **B1** e **A2** (`src/content/labs.json`).
- **Artigos internacionais verificados + Tradução PT/EN (Seções 10 e 11):** artigos verificados em `src/content/artigos.json` com resumo em PT/EN simples, palavras úteis em inglês, *"Ler traduzido"* e captura rápida para o registro de aprendizado.

## Como rodar localmente
```bash
npm install
npm run dev
```

## Como editar conteúdos sem mexer no código
Todo o conteúdo fica separado em `src/content/`:
- `src/content/tracks/track-a.json` e `track-b.json` — módulos completos (Trilhas A e B)
- `src/content/tracks/tracks-planned.json` — módulos das demais trilhas (detalhados na Etapa 2)
- `src/content/glossario.json` — termos do glossário automático (ou adicione direto pela página **Meu glossário**)
- `src/content/artigos.json` — artigos internacionais verificados de cada módulo
- `src/content/labs.json` — laboratórios práticos e testes automáticos por módulo
- `src/content/jobs.json` — as 10 vagas do PDF
