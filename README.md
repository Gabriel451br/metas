# Metas

App simples para controlar as metas do ano. HTML, CSS e JavaScript puros, sem etapa de build.

- `index.html`, `estilo.css` e `app.js`: o app.
- Hospedagem: GitHub Pages, a partir da raiz do branch `main`.
- Dados: Supabase, projeto Claude_Projects, tabelas `metas_*`. O app só fala com as funções `metas_*`; as tabelas não têm acesso direto.
- Login: usuário e senha, com senha guardada em bcrypt. Conta nova só com link de convite de uso único.

A chave em `app.js` é a chave pública do Supabase e pode ficar no código. Nunca coloque aqui a chave `service_role`.
