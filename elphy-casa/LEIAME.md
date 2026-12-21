# elphy-casa: o que vai por cima do build do Next

NÃO edite à mão. Tudo aqui é gerado por `site-elphy/portal/publicar-portal.sh` (no projeto do dono).

- `index.html`: a **home do portal de dúvidas**, que é a raiz https://elphy.com.br/ (gerada por `portal/gerar-portal.mjs --publicar`).
- `quando-cai/index.html`: a casa fofa com o calendário "Quando cai" (gerada por `casa/gerar.mjs --publicar`), em https://elphy.com.br/quando-cai/.
- `casa/`: as mídias da casa e do portal (Elphy, filmes, ilustrações). Os caminhos são absolutos (`/casa/...`).
- `duvidas/`: as páginas de dúvida (`/duvidas/<pergunta>/`), os temas (`/duvidas/tema/<tema>/`) e `duvidas/index.html`, que só redireciona para `/`.
- `privacidade/` e `busca/`: as do portal, no lugar das antigas do Next (desde 21/12/2026).
- `sitemap-duvidas.xml` + `juntar-sitemap.mjs`: no deploy, o sitemap sai com as URLs do portal e as institucionais do Next (`/sobre/`, `/legal/`). As páginas do assunto antigo continuam no ar, fora do mapa.

No deploy (`.github/workflows/pages.yml`), depois do `npm run build`, estas pastas são copiadas para `out/`. As outras páginas (PC, /fc27, /ferramentas, /dicas…) continuam saindo do Next nos mesmos endereços. O `out/index.txt` (payload da home antiga do Next) é apagado para que os links para "/" carreguem esta página.

A casa NUNCA deve voltar a publicar em `elphy-casa/index.html`: a raiz é do portal.
