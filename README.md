# Metas

App simples para controlar as metas do ano. HTML, CSS e JavaScript puros, sem etapa de build.

- `index.html`, `estilo.css` e `app.js`: o app.
- Hospedagem: GitHub Pages, a partir do branch `gh-pages` (cópia do `main`). Ao mudar `app.js` ou `estilo.css`, aumente o `?v=` no `index.html`.
- Dados: Supabase, projeto Claude_Projects, tabelas `metas_*`. O app só fala com as funções `metas_*`; as tabelas não têm acesso direto.
- Metas: cada meta tem itens de texto livre (situação atual e objetivo), números com checkpoints ou contadores, e próximos passos. As sugestões por categoria ficam em `AREAS`, no `app.js`.
- Login: usuário e senha, com senha guardada em bcrypt. Qualquer pessoa pode criar conta na tela de login, e cada conta vê só as próprias metas. Links de convite criam a conta já com metas iniciais.

A chave em `app.js` é a chave pública do Supabase e pode ficar no código. Nunca coloque aqui a chave `service_role`.
