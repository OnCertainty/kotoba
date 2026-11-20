// OpenJLPT 단어 + Tatoeba 예문으로 kotoba 빈칸 문제 데이터를 만듭니다.
//
// 사용법:
//   node scripts/fetch-sources.mjs        (원본 자료를 .data-cache/에 내려받음)
//   node scripts/build-jlpt.mjs N1 N2 N3 N4 N5   (src/vocab/jlpt-n1.js … jlpt-n5.js 생성)
//
// 빈칸 형태는 Tatoeba의 jpn_indices(Tanaka 코퍼스 B lines)에서 가져옵니다.
// B line 토큰 형식: 표제어(읽기)[의미번호]{문장 속 형태}~   (~ = 검수된 좋은 예문)
// 문장 속 형태를 기본형과 비교해 공통 앞부분(어간)과 활용 부분으로 나눕니다.
//
// 결과 데이터는 CC BY-SA 4.0 (OpenJLPT 파생물)입니다. DATA_LICENSE.md 참고.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toRomaji, toHiragana, reinflect } from '../src/engine.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = path.join(root, '.data-cache');
const levels = (process.argv.slice(2).length ? process.argv.slice(2) : ['N1', 'N2', 'N3', 'N4', 'N5']).map(l => l.toUpperCase());

const readLines = file => fs.readFileSync(path.join(cache, file), 'utf8').split('\n').filter(Boolean);

// ---------- 원본 읽기 ----------
const tokenRe = /^([^(\[{~]+)(?:\(([^)]+)\))?(?:\[(\d+)\])?(?:\{([^}]+)\})?(~)?$/;
const indices = new Map();      // 일본어 문장 id → { engId, tokens }
const byHeadword = new Map();   // 표제어 → 문장 id 목록 (보충 예문 탐색용)
for (const line of readLines('tatoeba/jpn_indices.csv')) {
  const [jid, eid, text] = line.split('\t');
  const tokens = [];
  for (const raw of text.trim().split(/\s+/)) {
    const m = tokenRe.exec(raw);
    if (!m) continue;
    tokens.push({ head: m[1], reading: m[2], form: m[4] || m[1], checked: !!m[5] });
  }
  indices.set(Number(jid), { engId: Number(eid), tokens });
  for (const t of tokens) {
    if (!byHeadword.has(t.head)) byHeadword.set(t.head, []);
    byHeadword.get(t.head).push(Number(jid));
  }
}

const jpn = new Map();
for (const line of readLines('tatoeba/jpn_sentences.tsv')) {
  const [id, , text] = line.split('\t');
  jpn.set(Number(id), text);
}

const kor = new Map();
for (const line of readLines('tatoeba/kor_sentences.tsv')) {
  const [id, , text] = line.split('\t');
  kor.set(Number(id), text);
}
const jpnToKor = new Map();
for (const line of readLines('tatoeba/jpn-kor_links.tsv')) {
  const [j, k] = line.split('\t').map(Number);
  if (kor.has(k)) jpnToKor.set(j, { id: k, text: kor.get(k) });
}

// 영어 문장은 필요한 id만 메모리에 둡니다 (원본 100MB 이상).
const jpnToEngLinks = new Map();
for (const line of readLines('tatoeba/jpn-eng_links.tsv')) {
  const [j, e] = line.split('\t').map(Number);
  if (!jpnToEngLinks.has(j)) jpnToEngLinks.set(j, e);
}
const engNeeded = new Set([...indices.values()].map(v => v.engId).concat([...jpnToEngLinks.values()]));
const eng = new Map();
for (const line of readLines('tatoeba/eng_sentences.tsv')) {
  const tab = line.indexOf('\t');
  const id = Number(line.slice(0, tab));
  if (engNeeded.has(id)) eng.set(id, line.slice(line.indexOf('\t', tab + 1) + 1));
}

// ---------- 품사 / 활용 ----------
const GODAN = { v5u: 'godan-u', 'v5u-s': 'godan-u', v5k: 'godan-ku', 'v5k-s': 'godan-iku', v5g: 'godan-gu', v5s: 'godan-su',
  v5t: 'godan-tsu', v5n: 'godan-nu', v5b: 'godan-bu', v5m: 'godan-mu', v5r: 'godan-ru', 'v5r-i': 'godan-ru', v5aru: 'godan-aru' };
function classify(pos = []) {
  for (const p of pos) {
    if (GODAN[p]) return { partOfSpeech: 'verb', conjugationClass: GODAN[p], label: '5단 동사' };
    if (p === 'v1' || p === 'v1-s') return { partOfSpeech: 'verb', conjugationClass: 'ichidan', label: '1단 동사' };
    if (p === 'vk') return { partOfSpeech: 'verb', conjugationClass: 'kuru', label: '来る 동사' };
    if (p === 'vs-i' || p === 'vs-s') return { partOfSpeech: 'verb', conjugationClass: 'suru', label: 'する 동사' };
    if (p === 'vz') return { partOfSpeech: 'verb', conjugationClass: 'zuru', label: 'ずる 동사' };
  }
  if (pos.includes('adj-i') || pos.includes('adj-ix')) return { partOfSpeech: 'adjective', conjugationClass: 'i-adj', label: 'い형용사' };
  if (pos.includes('adj-na')) return { partOfSpeech: 'adjective', conjugationClass: 'na-adj', label: 'な형용사' };
  if (pos.includes('vs')) return { partOfSpeech: 'noun', conjugationClass: 'suru', label: '명사 · する 동사' };
  if (pos.some(p => p.startsWith('n'))) return { partOfSpeech: 'noun', conjugationClass: 'none', label: '명사' };
  if (pos.some(p => p.startsWith('adv'))) return { partOfSpeech: 'adverb', conjugationClass: 'none', label: '부사' };
  const other = { int: '감탄사', conj: '접속사', pn: '대명사', 'adj-pn': '연체사', 'adj-no': '명사(の형용)', 'adj-t': 'たる형용사',
    'adj-f': '연체 수식어', exp: '표현', prt: '조사', pref: '접두사', suf: '접미사', ctr: '조수사', num: '수사', 'aux-v': '조동사', 'aux-adj': '보조형용사', cop: '계사' };
  const p = pos.find(x => other[x]);
  return { partOfSpeech: 'other', conjugationClass: 'none', label: p ? other[p] : '기타' };
}

// ---------- 읽기 계산 ----------
const isKana = s => /^[ぁ-ゖァ-ヺー]+$/.test(s);
const commonPrefix = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return a.slice(0, i); };

// OpenJLPT 후리가나 "{名前|なまえ}を…" → [{text, reading}] (가나는 한 글자씩)
function parseFurigana(f) {
  const segs = [];
  const re = /\{([^|}]+)\|([^}]+)\}|([^{])/g;
  let m;
  while ((m = re.exec(f))) segs.push(m[3] ? { text: m[3], reading: m[3] } : { text: m[1], reading: m[2] });
  return segs;
}
// ---------- 예문 후리가나 ----------
// 출처 우선순위: OpenJLPT 예문 후리가나 → Tatoeba 후리가나(jpn_transcriptions)
// 결과 표기: 빈칸 앞뒤 문장을 "{漢字|かんじ}" 표시가 섞인 문자열로 저장합니다 (앱에서 <ruby>로 표시).
const furiganaSources = new Map();   // Tatoeba 문장 id → [{ kind, raw }] (앞의 것부터 시도)
const addSource = (id, src) => { if (!furiganaSources.has(id)) furiganaSources.set(id, []); furiganaSources.get(id).push(src); };
for (const l of ['n5', 'n4', 'n3', 'n2', 'n1']) {
  const f = path.join(cache, 'openjlpt', `${l}.json`);
  if (!fs.existsSync(f)) continue;
  for (const w of JSON.parse(fs.readFileSync(f, 'utf8'))) for (const e of w.examples || []) {
    if (e.furigana && !furiganaSources.get(e.tatoeba_id)?.length) addSource(e.tatoeba_id, { kind: 'openjlpt', raw: e.furigana });
  }
}
const transcriptionFile = path.join(cache, 'tatoeba', 'jpn_transcriptions.tsv');
if (fs.existsSync(transcriptionFile)) {
  for (const line of readLines('tatoeba/jpn_transcriptions.tsv')) {
    const [id, , script, , text] = line.split('\t');
    if (script === 'Hrkt' && text) addSource(Number(id), { kind: 'tatoeba', raw: text });
  }
} else console.warn('경고: jpn_transcriptions.tsv 없음 — OpenJLPT 후리가나만 씁니다 (fetch-sources.mjs 실행 권장)');

// Tatoeba "[場所|ば|しょ]" → 한자별 조각. 빈 읽기는 앞 글자 읽기에 포함된 것 ([10分|じゅっ||ぷん] → 10:じゅっ, 分:ぷん)
function parseTranscription(t) {
  const segs = [];
  const re = /\[([^|\]]+)((?:\|[^|\]]*)+)\]|([^[])/g;
  let m;
  while ((m = re.exec(t))) {
    if (m[3]) { segs.push({ text: m[3], reading: m[3] }); continue; }
    const chars = [...m[1]], readings = m[2].slice(1).split('|');
    if (readings.length === chars.length && readings[0]) {
      for (let i = 0; i < chars.length; i++) {
        if (readings[i]) segs.push({ text: chars[i], reading: readings[i] });
        else segs[segs.length - 1].text += chars[i];
      }
    } else segs.push({ text: m[1], reading: readings.join('') || m[1] });   // 읽기가 비면 ([２|]) 읽기 없이 둠
  }
  return segs;
}
// 문장 전체 후리가나 조각. 원문과 글자가 정확히 같고 읽기가 모두 가나일 때만 씁니다.
function furiganaSegments(sid, text) {
  if (/[{}|]/.test(text)) return null;
  for (const src of furiganaSources.get(sid) || []) {
    const segs = src.kind === 'openjlpt' ? parseFurigana(src.raw) : parseTranscription(src.raw);
    if (segs.map(s => s.text).join('') !== text) continue;
    if (segs.some(s => s.text !== s.reading && !isKana(s.reading))) continue;
    return { kind: src.kind, segs };
  }
  return null;
}
// [start, end) 범위를 "{漢字|かんじ}" 표시 문자열로. 범위 경계에 걸친 한자 묶음은 읽기 없이 둡니다.
function rubyMarkup(segs, start, end) {
  let pos = 0, out = '';
  for (const s of segs) {
    const a = pos, b = pos + s.text.length;
    pos = b;
    if (b <= start || a >= end) continue;
    const ruby = s.text !== s.reading && /[^ぁ-ゖァ-ヺー]/.test(s.text);
    out += ruby && a >= start && b <= end ? `{${s.text}|${toHiragana(s.reading)}}` : s.text.slice(Math.max(0, start - a), Math.min(s.text.length, end - a));
  }
  return out;
}

// 문제 데이터용 후리가나 필드: beforeRuby / afterRuby (한자가 없으면 생략)
function rubyFields(sid, text, start, end) {
  const f = furiganaSegments(sid, text);
  if (!f) return {};
  const beforeRuby = rubyMarkup(f.segs, 0, start), afterRuby = rubyMarkup(f.segs, end, text.length);
  const out = {};
  if (beforeRuby.includes('{')) out.beforeRuby = beforeRuby;
  if (afterRuby.includes('{')) out.afterRuby = afterRuby;
  if (out.beforeRuby || out.afterRuby) out.furigana = f.kind;
  return out;
}

// 문장의 [start, end) 범위가 후리가나 단위 경계와 맞으면 그 읽기를 돌려줍니다.
function readingFromFurigana(furigana, sentence, start, end) {
  const segs = parseFurigana(furigana);
  if (segs.map(s => s.text).join('') !== sentence) return null;
  let pos = 0, out = '', inside = false;
  for (const s of segs) {
    const a = pos, b = pos + s.text.length;
    pos = b;
    if (b <= start || a >= end) continue;
    if (a < start || b > end) return null;   // 한자 묶음이 빈칸 경계에 걸침
    out += s.reading;
    inside = true;
  }
  return inside ? out : null;
}
// 기본형과 기본형 읽기에서 문장 속 형태의 읽기를 계산합니다.
function readingFromBase(word, reading, form, cls) {
  if (isKana(form)) return form;
  const p = commonPrefix(word, form);
  if (!p) return null;
  const baseTail = word.slice(p.length), formTail = form.slice(p.length);
  if (!isKana(baseTail || 'あ') || (formTail && !isKana(formTail))) return null;
  if (!reading.endsWith(baseTail)) return null;
  let stemReading = reading.slice(0, reading.length - baseTail.length);
  if (cls === 'kuru' && /来$/.test(p)) {    // 来る: こない / きます / くれば
    const k = formTail[0] || 'る';
    const sound = 'なずらさよい'.includes(k) ? 'こ' : 'るれ'.includes(k) ? 'く' : 'き';
    stemReading = stemReading.slice(0, -1) + sound;
  }
  return stemReading + formTail;
}

// ---------- 문제 만들기 ----------
// textToken: 색인에 없는 문장을 본문 검색으로 찾았을 때 쓰는 가상 토큰
const fromSentence = (word, sid, example, textToken = null) => {
  const idx = indices.get(sid);
  const text = jpn.get(sid) || example?.ja;
  if ((!idx && !textToken) || !text) return { reason: 'no-index' };
  let tok = textToken;
  if (!tok) {
    const heads = new Set([word.word, ...(word.other_forms || [])]);
    const hits = idx.tokens.filter(t => heads.has(t.head) && (!t.reading || t.reading === word.reading));
    if (hits.length !== 1) return { reason: hits.length ? 'multiple-tokens' : 'token-not-found' };
    tok = hits[0];
  }
  const cls = classify(word.pos);
  let form = tok.form;
  // 활용하지 않는 말(명사·부사 등)에 붙은 조사(待望の, 転々と)는 빈칸에서 빼고 뒤 문장으로 보냅니다.
  const inflects = cls.partOfSpeech === 'verb' || cls.partOfSpeech === 'adjective';
  if (!inflects && form !== word.word && form.startsWith(word.word) && isKana(form.slice(word.word.length))) form = word.word;
  const at = text.indexOf(form);
  if (at < 0 || text.indexOf(form, at + 1) >= 0) return { reason: 'form-not-unique' };
  const before = text.slice(0, at), after = text.slice(at + form.length);
  if (!before && !/[^\s。、！？!?.]/.test(after)) return { reason: 'whole-sentence' };
  if (text.length > 60) return { reason: 'too-long' };

  const viaFuri = example?.furigana ? readingFromFurigana(example.furigana, text, at, at + form.length) : null;
  const viaBase = readingFromBase(word.word, word.reading, form, cls.conjugationClass);
  const formReading = viaFuri || viaBase;
  if (!formReading || !isKana(formReading)) return { reason: 'no-reading' };

  // 어간(기본형과 같은 앞부분)과 활용 부분 분리. 활용하지 않는 말은 통째로 어간입니다.
  let stem = commonPrefix(word.word, form);
  if (!stem) stem = form.slice(0, commonPrefix(toHiragana(word.reading), toHiragana(form)).length);  // 표기는 문장 그대로
  if (!inflects || !stem) stem = form;
  const ending = form.slice(stem.length);

  const ko = jpnToKor.get(sid);
  const en = example?.en || (idx && eng.get(idx.engId)) || eng.get(jpnToEngLinks.get(sid));
  if (!ko && !en) return { reason: 'no-translation' };

  // 같은 단어의 다른 표기도 정답으로 인정합니다.
  // 예문이 가나로 쓴 うやまう → 敬う, 사전 표기 변형(剥がした ↔ 剝がした) 등.
  const aliases = new Set();
  const readingHira = toHiragana(formReading);
  for (const f of [word.word, ...(word.other_forms || [])]) {
    if (isKana(f)) continue;
    const alias = inflects || form !== word.word && !isKana(form) ? reinflect(f, toHiragana(word.reading), readingHira, cls.conjugationClass === 'kuru' ? 'K' : '')
      : (toHiragana(word.reading) === readingHira ? f : null);
    if (alias && alias !== form) aliases.add(alias);
  }
  return {
    score: (ko ? 100 : 0) + (tok.checked ? 20 : 0) + (example ? 10 : 0) + (viaFuri && viaBase && viaFuri !== viaBase ? -50 : 0) - Math.abs(text.length - 18) / 2,
    item: {
      id: 'ojlpt-' + word.id,
      category: 'exam',
      level: word.level,
      before, after,
      ...rubyFields(sid, text, at, at + form.length),
      translation: ko ? ko.text : en,
      translationLang: ko ? 'ko' : 'en',
      ...(ko ? { translationSource: 'tatoeba' } : {}),
      ...(ko && en ? { translationEn: en } : {}),
      answer: form,
      reading: formReading,
      ...(aliases.size ? { aliases: [...aliases] } : {}),
      base: word.word,
      baseReading: word.reading,
      stem: stem || form,
      ending,
      meaning: word.meanings.join(', '),
      meaningLang: 'en',
      grammar: cls.label + (ending && cls.partOfSpeech !== 'noun' ? ` · 활용 ～${ending}` : ''),
      romaji: toRomaji(formReading),
      partOfSpeech: cls.partOfSpeech,
      conjugationClass: cls.conjugationClass,
      source: 'openjlpt',
      exampleMatch: textToken ? 'text' : 'index',
      tatoebaId: sid,
      ...(ko ? { tatoebaKoId: ko.id } : {}),
    },
  };
};

// 본문 검색은 오인식 위험이 낮은 경우만: 활용하지 않는 말, 두 글자 이상(가나만이면 네 글자 이상),
// 읽기가 여럿인 표기(other_readings, 색인에서 다른 읽기로 쓰인 표기)는 제외.
const otherReadingHeads = new Set();
for (const { tokens } of indices.values()) for (const t of tokens) if (t.reading) otherReadingHeads.add(t.head + '\t' + t.reading);
const headsWithReading = new Map();
for (const key of otherReadingHeads) {
  const [h, r] = key.split('\t');
  if (!headsWithReading.has(h)) headsWithReading.set(h, new Set());
  headsWithReading.get(h).add(r);
}
function canTextSearch(w) {
  const { partOfSpeech } = classify(w.pos);
  if (partOfSpeech === 'verb' || partOfSpeech === 'adjective') return false;
  if (w.other_readings?.length) return false;
  if ([...(headsWithReading.get(w.word) || [])].some(r => toHiragana(r) !== toHiragana(w.reading))) return false;
  return isKana(w.word) ? w.word.length >= 4 : w.word.length >= 2;
}
const KANJI = /[一-龯々〆ヶ]/, KATA = /[ァ-ヺー]/;
function textSearch(w) {
  const edge = isKana(w.word) ? (KATA.test(w.word[0]) ? KATA : /[ぁ-ゖァ-ヺー]/) : KANJI;
  let best = null, n = 0;
  for (const [sid, text] of jpn) {
    const at = text.indexOf(w.word);
    if (at < 0 || text.length > 60) continue;
    const prev = text[at - 1] || '', next = text[at + w.word.length] || '';
    if (edge.test(prev) || edge.test(next)) continue;  // 더 긴 단어의 일부
    // 앞뒤 히라가나는 조사일 때만 허용 (待ち構えた, 小売り처럼 동사·송음절에 붙은 경우 제외)
    if (/[ぁ-ゖ]/.test(prev) && !'のをがはにでともへやか'.includes(prev)) continue;
    if (/[ぁ-ゖ]/.test(next) && !'をがはにのでともへやかよねだじ'.includes(next)) continue;
    if (!jpnToKor.has(sid) && !jpnToEngLinks.has(sid)) continue;
    const r = fromSentence(w, sid, null, { form: w.word, checked: false });
    if (r.item && (!best || r.score > best.score)) best = r;
    if (r.item && ++n >= 30) break;
  }
  return best;
}

// DeepL 번역 (scripts/translate-deepl.mjs가 만든 캐시). 예문 선택이 끝난 뒤에만 적용해
// 사람이 번역한 Tatoeba 한국어가 있는 문장을 고르는 기존 순서를 바꾸지 않습니다.
const deeplFile = path.join(cache, 'deepl-ko.json');
const deepl = fs.existsSync(deeplFile) ? JSON.parse(fs.readFileSync(deeplFile, 'utf8')) : {};
function applyDeepl(item) {
  if (item.translationLang === 'ko') return item;
  const t = deepl[String(item.tatoebaId)];
  if (!t?.ko || t.ja !== item.before + item.answer + item.after) return item;
  return { ...item, translation: t.ko, translationLang: 'ko', translationSource: 'deepl', translationEn: item.translation };
}

const report = { generatedAt: new Date().toISOString(), levels: {} };
fs.mkdirSync(path.join(root, 'src', 'vocab'), { recursive: true });
for (const level of levels) {
  const words = JSON.parse(fs.readFileSync(path.join(cache, 'openjlpt', level.toLowerCase() + '.json'), 'utf8'));
  const items = [], missing = [], reasons = {};
  let supplemented = 0, textSearched = 0;
  for (const w of words) {
    const tried = new Set();
    let best = null;
    for (const ex of w.examples || []) {
      tried.add(ex.tatoeba_id);
      const r = fromSentence(w, ex.tatoeba_id, ex);
      if (r.item) { if (!best || r.score > best.score) best = r; } else reasons[r.reason] = (reasons[r.reason] || 0) + 1;
    }
    // 보충: OpenJLPT 예문이 없거나 쓸 수 없으면 Tatoeba 색인에서 다른 문장을 찾습니다.
    if (!best || best.item.translationLang !== 'ko') {
      const pool = new Set([w.word, ...(w.other_forms || [])].flatMap(h => byHeadword.get(h) || []));
      let n = 0;
      for (const sid of pool) {
        if (tried.has(sid)) continue;
        if (best && !jpnToKor.has(sid)) continue;   // 이미 문제가 있으면 한국어 번역이 있는 문장만 추가로 봄
        if (++n > 80) break;
        const r = fromSentence(w, sid, null);
        if (r.item && (!best || r.score > best.score)) { best = r; }
      }
      if (best && !tried.has(best.item.tatoebaId)) supplemented++;
    }
    // 보충 2: 색인에도 없는 활용하지 않는 말은 Tatoeba 일본어 문장 전체에서 직접 찾습니다.
    if (!best && canTextSearch(w)) {
      const hit = textSearch(w);
      if (hit) { best = hit; textSearched++; }
    }
    if (best) items.push(applyDeepl(best.item)); else missing.push(`${w.word}(${w.reading})`);
  }
  const file = path.join(root, 'src', 'vocab', `jlpt-${level.toLowerCase()}.js`);
  fs.writeFileSync(file,
    `// 자동 생성 파일입니다. 직접 고치지 말고 scripts/build-jlpt.mjs를 다시 실행하세요.\n` +
    `// 데이터: OpenJLPT (CC BY-SA 4.0) — JMdict/EDRDG, Jonathan Waller JLPT 목록, Tatoeba (CC BY 2.0 FR).\n` +
    `// 이 파일은 CC BY-SA 4.0입니다. 출처는 DATA_LICENSE.md, 각 예문 출처는 tatoebaId를 참고하세요.\n` +
    `export default ${JSON.stringify(items, null, 0).replace(/\},\{/g, '},\n{')};\n`);
  report.levels[level] = {
    words: words.length, items: items.length, missing: missing.length,
    koreanSentence: items.filter(i => i.translationLang === 'ko').length,
    koreanByDeepl: items.filter(i => i.translationSource === 'deepl').length,
    supplementedFromTatoeba: supplemented, foundByTextSearch: textSearched, withEnding: items.filter(i => i.ending).length,
    rejectedExampleReasons: reasons, missingWords: missing,
  };
  console.log(level, JSON.stringify({ ...report.levels[level], missingWords: undefined }));
}
fs.writeFileSync(path.join(cache, 'build-report.json'), JSON.stringify(report, null, 2));
