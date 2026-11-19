// JMdict로 로마자 입력용 "읽기 → 표기" 변환 사전을 만듭니다.
//
// 사용법:
//   node scripts/fetch-sources.mjs          (.data-cache/jmdict/JMdict_e 포함)
//   node scripts/build-ime-dict.mjs         (src/vocab/ime-dict.js 생성)
//
// 수록 기준: JMdict 우선순위 태그(news/ichi/spec/gai/nf)가 붙은 자주 쓰는 단어
//           + OpenJLPT N5~N1 단어 (jmdict_id로 연결)
// 순위: 빈도 태그 점수(낮을수록 자주 쓰임). JLPT 단어는 약간 우대.
//
// 출력 형식 (한 줄에 한 읽기, 읽기 기준 정렬):
//   읽기 \t 점수 \t 표기1[:활용코드],표기2,...   (표기는 점수 순. 활용코드는 conjCodes 참고)
//   읽기 \t = \t 기준읽기               (별칭: こおひい → こーひー 같은 입력 보조)
//
// 결과는 JMdict 파생 데이터이므로 CC BY-SA 4.0입니다. DATA_LICENSE.md 참고.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toHiragana } from '../src/engine.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = path.join(root, '.data-cache');

// OpenJLPT 단어의 JMdict id (있는 등급 파일만)
const jlptIds = new Map();   // JMdict id → JLPT 등급 숫자 (N5=5 … N1=1). 쉬운 등급일수록 순위를 올립니다.
for (const l of ['n5', 'n4', 'n3', 'n2', 'n1']) {
  const f = path.join(cache, 'openjlpt', `${l}.json`);
  if (!fs.existsSync(f)) { console.warn(`경고: ${f} 없음 (fetch-sources.mjs N5 N4 N3 N2 N1 실행 권장)`); continue; }
  for (const w of JSON.parse(fs.readFileSync(f, 'utf8'))) if (w.jmdict_id && !jlptIds.has(String(w.jmdict_id))) jlptIds.set(String(w.jmdict_id), Number(l[1]));
}

const xml = fs.readFileSync(path.join(cache, 'jmdict', 'JMdict_e'), 'utf8');
const all = (s, tag) => [...s.matchAll(new RegExp(`<${tag}>([^<]*)</${tag}>`, 'g'))].map(m => m[1]);
const one = (s, tag) => all(s, tag)[0];

function priScore(pris) {
  if (!pris.length) return null;
  let best = 90;
  for (const p of pris) {
    const nf = /^nf(\d\d)$/.exec(p);
    if (nf) best = Math.min(best, Number(nf[1]));
    else if (/1$/.test(p)) best = Math.min(best, p === 'spec1' ? 20 : 25);
    else if (/2$/.test(p)) best = Math.min(best, 50);
  }
  return best;
}
const BAD_KANJI = new Set(['&iK;', '&oK;', '&rK;', '&sK;', '&ik;']);
const BAD_KANA = new Set(['&ik;', '&ok;', '&sk;']);

// 활용 종류 코드 (엔진의 역활용에 사용): 1=1단, 5=5단, k=行く류(5단), a=くださる류(5단),
// K=来る, S=する 동사, V=する가 붙는 명사, I=い형용사
function conjCodes(posList) {
  let c = '';
  const has = re => posList.some(p => re.test(p));
  if (has(/^&v1(-s)?;$/)) c += '1';
  if (has(/^&v5k-s;$/)) c += 'k';
  else if (has(/^&v5aru;$/)) c += 'a';
  else if (has(/^&v5/)) c += '5';
  if (has(/^&vk;$/)) c += 'K';
  if (has(/^&vs-[is];$/)) c += 'S';
  if (has(/^&vs;$/)) c += 'V';
  if (has(/^&adj-ix?;$/)) c += 'I';
  return c;
}

const dict = new Map();   // 읽기(히라가나) → Map(표기 → {score, codes})
const add = (key, form, score, codes = '') => {
  if (!key || !form || /[,:\t\n]/.test(form)) return;
  if (!dict.has(key)) dict.set(key, new Map());
  const m = dict.get(key), old = m.get(form);
  if (!old || old.score > score) m.set(form, { score, codes: codes || old?.codes || '' });
};

let entries = 0, kept = 0;
for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
  entries++;
  const e = m[1];
  const seq = one(e, 'ent_seq');
  const kebs = [...e.matchAll(/<k_ele>([\s\S]*?)<\/k_ele>/g)].map(x => ({
    text: one(x[1], 'keb'), pri: priScore(all(x[1], 'ke_pri')), bad: all(x[1], 'ke_inf').some(i => BAD_KANJI.has(i)),
  }));
  const rebs = [...e.matchAll(/<r_ele>([\s\S]*?)<\/r_ele>/g)].map(x => ({
    text: one(x[1], 'reb'), pri: priScore(all(x[1], 're_pri')), nokanji: x[1].includes('<re_nokanji/>'),
    restr: all(x[1], 're_restr'), bad: all(x[1], 're_inf').some(i => BAD_KANA.has(i)),
  }));
  const isJlpt = jlptIds.has(seq);
  const common = kebs.some(k => k.pri !== null) || rebs.some(r => r.pri !== null);
  if (!common && !isJlpt) continue;
  kept++;
  const usuallyKana = /<misc>&uk;<\/misc>/.test(e.split('</sense>')[0] || '');
  const bonus = isJlpt ? -2 * jlptIds.get(seq) : 0;   // N5 -10 … N1 -2
  const codes = conjCodes(all(e, 'pos'));
  // 우선순위가 있는 한자 표기만 쓰되, 하나도 없으면 첫 정상 표기를 씁니다.
  const goodKebs = kebs.filter(k => !k.bad);
  const usableKebs = goodKebs.some(k => k.pri !== null) ? goodKebs.filter(k => k.pri !== null) : goodKebs.slice(0, 1);
  for (const r of rebs) {
    if (r.bad) continue;
    const key = toHiragana(r.text);
    const rScore = r.pri ?? (isJlpt ? 60 : 85);
    const kanjiForms = r.nokanji ? [] : usableKebs.filter(k => !r.restr.length || r.restr.includes(k.text));
    for (const k of kanjiForms) {
      const s = (k.pri ?? Math.min(rScore + 30, 89)) + bonus + (usuallyKana ? 10 : 0);
      add(key, k.text, Math.max(0, s), codes);
    }
    // 가나 표기: 한자가 없거나, 보통 가나로 쓰는 말이거나, 가타카나 단어일 때
    if (!kanjiForms.length || usuallyKana || r.text !== key) add(key, r.text, Math.max(0, rScore + bonus), codes);
  }
}

// 입력 보조 별칭: 장음 ー를 모음으로(こーひー ← こおひい/こうひい), 끝 は→わ, ぢ/づ→じ/ず
const VOWEL = {};
for (const [v, chars] of Object.entries({ a: 'あかさたなはまやらわがざだばぱぁゃゎ', i: 'いきしちにひみりぎじぢびぴぃ',
  u: 'うくすつぬふむゆるぐずづぶぷぅゅゔ', e: 'えけせてねへめれげぜでべぺぇ', o: 'おこそとのほもよろをごぞどぼぽぉょ' })) for (const c of chars) VOWEL[c] = v;
const LONG = { a: ['あ'], i: ['い'], u: ['う'], e: ['え', 'い'], o: ['お', 'う'] };
function aliases(key) {
  let variants = [key];
  for (let i = 0; i < key.length; i++) {
    if (key[i] !== 'ー' || i === 0) continue;
    const v = VOWEL[key[i - 1]];
    if (!v) continue;
    variants = variants.flatMap(s => LONG[v].map(ch => s.slice(0, i) + ch + s.slice(i + 1)));
    if (variants.length > 8) variants = variants.slice(0, 8);
  }
  variants = variants.flatMap(s => [s, s.replace(/ぢ/g, 'じ').replace(/づ/g, 'ず')]);
  if (key.length > 1 && key.endsWith('は')) variants.push(key.slice(0, -1) + 'わ');
  return [...new Set(variants)].filter(s => s !== key);
}

const lines = new Map();
for (const [key, forms] of dict) {
  const sorted = [...forms].sort((a, b) => a[1].score - b[1].score || a[0].length - b[0].length);
  lines.set(key, `${key}\t${sorted[0][1].score}\t${sorted.map(([f, v]) => f + (v.codes ? ':' + v.codes : '')).join(',')}`);
}
let aliasCount = 0;
for (const key of [...dict.keys()]) {
  for (const alt of aliases(key)) {
    if (dict.has(alt) || lines.has(alt)) continue;   // 실제 읽기가 있으면 별칭을 만들지 않음
    lines.set(alt, `${alt}\t=\t${key}`);
    aliasCount++;
  }
}
const keys = [...lines.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const text = keys.map(k => lines.get(k)).join('\n');
const out = path.join(root, 'src', 'vocab', 'ime-dict.js');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out,
  `// 자동 생성 파일입니다. 직접 고치지 말고 scripts/build-ime-dict.mjs를 다시 실행하세요.\n` +
  `// 로마자 입력 변환 사전: JMdict (EDRDG, CC BY-SA 4.0) 파생. 이 파일은 CC BY-SA 4.0입니다. DATA_LICENSE.md 참고.\n` +
  `// 형식: 읽기\\t점수\\t표기,표기… 또는 읽기\\t=\\t기준읽기\n` +
  `export default ${JSON.stringify(text)};\n`);
console.log({ entries, kept, jlptIds: jlptIds.size, readings: dict.size, aliases: aliasCount, bytes: fs.statSync(out).size });
