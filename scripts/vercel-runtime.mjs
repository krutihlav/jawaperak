// @astrojs/vercel 7 zná jen Node 18 a 20, které Vercel zrušil (1. 10. 2026), a u novější verze zapíše nodejs18.x.
// Po sestavení proto přepíšeme běhové prostředí funkcí podle engines v package.json.
// Smazat, až se web převede na Astro 5+ s novějším adaptérem.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const { engines } = JSON.parse(readFileSync('package.json', 'utf8'));
const runtime = `nodejs${engines.node}`;
const root = '.vercel/output/functions';
const configs = readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('.vc-config.json'));
if (!configs.length) throw new Error('Nenalezena žádná funkce v ' + root);
for (const f of configs) {
  const path = `${root}/${f}`;
  writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, 'utf8')), runtime }, null, '\t'));
}
console.log(`Funkce poběží na ${runtime} (${configs.length})`);
