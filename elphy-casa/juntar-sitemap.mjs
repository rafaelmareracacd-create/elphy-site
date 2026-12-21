// Monta o sitemap que vai ao ar: as URLs do portal + as institucionais do Next. Roda no deploy (pages.yml), depois do
// `npm run build`, por cima do out/sitemap.xml do Next.
//   node juntar-sitemap.mjs <out/sitemap.xml> <sitemap-duvidas.xml>
// Desde 21/12/2026 as páginas do assunto antigo (peças de PC, ferramentas, FC27, dicas) ficam fora do mapa: continuam no
// ar, nos mesmos endereços, mas o mapa só pede ao Google o assunto de hoje. Para devolver uma, ponha o caminho em FICAM.
// Idempotente: rodar de novo dá o mesmo arquivo.
import { readFileSync, writeFileSync } from 'node:fs';
const FICAM = ['/sobre/', '/legal/'];
const [alvo, extra] = process.argv.slice(2);
if (!alvo || !extra) { console.error('uso: node juntar-sitemap.mjs <sitemap do site> <sitemap do portal>'); process.exit(2); }
const site = readFileSync(alvo, 'utf8');
const blocos = (xml) => xml.match(/<url>[\s\S]*?<\/url>/g) || [];
const endereco = (b) => (b.match(/<loc>([^<]+)<\/loc>/) || ['', ''])[1];
const caminho = (b) => { try { return new URL(endereco(b)).pathname; } catch { return ''; } };
const doPortal = blocos(readFileSync(extra, 'utf8'));
if (!doPortal.length) { console.error('sitemap do portal sem <url>'); process.exit(3); }
const abre = (site.match(/^[\s\S]*?<urlset[^>]*>/) || [''])[0];
if (!abre || !site.includes('</urlset>')) { console.error('sitemap do site sem <urlset>'); process.exit(4); }
const ja = new Set(doPortal.map(endereco));
const doSite = blocos(site);
const ficam = doSite.filter((b) => !ja.has(endereco(b)) && FICAM.includes(caminho(b)));
writeFileSync(alvo, `${abre}\n${[...doPortal, ...ficam].join('\n')}\n</urlset>\n`, 'utf8');
console.log(`sitemap: ${doPortal.length} do portal + ${ficam.length} institucionais; ${doSite.length - ficam.length - doSite.filter((b) => ja.has(endereco(b))).length} do assunto antigo ficaram fora`);
