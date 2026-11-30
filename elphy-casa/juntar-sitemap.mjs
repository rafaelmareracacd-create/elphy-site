// Junta as URLs do portal no sitemap do Next, sem apagar as que ja existem.
//   node juntar-sitemap.mjs <out/sitemap.xml> <sitemap-duvidas.xml>
// Roda no deploy (pages.yml), depois do `npm run build`. Idempotente: nao repete URL.
import { readFileSync, writeFileSync } from 'node:fs';
const [alvo, extra] = process.argv.slice(2);
if (!alvo || !extra) { console.error('uso: node juntar-sitemap.mjs <sitemap do site> <sitemap do portal>'); process.exit(2); }
const site = readFileSync(alvo, 'utf8');
const novo = readFileSync(extra, 'utf8');
const blocos = novo.match(/<url>[\s\S]*?<\/url>/g) || [];
if (!blocos.length) { console.error('sitemap do portal sem <url>'); process.exit(3); }
const ja = new Set([...site.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
const entram = blocos.filter((b) => !ja.has((b.match(/<loc>([^<]+)<\/loc>/) || [])[1]));
if (!site.includes('</urlset>')) { console.error('sitemap do site sem </urlset>'); process.exit(4); }
writeFileSync(alvo, site.replace('</urlset>', entram.join('') + '</urlset>'), 'utf8');
console.log(`sitemap: ${ja.size} URLs que ja existiam + ${entram.length} do portal`);
