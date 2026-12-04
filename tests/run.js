// Um processo, sem dependências. Todos os casos registrados com node:test aparecem no relatório TAP.
import { readdir } from 'node:fs/promises';
const dir=new URL('./',import.meta.url);
for(const name of (await readdir(dir)).filter(n=>n.endsWith('.test.js')).sort()) await import(new URL(name,dir));
