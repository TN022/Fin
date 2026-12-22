# FinPrep — Controle Financeiro PWA

Aplicativo web progressivo (PWA) minimalista para controle financeiro pessoal, offline-first e pronto para deploy no GitHub Pages.

## Funcionalidades
- Registro de entradas (Salário, Extra / Freelance, Investimentos, etc.) e saídas
- Data corrente preenchida automaticamente
- Categorias dinâmicas por tipo de lançamento
- Alternância entre modo escuro e claro
- Persistência local via `localStorage`
- Exportação de backup em JSON
- Suporte a instalação como PWA e funcionamento offline via Service Worker

## Como publicar no GitHub Pages
1. Extraia os arquivos na raiz do seu repositório.
2. Envie para a branch `main`.
3. Em **Settings → Pages**, selecione a branch `main` e a pasta `/ (root)`.
4. Opcional: adicione os ícones `icon-192.png` e `icon-512.png` dentro de uma pasta `icons/`.
