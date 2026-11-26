// GERADOR DO MAPA ARASAAC: lê os textos dos cartões, procura na ARASAAC o pictograma de mesmo sentido e baixa uma cópia leve (500 px)
// para funcionar sem internet. Só escreve no mapa o que for palavra exata da API ou estiver na curadoria revisada (scripts/curadoria-arasaac.json).
// É como a "lista de convidados": só entra quem foi conferido na porta.
import fs from 'node:fs/promises';
import path from 'node:path';

const SOURCE = 'supabase/fonte/dados-catalogo.js';
const OUT = 'public/assets/arasaac';
const MAP = 'public/assets/js/arasaac-mapa.js';
const API = 'https://api.arasaac.org/v1/pictograms/all/pt';
const CDN = 'https://static.arasaac.org/pictograms';
const norm = (s) => String(s || '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const source = await fs.readFile(SOURCE, 'utf8');
const data = JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf(';')));
const labels = [...new Set(data.cartoes.map((card) => norm(card.texto)))];
const response = await fetch(API, { signal: AbortSignal.timeout(30000) });
if (!response.ok) throw new Error(`ARASAAC metadata HTTP ${response.status}`);
const pictograms = await response.json();
const byKeyword = new Map();
for (const item of pictograms) {
  if (!Number.isSafeInteger(Number(item._id)) || Number(item._id) < 1) continue;
  for (const keyword of item.keywords || []) {
    const key = norm(keyword.keyword);
    if (!labels.includes(key)) continue;
    if (!byKeyword.has(key)) byKeyword.set(key, []);
    byKeyword.get(key).push(Number(item._id));
  }
}
const selected = new Map();
for (const label of labels) {
  const ids = [...new Set(byKeyword.get(label) || [])];
  // O catálogo oficial mantém primeiro as correspondências mais relevantes.
  if (ids.length) selected.set(label, ids[0]);
}
// Quando há mais de um símbolo com a mesma palavra, confirma a escolha pela
// busca oficial ranqueada e só aceita um resultado que repita a palavra-chave.
const ambiguos = labels.filter((label) => new Set(byKeyword.get(label) || []).size > 1);
let nextBusca = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (nextBusca < ambiguos.length) {
    const label = ambiguos[nextBusca++];
    try {
      const resultado = await fetch(`${API.replace('/all/pt', '/pt/bestsearch')}/${encodeURIComponent(label)}`, {
        signal: AbortSignal.timeout(15000),
      });
      if (!resultado.ok) continue;
      const dados = await resultado.json();
      const exato = dados.find((item) => (item.keywords || []).some((key) => norm(key.keyword) === label));
      if (exato && Number.isSafeInteger(Number(exato._id)) && Number(exato._id) > 0) selected.set(label, Number(exato._id));
    } catch { /* mantém a primeira correspondência exata dos metadados. */ }
  }
}));
// Curadoria revisada por pessoas: rótulos que NÃO são palavra-chave exata na ARASAAC
// (ex.: "Geladeira" = "frigorífico" em Portugal). Cada par já foi conferido
// visualmente; o texto do cartão não muda. Palavra exata da API sempre vence.
const curadoria = JSON.parse(await fs.readFile('scripts/curadoria-arasaac.json', 'utf8')).itens;
for (const [label, id] of Object.entries(curadoria)) {
  if (!selected.has(label) && Number.isSafeInteger(Number(id)) && Number(id) > 0) selected.set(label, Number(id));
}
const uniqueIds = [...new Set(selected.values())];
await fs.mkdir(OUT, { recursive: true });
let next = 0, downloaded = 0, failed = 0;
const workers = Array.from({ length: 8 }, async () => {
  while (next < uniqueIds.length) {
    const id = uniqueIds[next++];
    const destination = path.join(OUT, `${id}_500.png`);
    try {
      const existing = await fs.stat(destination).catch(() => null);
      if (existing?.size > 1000) { downloaded++; continue; }
      const img = await fetch(`${CDN}/${id}/${id}_500.png`, { signal: AbortSignal.timeout(20000) });
      if (!img.ok || !String(img.headers.get('content-type')).includes('image')) throw new Error(`HTTP ${img.status}`);
      const bytes = Buffer.from(await img.arrayBuffer());
      if (bytes.length < 1000) throw new Error('Arquivo muito pequeno');
      await fs.writeFile(destination, bytes);
      downloaded++;
    } catch (error) {
      failed++;
      selected.forEach((value, label) => { if (value === id) selected.delete(label); });
      console.error(`Falha ID ${id}: ${error.message}`);
    }
  }
});
await Promise.all(workers);
const map = Object.fromEntries([...selected].sort(([a], [b]) => a.localeCompare(b, 'pt-BR')));
const code = `// IDs oficiais ARASAAC mapeados somente quando o rótulo do app é palavra-chave exata.\n// Imagem remota em 2.500 px; cópia local 500 px como reserva offline.\n// Fonte: https://api.arasaac.org/v1/pictograms/all/pt | Licença: CC BY-NC-SA.\nwindow.CAA_ARASAAC_MAP = Object.freeze(${JSON.stringify(map)});\n`;
await fs.writeFile(MAP, code, 'utf8');
const sizes = await Promise.all(uniqueIds.map(async (id) => (await fs.stat(path.join(OUT, `${id}_500.png`)).catch(() => ({ size: 0 }))).size));
const bytes = sizes.reduce((sum, size) => sum + size, 0);
console.log(JSON.stringify({ pictograms: pictograms.length, labels: labels.length, matchedLabels: Object.keys(map).length, uniqueImages: uniqueIds.length, downloadedOrCached: downloaded, failed, localBytes: bytes }));
