// build-jlpt.mjs에 필요한 원본 자료를 .data-cache/에 내려받습니다. (Git에 올리지 않음)
// 필요 도구: curl, tar, bzip2 (Git Bash에 포함)
// 사용법: node scripts/fetch-sources.mjs [N1 N2 ...]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = path.join(root, '.data-cache');
const levels = (process.argv.slice(2).length ? process.argv.slice(2) : ['N1', 'N2', 'N3', 'N4', 'N5']).map(l => l.toLowerCase());
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });

const oj = path.join(cache, 'openjlpt');
fs.mkdirSync(oj, { recursive: true });
const OJ = 'https://raw.githubusercontent.com/evanclan/OpenJLPT/main/';
for (const l of levels) run('curl', ['-sSfL', '-o', `${l}.json`, `${OJ}data/json/vocab/${l}.json`], oj);
for (const f of ['meta.json', 'LICENSE', 'NOTICE.md']) run('curl', ['-sSfL', '-o', path.basename(f), OJ + (f === 'meta.json' ? 'data/json/meta.json' : f)], oj);

const tt = path.join(cache, 'tatoeba');
fs.mkdirSync(tt, { recursive: true });
const TT = 'https://downloads.tatoeba.org/exports/';
for (const f of ['per_language/jpn/jpn_sentences.tsv.bz2', 'per_language/kor/kor_sentences.tsv.bz2', 'per_language/jpn/jpn-kor_links.tsv.bz2',
  'per_language/eng/eng_sentences.tsv.bz2', 'per_language/jpn/jpn-eng_links.tsv.bz2', 'per_language/jpn/jpn_transcriptions.tsv.bz2',
  'jpn_indices.tar.bz2']) {
  const name = path.basename(f);
  run('curl', ['-sSfL', '-o', name, TT + f], tt);
  if (name.endsWith('.tar.bz2')) { run('tar', ['xjf', name], tt); fs.rmSync(path.join(tt, name)); }
  else run('bzip2', ['-df', name], tt);
}
// JMdict (변환 사전용). ftp.edrdg.org는 연결이 끊기는 경우가 있어 www.edrdg.org를 씁니다.
const jm = path.join(cache, 'jmdict');
fs.mkdirSync(jm, { recursive: true });
run('curl', ['-sSfL', '--retry', '3', '-o', 'JMdict_e.gz', 'https://www.edrdg.org/pub/Nihongo/JMdict_e.gz'], jm);
run('gzip', ['-df', 'JMdict_e.gz'], jm);

console.log('done:', cache);
