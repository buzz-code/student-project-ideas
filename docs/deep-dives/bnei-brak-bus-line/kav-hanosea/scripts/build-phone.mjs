// בונה את קוד הקו לפתרונאי: src/worker.mjs בלי חלק האתר (פתרונאי לא מקבל קוד שמחזיר HTML).
// הפלט: dist/phone.mjs, ואותו מדביקים בפתרונאי (שלוחה 90 בקו).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const src = readFileSync(new URL('../src/worker.mjs', import.meta.url), 'utf8');
const marker = '// =====================================================================\n// האתר:';
const i = src.indexOf(marker);
if (i < 0) throw new Error('web section marker not found');
const out = src.slice(0, i).trimEnd() + '\n';
if (/text\/html/.test(out)) throw new Error('phone build still contains HTML');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/phone.mjs', import.meta.url), out);
console.log('dist/phone.mjs', out.length, 'bytes');
