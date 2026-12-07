// Backend OpenAPI hujjatini api/openapi.json ga yozadi (keyin `npm run api:types`).
// Manba: API_URL (standart http://localhost:3000/api/v1) yoki --file <yo'l>.
import { writeFile } from 'node:fs/promises';

const base = process.env.API_URL ?? 'http://localhost:3000/api/v1';
const res = await fetch(`${base}/openapi.json`);
if (!res.ok) {
  console.error(`OpenAPI olinmadi: ${res.status} ${res.statusText} (${base})`);
  process.exit(1);
}
const doc = await res.json();
await writeFile(new URL('../api/openapi.json', import.meta.url), JSON.stringify(doc, null, 2) + '\n');
console.log(`api/openapi.json yangilandi — ${Object.keys(doc.paths ?? {}).length} ta yo'l`);
