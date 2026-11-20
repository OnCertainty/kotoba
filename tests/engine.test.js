import test from 'node:test';
import assert from 'node:assert/strict';
import { toKana, toRomaji, candidates, matches, normalize, kanaEquivalent, createImeDict, deinflect, toKatakanaLong } from '../src/engine.js';
import imeText from '../src/vocab/ime-dict.js';
import { data } from '../src/data.js';
import n1 from '../src/vocab/jlpt-n1.js';
import n2 from '../src/vocab/jlpt-n2.js';
import n3 from '../src/vocab/jlpt-n3.js';
import n4 from '../src/vocab/jlpt-n4.js';
import n5 from '../src/vocab/jlpt-n5.js';

const jlpt = [...n5, ...n4, ...n3, ...n2, ...n1];
const all = [...data, ...jlpt];
const ime = createImeDict(imeText);

test('every sample romanization matches reading', () => {
  for (const d of data) assert.equal(toKana(d.romaji, true), d.reading, d.id);
});

test('nasal, doubled consonants and contracted sounds', () => {
  for (const [a, b] of [['konnichiha', 'こんにちは'], ['konnichiwa', 'こんにちわ'], ['shinbun', 'しんぶん'], ["kan'i", 'かんい'],
    ['kitte', 'きって'], ['gakkou', 'がっこう'], ['ryokou', 'りょこう'], ['nn', 'ん'], ['pan', 'ぱん'], ['xn', 'ん']]) assert.equal(toKana(a, true), b, a);
  assert.equal(toKana('n'), 'n');
});

test('tch and small kana (x / l prefixes)', () => {
  for (const [a, b] of [['atchi', 'あっち'], ['kotchi', 'こっち'], ['matcha', 'まっちゃ'], ['ltu', 'っ'], ['xtu', 'っ'], ['ltsu', 'っ'],
    ['la', 'ぁ'], ['li', 'ぃ'], ['xyo', 'ょ'], ['lya', 'ゃ'], ['lwa', 'ゎ'], ['lka', 'ゕ'], ['kilya', 'きゃ'], ['fa-suto', 'ふぁーすと'],
    ['thi-', 'てぃー'], ['she-ru', 'しぇーる'], ['jye', 'じぇ'], ['tsa', 'つぁ'], ['wi', 'うぃ'], ['dhu', 'でゅ']]) assert.equal(toKana(a, true), b, a);
});

test('particle rules: ha/he/wo may be typed as wa/e/o (not at word start)', () => {
  assert.ok(kanaEquivalent(toKana('konnichiwa', true), 'こんにちは'));
  assert.ok(kanaEquivalent(toKana('konbanwa', true), 'こんばんは'));
  assert.ok(kanaEquivalent('ちじむ', 'ちぢむ'));
  assert.equal(kanaEquivalent('わし', 'はし'), false);
  assert.ok(matches('こんにちわ', { answer: 'こんにちは', reading: 'こんにちは' }));
  assert.ok(candidates(toKana('konnichiwa', true), [{ answer: 'こんにちは', reading: 'こんにちは', base: 'こんにちは', baseReading: 'こんにちは' }]).includes('こんにちは'));
});

test('katakana long vowels are reachable through candidates only', () => {
  const coffee = { answer: 'コーヒー', reading: 'コーヒー', base: 'コーヒー', baseReading: 'コーヒー' };
  assert.ok(candidates(toKana('koohii', true), [coffee]).includes('コーヒー'));
  assert.ok(candidates(toKana('ko-hi-', true), [coffee]).includes('コーヒー'));
  assert.ok(candidates(toKana('erebeetaa', true), []).includes('エレベーター'));
  assert.ok(candidates(toKana('kooto', true), []).includes('コート'));
  assert.equal(matches('こおひい', coffee), false);
  assert.ok(matches('コーヒー', coffee));
});

test('candidate alternatives', () => {
  assert.deepEqual(candidates('はし', data).slice(0, 4), ['橋', '箸', '端', 'はし']);
  assert.ok(candidates('のみます', data).includes('飲みます'));
});

test('answers allow kana and kanji but reject incorrect conjugation', () => {
  assert.ok(matches('飲みます', data[0])); assert.ok(matches('のみます', data[0])); assert.ok(matches('ノミマス', data[0]));
  assert.equal(matches('飲む', data[0]), false); assert.equal(normalize(' のみます '), 'のみます');
});

test('toRomaji round-trips through toKana', () => {
  for (const k of ['こんにちは', 'がっこう', 'まっちゃ', 'かんい', 'しんや', 'こんな', 'ちぢむ', 'ふぃるむ', 'きゃく']) assert.equal(toKana(toRomaji(k), true), k, k);
});

test('unique IDs across samples and JLPT data', () => {
  assert.equal(new Set(all.map(d => d.id)).size, all.length);
});

test('sample data fields are complete', () => {
  for (const d of data) for (const v of Object.values(d)) assert.ok(v, d.id);
});

test('JLPT data is consistent', () => {
  assert.ok(n1.length > 2000 && n2.length > 1000 && n3.length > 1000 && n4.length > 500 && n5.length > 500);
  for (const [lv, list] of [['N1', n1], ['N2', n2], ['N3', n3], ['N4', n4], ['N5', n5]]) for (const d of list) assert.equal(d.level, lv, d.id);
  const required = ['id', 'level', 'answer', 'reading', 'base', 'baseReading', 'stem', 'meaning', 'grammar', 'romaji', 'translation', 'tatoebaId'];
  for (const d of jlpt) {
    for (const k of required) assert.ok(d[k], `${d.id} ${k}`);
    assert.equal(d.stem + d.ending, d.answer, d.id);                       // 어간 + 활용 = 정답
    assert.ok(d.before + d.after !== '', d.id);
    assert.equal(toKana(d.romaji, true), normalize(d.reading).replace(/ー/g, 'ー'), d.id);  // 힌트 로마자로 읽기 입력 가능
    assert.ok(/^[ぁ-ゖァ-ヺー]+$/.test(d.reading), d.id);
    assert.ok(matches(d.answer, d) && matches(d.reading, d), d.id);
    assert.ok(candidates(normalize(d.reading), all, ime).slice(0, 16).includes(d.answer), d.id);  // 로마자 입력 후 화면에 보이는 후보(16개)에서 정답 선택 가능
  }
});

const conv = romaji => candidates(toKana(romaji, true), all, ime);

test('IME dictionary: words outside the app data get kanji candidates', () => {
  assert.ok(ime.size > 25000);
  assert.equal(conv('shakai')[0], '社会');
  assert.deepEqual(conv('hashi').slice(0, 3), ['橋', '端', '箸']);
  assert.ok(conv('kikou').slice(0, 3).includes('気候'));
  assert.ok(conv('sensei').includes('先生'));
  assert.ok(conv('nihon').includes('日本'));
  assert.ok(conv('taberu').includes('食べる'));
});

test('IME dictionary: aliases for long vowels, wa and ji/zu', () => {
  assert.equal(ime.exact('こおひい')[0], 'コーヒー');
  assert.ok(conv('koohii').includes('コーヒー'));
  assert.ok(conv('konnichiwa').includes('こんにちは'));
  assert.ok(conv('chijimu').includes('縮む'));
});

test('IME dictionary: prefix predictions like a phone keyboard', () => {
  assert.ok(ime.predict('しゃか').includes('社会'));
  assert.ok(conv('shaka').includes('社会'));
  assert.ok(ime.predict('たべ').some(f => f.startsWith('食べ')));
  assert.deepEqual(ime.exact('ぬぬぬぬ'), []);
});


test('conjugated input converts to kanji (deinflect → dictionary → reattach)', () => {
  const cases = {
    tabetakatta: '食べたかった', tabeteimasu: '食べています', ikimashita: '行きました', itte: '行って', kaita: '書いた',
    yonde: '読んで', yomimasen: '読みません', benkyoushita: '勉強した', benkyoushimasu: '勉強します', kita: '来た', konai: '来ない',
    takakatta: '高かった', takakunai: '高くない', takakute: '高くて', yokatta: '良かった', kudasai: '下さい', kaetta: '帰った',
    aishiteiru: '愛している', tabesaserareta: '食べさせられた', kakareru: '書かれる', hanashiteimashita: '話していました',
    matte: '待って', shinda: '死んだ', oyoide: '泳いで', omoidashita: '思い出した', yobitometa: '呼び止めた', yomi: '読み',
  };
  for (const [romaji, want] of Object.entries(cases)) assert.ok(conv(romaji).includes(want), `${romaji} → ${want}: ${conv(romaji).slice(0, 8)}`);
});

test('deinflection chains rules but stays bounded', () => {
  const bases = deinflect('たべさせられなかった').map(c => c.text);
  assert.ok(bases.includes('たべる'));
  assert.ok(deinflect('はなしていませんでした').length < 200);
  assert.deepEqual(conv('shakai').filter(c => c.startsWith('社会') && c !== '社会' && !ime.predict('しゃかい', 20).includes(c)), []);
});

test('kana-written answers also accept the same word in kanji (aliases)', () => {
  const byId = id => jlpt.find(d => d.id === id);
  const uyamau = byId('ojlpt-d95334bf4d');                 // 예문: うやまう, 기본형: 敬う
  assert.ok(matches('敬う', uyamau) && matches('うやまう', uyamau));
  assert.equal(matches('欠う', uyamau), false);
  assert.ok(matches('却って', byId('ojlpt-8d3e656e69')));
  for (const d of jlpt) for (const a of d.aliases || []) {
    assert.notEqual(a, d.answer, d.id);
    assert.ok(/[一-龯々〆ヶ]/.test(a), `${d.id} alias ${a} should contain kanji`);
  }
});

test('katakana long vowels after small kana', () => {
  assert.equal(toKatakanaLong('にゅうす'), 'ニュース');
  assert.equal(toKatakanaLong('しゃあぷ'), 'シャープ');
  assert.ok(candidates(toKana('nyuusu', true), []).includes('ニュース'));
});

test('example sentences carry furigana that matches the original text', () => {
  const strip = s => s.replace(/\{([^|}]+)\|([^}]+)\}/g, '$1');
  const withKanji = jlpt.filter(d => /[一-龯々]/.test(d.before + d.after));
  const covered = withKanji.filter(d => d.beforeRuby || d.afterRuby);
  assert.ok(covered.length / withKanji.length > 0.97, `${covered.length}/${withKanji.length}`);
  for (const d of jlpt) {
    if (d.beforeRuby) assert.equal(strip(d.beforeRuby), d.before, d.id);
    if (d.afterRuby) assert.equal(strip(d.afterRuby), d.after, d.id);
    for (const [, , r] of `${d.beforeRuby || ''}${d.afterRuby || ''}`.matchAll(/\{([^|}]+)\|([^}]+)\}/g)) assert.ok(/^[ぁ-ゖー]+$/.test(r), `${d.id} ${r}`);
    if (d.beforeRuby || d.afterRuby) assert.ok(['openjlpt', 'tatoeba'].includes(d.furigana), d.id);
  }
});

test('Korean translations: Tatoeba (human) first, DeepL for the rest, English kept for reference', () => {
  for (const d of jlpt) {
    if (d.translationLang === 'ko') {
      assert.ok(['tatoeba', 'deepl'].includes(d.translationSource), d.id);
      assert.ok(/[가-힣]/.test(d.translation), `${d.id} ${d.translation}`);
    }
    if (d.translationSource === 'deepl') assert.ok(d.translationEn && !d.tatoebaKoId, d.id);
    if (d.tatoebaKoId) assert.equal(d.translationSource, 'tatoeba', d.id);
  }
});
