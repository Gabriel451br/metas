# Metas

App simples para acompanhar as metas do ano. HTML, CSS e JavaScript puros, sem etapa de build.

## Telas

- **Metas:** um card por meta, com filtro por categoria. O card abre a pagina da meta.
- **Pagina da meta:** situacao e objetivo, proximos passos, plano e atualizacoes. O botao Atualizar registra tudo de uma vez.
- **Guia:** cria a meta em 9 passos curtos. A edicao usa os mesmos passos.
- **Historico:** tudo que foi registrado, por dia.
- **Ajustes:** categorias e conta.

## Arquivos

- `modelo.js`: regras das metas, sugestoes por categoria (`AREAS`) e contas.
- `dados.js`: sessao e gravacao no Supabase.
- `app.js`: telas, navegacao e acoes.
- `estilo.css`: visual.

## Publicar

GitHub Pages a partir do branch `gh-pages`, copia do `main`. Ao mudar um arquivo, aumente o `?v=` em `index.html`, `app.js` e `dados.js`.

## Dados

Supabase, projeto Claude_Projects, tabelas `metas_*`, sem acesso direto: o app so fala com as funcoes `metas_*`. Login com usuario e senha (bcrypt). Cada conta ve so as proprias metas.

A chave em `dados.js` e a chave publica do Supabase e pode ficar no codigo. Nunca coloque aqui a chave `service_role`.
