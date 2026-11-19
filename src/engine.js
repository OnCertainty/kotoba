// 로마자 → 히라가나 변환, 정답 판정, 변환 후보 생성.

// 로마자 표. 각 줄은 "로마자 가나" 쌍의 나열입니다.
const rows = [
  // 기본 50음
  'a あ i い u う e え o お',
  'ka か ki き ku く ke け ko こ ca か cu く co こ qu く',
  'sa さ shi し si し su す se せ so そ',
  'ta た chi ち ti ち tsu つ tu つ te て to と',
  'na な ni に nu ぬ ne ね no の',
  'ha は hi ひ fu ふ hu ふ he へ ho ほ',
  'ma ま mi み mu む me め mo も',
  'ya や yu ゆ yo よ ra ら ri り ru る re れ ro ろ wa わ wo を',
  'ga が gi ぎ gu ぐ ge げ go ご za ざ ji じ zi じ zu ず ze ぜ zo ぞ',
  'da だ di ぢ du づ de で do ど ba ば bi び bu ぶ be べ bo ぼ pa ぱ pi ぴ pu ぷ pe ぺ po ぽ',
  // 요음
  'kya きゃ kyi きぃ kyu きゅ kye きぇ kyo きょ',
  'sha しゃ shu しゅ she しぇ sho しょ sya しゃ syi しぃ syu しゅ sye しぇ syo しょ',
  'cha ちゃ chu ちゅ che ちぇ cho ちょ tya ちゃ tyi ちぃ tyu ちゅ tye ちぇ tyo ちょ cya ちゃ cyi ちぃ cyu ちゅ cye ちぇ cyo ちょ',
  'nya にゃ nyi にぃ nyu にゅ nye にぇ nyo にょ hya ひゃ hyi ひぃ hyu ひゅ hye ひぇ hyo ひょ',
  'mya みゃ myi みぃ myu みゅ mye みぇ myo みょ rya りゃ ryi りぃ ryu りゅ rye りぇ ryo りょ',
  'gya ぎゃ gyi ぎぃ gyu ぎゅ gye ぎぇ gyo ぎょ',
  'ja じゃ ju じゅ je じぇ jo じょ jya じゃ jyi じぃ jyu じゅ jye じぇ jyo じょ zya じゃ zyi じぃ zyu じゅ zye じぇ zyo じょ',
  'dya ぢゃ dyi ぢぃ dyu ぢゅ dye ぢぇ dyo ぢょ',
  'bya びゃ byi びぃ byu びゅ bye びぇ byo びょ pya ぴゃ pyi ぴぃ pyu ぴゅ pye ぴぇ pyo ぴょ',
  // 외래어 표기
  'fa ふぁ fi ふぃ fe ふぇ fo ふぉ fya ふゃ fyu ふゅ fyo ふょ',
  'va ゔぁ vi ゔぃ vu ゔ ve ゔぇ vo ゔぉ vya ゔゃ vyu ゔゅ vyo ゔょ',
  'tsa つぁ tsi つぃ tse つぇ tso つぉ',
  'thi てぃ thu てゅ dhi でぃ dhu でゅ twu とぅ dwu どぅ',
  'wi うぃ we うぇ whi うぃ whe うぇ who うぉ ye いぇ',
  'kwa くぁ qa くぁ qi くぃ qe くぇ qo くぉ gwa ぐぁ',
  // 작은 글자 (x 또는 l 접두)
  'xa ぁ xi ぃ xu ぅ xe ぇ xo ぉ la ぁ li ぃ lu ぅ le ぇ lo ぉ',
  'xya ゃ xyu ゅ xyo ょ lya ゃ lyu ゅ lyo ょ',
  'xtu っ ltu っ xtsu っ ltsu っ',
  'xwa ゎ lwa ゎ xka ゕ lka ゕ xke ゖ lke ゖ xn ん',
];
const map = Object.fromEntries(rows.flatMap(row => {
  const p = row.split(' ');
  return Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]);
}));
const MAX_KEY = Math.max(...Object.keys(map).map(k => k.length));
const CONSONANT = /[bcdfghjklmpqrstvwxz]/;

// finalize=true면 끝에 남은 n을 ん으로 확정합니다. 입력 중에는 false로 둡니다.
export function toKana(value, finalize = false) {
  const s = value.toLowerCase();
  let out = '';
  for (let i = 0; i < s.length;) {
    const c = s[i], n1 = s[i + 1];
    if (c === 'n') {
      if (n1 === "'") { out += 'ん'; i += 2; continue; }
      if (n1 === 'n') {
        // nn + 모음/y: 앞 n만 ん (konnichi). 그 외 nn: ん 하나 (shinnbun)
        out += 'ん';
        i += (i + 2 < s.length && /[aiueoy]/.test(s[i + 2])) ? 1 : 2;
        continue;
      }
      if ((n1 && !/[aiueoy]/.test(n1)) || (!n1 && finalize)) { out += 'ん'; i++; continue; }
    }
    // 촉음: 같은 자음 반복(kk, tt, ss…)과 tch(っち)
    if (CONSONANT.test(c) && (c === n1 || (c === 't' && n1 === 'c' && s[i + 2] === 'h'))) {
      out += 'っ'; i++; continue;
    }
    let found = false;
    for (let len = MAX_KEY; len >= 1; len--) {
      const key = s.slice(i, i + len);
      if (key.length === len && map[key]) { out += map[key]; i += len; found = true; break; }
    }
    if (!found) { out += c === '-' ? 'ー' : c; i++; }
  }
  return out;
}

export const toHiragana = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
export const toKatakana = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96));
export const normalize = s => toHiragana(s.normalize('NFKC').trim().replace(/\s/g, ''));

// 가나의 모음 (장음 판정용)
const VOWEL_OF = {};
for (const [v, chars] of Object.entries({
  a: 'あかさたなはまやらわがざだばぱぁゃゎゕ',
  i: 'いきしちにひみりぎじぢびぴぃ',
  u: 'うくすつぬふむゆるぐずづぶぷぅゅゔ',
  e: 'えけせてねへめれげぜでべぺぇゖ',
  o: 'おこそとのほもよろをごぞどぼぽぉょ',
})) for (const ch of chars) VOWEL_OF[ch] = v;
const VOWEL_KANA = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' };
// 장음 ー 자리에 입력해도 되는 모음 (oo/ou, ee/ei 등)
const LONG_OK = { a: 'あ', i: 'い', u: 'う', e: 'えい', o: 'おう' };

// 입력 가나 typed가 정답 읽기 reading과 같은 단어로 볼 수 있는지 판정합니다.
// - 조사 규칙: は→wa, へ→e, を→o (단어 첫 글자는 제외. はし를 washi로 받지 않기 위함)
// - ぢ/づ를 ji/zu로 입력해도 허용
// - longVowel=true면 장음 ー 자리에 모음 입력을 허용 (koohii → コーヒー). 후보 생성 전용
export function kanaEquivalent(typed, reading, { longVowel = false } = {}) {
  // 빠른 거르기: 공백·반각 문자가 없으면 정규화해도 길이가 그대로이므로 길이가 다르면 바로 false
  if (typed.length !== reading.length && !/[\s｡-ﾟ]/.test(typed + reading)) return false;
  const a = normalize(typed), b = normalize(reading);
  if (a === b) return true;
  if (a.length !== b.length || !a.length) return false;
  for (let i = 0; i < b.length; i++) {
    const t = a[i], r = b[i];
    if (t === r) continue;
    if (i > 0 && ((r === 'は' && t === 'わ') || (r === 'へ' && t === 'え'))) continue;
    if (r === 'を' && t === 'お') continue;
    if ((r === 'ぢ' && t === 'じ') || (r === 'づ' && t === 'ず')) continue;
    if (longVowel && r === 'ー' && i > 0) {
      const v = VOWEL_OF[b[i - 1]] || VOWEL_OF[a[i - 1]];
      if (v && LONG_OK[v].includes(t)) continue;
    }
    return false;
  }
  return true;
}

// 모음 반복을 ー로 바꾼 가타카나 (こおひい → コーヒー)
export function toKatakanaLong(kana) {
  let out = '';
  for (let i = 0; i < kana.length; i++) {
    const ch = kana[i], prev = kana[i - 1];
    const v = prev && VOWEL_OF[prev];
    out += (i > 0 && v && ch === VOWEL_KANA[v]) ? 'ー' : ch;   // 작은 글자 뒤도 포함 (にゅうす → ニュース)
  }
  return toKatakana(out);
}

export function matches(value, item) {
  const v = normalize(value);
  if ([item.answer, item.reading, ...(item.aliases || [])].some(a => normalize(a) === v)) return true;
  return kanaEquivalent(v, item.reading);
}

const extra = {
  'はし': ['橋', '箸', '端'], 'あめ': ['雨', '飴'], 'かみ': ['紙', '神', '髪'], 'きく': ['聞く', '聴く', '菊'],
  'かえる': ['帰る', '変える', '買える', '蛙'], 'あう': ['会う', '合う', '遭う'], 'みる': ['見る', '観る'], 'のむ': ['飲む', '呑む'],
};

// 변환 사전 (scripts/build-ime-dict.mjs가 만든 텍스트)을 조회용 구조로 바꿉니다.
// 줄 형식: 읽기\t점수\t표기,표기…  또는  읽기\t=\t기준읽기(별칭). 읽기 기준으로 정렬되어 있습니다.
export function createImeDict(text) {
  const keys = [], scores = [], values = [];
  for (const line of text.split('\n')) {
    const a = line.indexOf('\t'), b = line.indexOf('\t', a + 1);
    keys.push(line.slice(0, a)); scores.push(line.slice(a + 1, b)); values.push(line.slice(b + 1));
  }
  const find = key => {   // 이진 탐색: key 이상인 첫 위치
    let lo = 0, hi = keys.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (keys[mid] < key) lo = mid + 1; else hi = mid; }
    return lo;
  };
  // 표기 항목 "食べる:1" → { form: '食べる', codes: '1' }
  const parseForm = s => { const c = s.indexOf(':'); return c < 0 ? { form: s, codes: '' } : { form: s.slice(0, c), codes: s.slice(c + 1) }; };
  const resolve = i => {
    if (scores[i] !== '=') return { entries: values[i].split(',').map(parseForm), score: Number(scores[i]) };
    const j = find(values[i]);
    return keys[j] === values[i] ? resolve(j) : { entries: [], score: 99 };
  };
  return {
    size: keys.length,
    // 읽기가 정확히 같은 표기들 (빈도 순)
    exact(key) { const i = find(key); return keys[i] === key ? resolve(i).entries.map(e => e.form) : []; },
    // 활용 코드와 점수까지 포함한 조회 (역활용용)
    lookup(key) { const i = find(key); return keys[i] === key ? resolve(i) : { entries: [], score: 99 }; },
    // key로 시작하는 더 긴 읽기의 표기들 (휴대폰 자판의 예측 후보처럼). 빈도 → 짧은 읽기 순
    predict(key, limit = 10) {
      const hits = [];
      for (let i = find(key) + 1; i < keys.length && keys[i].startsWith(key) && hits.length < 3000; i++) {
        if (scores[i] === '=') continue;
        hits.push({ key: keys[i], score: Number(scores[i]), form: parseForm(values[i].split(',')[0]).form });
      }
      hits.sort((a, b) => a.score - b.score || a.key.length - b.key.length);
      return hits.slice(0, limit).map(h => h.form);
    },
  };
}

// ---------- 역활용 (활용형 → 기본형) ----------
// 형태 종류 비트. 규칙은 "inT에 해당하는 형태의 끝 i를 o로 바꾸면 outT 형태가 된다"는 뜻입니다.
const V1 = 1, V5 = 2, VK = 4, VS = 8, ADJ = 16, MASU = 32, TE = 64, PAST = 128, IKU = 256, ARU = 512;
const ANY = 0xffff, WORD = V1 | V5 | VK | VS | ADJ | IKU | ARU;
const CODE_BITS = { 1: V1, 5: V5, k: V5 | IKU, a: V5 | ARU, K: VK, S: VS, I: ADJ };
const RULES = [];
const rule = (i, o, inT, outT, first = false) => RULES.push({ i, o, inT, outT, first });   // first: 입력 그대로일 때만 적용
// ます형, た형 계열
for (const s of ['ました', 'ません', 'ませんでした', 'ましょう', 'まして', 'ませんか']) rule(s, 'ます', ANY, MASU);
rule('たら', 'た', ANY, PAST); rule('だら', 'だ', ANY, PAST); rule('たり', 'た', ANY, PAST); rule('だり', 'だ', ANY, PAST);
// て형 + 보조 동사 (食べている, 書いておく, 読んでしまう …)
for (const [aux, t] of [['いる', V1], ['る', V1], ['ある', V5], ['おく', V5], ['しまう', V5], ['みる', V1], ['くれる', V1],
  ['もらう', V5], ['あげる', V1], ['いく', V5 | IKU], ['くる', VK], ['ください', ANY], ['ほしい', ADJ], ['も', ANY], ['は', ANY]]) {
  rule('て' + aux, 'て', t, TE); rule('で' + aux, 'で', t, TE);
}
rule('ちゃう', 'て', V5, TE); rule('じゃう', 'で', V5, TE); rule('とく', 'て', V5, TE); rule('どく', 'で', V5, TE);
// 5단 동사: [あ단, い단, え단, お단, て·た형 앞 글자]
const GODAN = { う: 'わいえおっ', く: 'かきけこい', ぐ: 'がぎげごい', す: 'さしせそし', つ: 'たちてとっ', ぬ: 'なにねのん', ぶ: 'ばびべぼん', む: 'まみめもん', る: 'らりれろっ' };
for (const [u, [a, i, e, o, t]] of Object.entries(GODAN)) {
  const voiced = 'ぐぬぶむ'.includes(u);
  rule(a + 'ない', u, ADJ, V5); rule(a + 'ず', u, ANY, V5); rule(a + 'ずに', u, ANY, V5);
  rule(i + 'ます', u, MASU, V5); rule(t + (voiced ? 'で' : 'て'), u, TE, V5); rule(t + (voiced ? 'だ' : 'た'), u, PAST, V5);
  rule(e + 'ば', u, ANY, V5); rule(o + 'う', u, ANY, V5); rule(e, u, ANY, V5, true);           // 가정, 의지, 명령
  rule(e + 'る', u, V1, V5); rule(a + 'れる', u, V1, V5); rule(a + 'せる', u, V1, V5);        // 가능, 수동, 사역
  if (u !== 'す') rule(a + 'される', u, V1, V5);                                             // 사역수동 (축약형)
  rule(i + 'たい', u, ADJ, V5); rule(i + 'ながら', u, ANY, V5); rule(i + 'なさい', u, ANY, V5); rule(i + 'そう', u, ANY, V5);
  rule(i, u, ANY, V5, true);                                                                 // ます형 어간 (読み, 書き)
}
rule('って', 'く', TE, IKU); rule('った', 'く', PAST, IKU);                                  // 行く → 行って
rule('います', 'る', MASU, ARU); rule('い', 'る', ANY, ARU, true);                           // くださる → ください
// 1단 동사
rule('ない', 'る', ADJ, V1); rule('ず', 'る', ANY, V1); rule('ずに', 'る', ANY, V1); rule('ます', 'る', MASU, V1);
rule('て', 'る', TE, V1); rule('た', 'る', PAST, V1); rule('れば', 'る', ANY, V1); rule('よう', 'る', ANY, V1);
rule('ろ', 'る', ANY, V1); rule('よ', 'る', ANY, V1); rule('られる', 'る', V1, V1); rule('れる', 'る', V1, V1);
rule('させる', 'る', V1, V1); rule('させられる', 'る', V1, V1); rule('たい', 'る', ADJ, V1);
rule('ながら', 'る', ANY, V1); rule('なさい', 'る', ANY, V1); rule('そう', 'る', ANY, V1); rule('', 'る', ANY, V1, true);
// 来る
for (const [s, t] of [['こない', ADJ], ['きます', MASU], ['きて', TE], ['きた', PAST], ['くれば', ANY], ['こよう', ANY], ['こい', ANY],
  ['こられる', V1], ['こさせる', V1], ['きたい', ADJ], ['きながら', ANY], ['こず', ANY]]) rule(s, 'くる', t, VK);
// する (勉強した → 勉強する)
for (const [s, t] of [['しない', ADJ], ['します', MASU], ['して', TE], ['した', PAST], ['すれば', ANY], ['しよう', ANY], ['しろ', ANY],
  ['せよ', ANY], ['される', V1], ['させる', V1], ['させられる', V1], ['したい', ADJ], ['しながら', ANY], ['しなさい', ANY],
  ['せず', ANY], ['せずに', ANY], ['できる', V1]]) rule(s, 'する', t, VS);
// い형용사 (高かった, 高くない, 高くて)
for (const s of ['かった', 'くて', 'ければ', 'く', 'さ', 'そう', 'すぎる']) rule(s, 'い', ANY, ADJ);
rule('くない', 'い', ADJ, ADJ);

// 입력한 가나를 기본형 후보들로 되돌립니다. [{ text, type, depth }]
export function deinflect(kana, maxDepth = 5) {
  const out = [], seen = new Set();
  const queue = [{ text: kana, type: ANY, depth: 0 }];
  while (queue.length) {
    const c = queue.shift();
    if (c.depth >= maxDepth) continue;
    for (const r of RULES) {
      if (r.first && c.depth > 0) continue;
      if (!(c.type & r.inT) || !c.text.endsWith(r.i)) continue;
      const text = c.text.slice(0, c.text.length - r.i.length) + r.o;
      if (text.length < 2 || text === kana) continue;
      const key = text + '|' + r.outT;
      if (seen.has(key)) continue;
      seen.add(key);
      const next = { text, type: r.outT, depth: c.depth + 1 };
      out.push(next); queue.push(next);
    }
  }
  return out;
}

// 기본형 표기(食べる)와 읽기(たべる)를 보고, 입력한 활용형 읽기(たべたかった)에 맞게 다시 붙입니다 → 食べたかった
export function reinflect(form, baseReading, typed, codes = "") {
  if (toHiragana(form) === baseReading) return null;   // 가나 표기는 입력 그대로와 같음
  let k = 0;
  while (k < form.length && k < baseReading.length && form[form.length - 1 - k] === baseReading[baseReading.length - 1 - k]) k++;
  const fStem = form.slice(0, form.length - k), rStem = baseReading.slice(0, baseReading.length - k);
  if (codes.includes('K') && fStem.endsWith('来') && rStem && typed.startsWith(rStem.slice(0, -1))) {
    return fStem + typed.slice(rStem.length);   // 来る: く/き/こ 어느 쪽이든 来 + 어미
  }
  return typed.startsWith(rStem) ? fStem + typed.slice(rStem.length) : null;
}

// 활용형 입력의 한자 변환 후보 (점수 순)
export function conjugatedCandidates(kana, dict, limit = 8) {
  if (!dict || kana.length < 2) return [];
  const found = new Map();
  const put = (text, score) => { if (text && text !== kana && (!found.has(text) || found.get(text) > score)) found.set(text, score); };
  for (const c of deinflect(kana)) {
    if (!(c.type & WORD)) continue;
    const { entries, score } = dict.lookup(c.text);
    entries.forEach((e, idx) => {
      const bits = [...e.codes].reduce((b, ch) => b | (CODE_BITS[ch] || 0), 0);
      if (bits & c.type & WORD) put(reinflect(e.form, c.text, kana, e.codes), score + idx * 2 + c.depth * 3);
    });
    // する가 붙는 명사: べんきょうした → べんきょう(勉強) + した
    if ((c.type & VS) && c.text.endsWith('する') && c.text.length > 2) {
      const noun = c.text.slice(0, -2), hit = dict.lookup(noun);
      hit.entries.forEach((e, idx) => {
        if (e.codes.includes('V') && toHiragana(e.form) !== noun) put(e.form + kana.slice(noun.length), hit.score + idx * 2 + c.depth * 3 + 5);
      });
    }
  }
  return [...found].sort((a, b) => a[1] - b[1]).slice(0, limit).map(([t]) => t);
}

// 로마자 입력의 변환 후보. 순서: 사전 일치(빈도 순) → 앱 데이터 일치(활용형 정답 포함)
// → 히라가나·가타카나 그대로 → 사전 예측(입력으로 시작하는 단어)
export function candidates(reading, data, dict = null) {
  if (!reading) return [reading];
  const exact = [], loose = [];
  for (const d of data) {
    if (d.reading === reading) exact.push(d.answer);
    else if (kanaEquivalent(reading, d.reading, { longVowel: true })) loose.push(d.answer);
    if (d.baseReading === reading) exact.push(d.base);
    else if (d.baseReading && kanaEquivalent(reading, d.baseReading, { longVowel: true })) loose.push(d.base);
  }
  const kata = toKatakana(reading), kataLong = toKatakanaLong(reading);
  const isKana = /^[ぁ-ゖー]+$/.test(reading);
  const fromDict = isKana && dict ? dict.exact(reading) : [];
  const predicted = isKana && dict && reading.length >= 2 ? dict.predict(reading, 10) : [];
  const conjugated = isKana && dict ? conjugatedCandidates(reading, dict) : [];
  return [...new Set([
    ...fromDict, ...conjugated, ...(extra[reading] || []), ...exact, ...loose, reading,
    ...(isKana ? [kataLong, kata] : []), ...predicted,
  ])];
}

// 가나 → 로마자 (힌트 표시와 테스트용). toKana(toRomaji(x), true) === x 가 되도록 만듭니다.
const reverse = {};
for (const [k, v] of Object.entries(map)) {
  if (!reverse[v] || k.length < reverse[v].length) reverse[v] = k;
}
Object.assign(reverse, { 'し': 'shi', 'ち': 'chi', 'つ': 'tsu', 'ふ': 'fu', 'じ': 'ji', 'ぢ': 'di', 'づ': 'du', 'を': 'wo', 'ん': 'n',
  'しゃ': 'sha', 'しゅ': 'shu', 'しょ': 'sho', 'ちゃ': 'cha', 'ちゅ': 'chu', 'ちょ': 'cho', 'じゃ': 'ja', 'じゅ': 'ju', 'じょ': 'jo',
  'ぁ': 'xa', 'ぃ': 'xi', 'ぅ': 'xu', 'ぇ': 'xe', 'ぉ': 'xo', 'ゃ': 'xya', 'ゅ': 'xyu', 'ょ': 'xyo', 'ゎ': 'xwa' });
export function toRomaji(kana) {
  const s = toHiragana(kana);
  let out = '';
  for (let i = 0; i < s.length;) {
    if (s[i] === 'っ') {
      const next = reverse[s.slice(i + 1, i + 3)] || reverse[s[i + 1]];
      if (next && CONSONANT.test(next[0])) { out += next.startsWith('ch') ? 't' : next[0]; i++; continue; }
      out += 'xtu'; i++; continue;
    }
    if (s[i] === 'ん') {
      const next = reverse[s.slice(i + 1, i + 3)] || reverse[s[i + 1]] || '';
      out += (next && /^[aiueoy]/.test(next)) ? "n'" : 'n';
      i++; continue;
    }
    if (s[i] === 'ー') { out += '-'; i++; continue; }
    const two = s.slice(i, i + 2);
    if (two.length === 2 && reverse[two]) { out += reverse[two]; i += 2; continue; }
    out += reverse[s[i]] ?? s[i]; i++;
  }
  return out;
}
