// JLPT 예문 중 한국어 번역이 없는 문장을 DeepL API로 번역해 .data-cache/deepl-ko.json에 저장합니다.
// 저장된 번역은 build-jlpt.mjs가 읽어 문제 데이터에 넣습니다 (translationSource: "deepl").
//
// 준비: DeepL API 키를 환경 변수 DEEPL_AUTH_KEY로 등록 (PowerShell: setx DEEPL_AUTH_KEY "키")
// 사용법:
//   node scripts/translate-deepl.mjs --dry-run      번역할 문장 수와 글자 수만 확인 (API 호출 없음)
//   node scripts/translate-deepl.mjs --limit 5      앞의 5문장만 번역해 보기
//   node scripts/translate-deepl.mjs                전부 번역 (이미 번역한 문장은 건너뜀, 중간에 끊겨도 이어서 진행)
//   중단: Ctrl+C. 50문장마다, 그리고 중단할 때 .data-cache/deepl-ko.json에 저장됩니다.
//
// - 문장마다 영어 번역을 context로 함께 보냅니다 (context는 과금되지 않음).
// - 키는 환경 변수에서만 읽고 어디에도 저장하거나 출력하지 않습니다.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheFile = path.join(root, '.data-cache', 'deepl-ko.json');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const limitArg = args.indexOf('--limit');
const limit = limitArg >= 0 ? Number(args[limitArg + 1]) : Infinity;
const CONCURRENCY = 4;

function readKey() {
  if (process.env.DEEPL_AUTH_KEY) return process.env.DEEPL_AUTH_KEY.trim();
  if (process.platform === 'win32') {   // setx로 등록한 직후에는 현재 터미널에 반영되지 않으므로 사용자 환경 변수에서 직접 읽음
    try {
      return execFileSync('powershell', ['-NoProfile', '-Command', "[Environment]::GetEnvironmentVariable('DEEPL_AUTH_KEY','User')"], { encoding: 'utf8' }).trim();
    } catch { /* 없음 */ }
  }
  return '';
}

// 번역 대상: 사람이 번역한 한국어(Tatoeba)가 없는 JLPT 예문
// src/vocab에 있는 모든 등급 파일 (jlpt-n1.js … jlpt-n5.js)
const vocabDir = path.join(root, 'src', 'vocab');
const levelFiles = fs.readdirSync(vocabDir).filter(f => /^jlpt-n\d\.js$/.test(f)).sort();
const allItems = [];
for (const f of levelFiles) allItems.push(...(await import(new URL(`../src/vocab/${f}`, import.meta.url))).default);
const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
const seen = new Set();
const targets = [];
for (const d of allItems) {
  if (d.translationSource === 'tatoeba' || d.tatoebaKoId) continue;
  const ja = d.before + d.answer + d.after;
  const id = String(d.tatoebaId);
  if (seen.has(id)) continue;
  seen.add(id);
  if (cache[id]?.ja === ja && cache[id]?.ko) continue;
  targets.push({ id, ja, en: d.translationEn || (d.translationLang === 'en' ? d.translation : '') });
}
const todo = targets.slice(0, limit);
const chars = todo.reduce((n, t) => n + t.ja.length, 0);
console.log(`번역 대상 ${targets.length}문장 (이미 번역됨 ${Object.keys(cache).length}), 이번 실행 ${todo.length}문장 / 약 ${chars.toLocaleString()}자`);
if (dryRun || !todo.length) process.exit(0);

const key = readKey();
if (!key) {
  console.error('DEEPL_AUTH_KEY가 없습니다. PowerShell에서 setx DEEPL_AUTH_KEY "키" 를 실행한 뒤 다시 시도하세요.');
  process.exit(1);
}
const base = key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
const headers = { Authorization: `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' };

// 남은 한도 확인
const usageRes = await fetch(`${base}/v2/usage`, { headers });
if (!usageRes.ok) {
  console.error(`사용량 조회 실패: HTTP ${usageRes.status} ${usageRes.status === 403 ? '(키가 올바르지 않습니다)' : ''}`);
  process.exit(1);
}
const usage = await usageRes.json();
const remaining = usage.character_limit - usage.character_count;
console.log(`DeepL 사용량: ${usage.character_count.toLocaleString()} / ${usage.character_limit.toLocaleString()}자 (남은 ${remaining.toLocaleString()}자)`);
if (remaining < chars) {
  console.error(`남은 한도가 부족합니다. --limit으로 나눠 실행하세요.`);
  process.exit(1);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function translate(t) {
  const body = { text: [t.ja], source_lang: 'JA', target_lang: 'KO', ...(t.en ? { context: `English translation: ${t.en}` } : {}) };
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(`${base}/v2/translate`, { method: 'POST', headers, body: JSON.stringify(body) });
    if (res.ok) return (await res.json()).translations[0].text;
    if (res.status === 456) throw new Error('DeepL 한도 초과 (HTTP 456)');
    if (res.status === 429 || res.status >= 500) { await sleep(1000 * 2 ** attempt); continue; }
    throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  throw new Error('재시도 횟수 초과');
}

// 임시 파일에 쓴 뒤 바꿔치기해서, 저장 도중 끊겨도 기존 파일이 깨지지 않게 합니다.
const save = () => {
  const tmp = cacheFile + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 1));
  fs.renameSync(tmp, cacheFile);
};
// Ctrl+C 등으로 중단해도 그때까지 번역한 문장을 저장하고 끝냅니다. 다시 실행하면 이어서 진행합니다.
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
  process.on(sig, () => { save(); console.log(`\n중단됨: ${done}문장 저장. 다시 실행하면 이어서 번역합니다.`); process.exit(130); });
}
let done = 0, failed = 0, next = 0;
async function worker() {
  while (next < todo.length) {
    const t = todo[next++];
    try {
      cache[t.id] = { ja: t.ja, ko: await translate(t), en: t.en };
      if (++done % 50 === 0) save();                                   // 50문장마다 저장
      if (done % 100 === 0) console.log(`  ${done}/${todo.length}`);
    } catch (e) {
      failed++;
      console.error(`  실패 #${t.id}: ${e.message}`);
      if (/한도 초과/.test(e.message)) { next = todo.length; }
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
save();
console.log(`완료: 번역 ${done}, 실패 ${failed}. 저장: ${path.relative(root, cacheFile)}`);
console.log('다음 단계: node scripts/build-jlpt.mjs N1 N2 N3 N4 N5');
