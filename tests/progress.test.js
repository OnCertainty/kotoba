import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRecord, recordAnswer, buildLists, sortList, clampSessionSize } from '../src/progress.js';

const T = 1_700_000_000_000, MIN = 60_000, DAY = 86_400_000;

test('recordAnswer counts right/wrong answers and remembers their times', () => {
  let r = recordAnswer(undefined, false, T);
  assert.deepEqual([r.attempts, r.correct, r.wrong, r.streak, r.lastWrong, r.lastCorrect], [1, 0, 1, 0, T, null]);
  assert.equal(r.due, T + 10 * MIN);
  r = recordAnswer(r, true, T + 1000);
  assert.deepEqual([r.attempts, r.correct, r.wrong, r.streak, r.lastWrong, r.lastCorrect], [2, 1, 1, 1, T, T + 1000]);
  assert.equal(r.due, T + 1000 + DAY);
  r = recordAnswer(r, true, T + 2000);
  assert.equal(r.due, T + 2000 + 2 * DAY);
  r = recordAnswer(r, false, T + 3000);
  assert.deepEqual([r.wrong, r.streak, r.lastWrong, r.lastCorrect], [2, 0, T + 3000, T + 2000]);
});

test('old records without wrong/lastWrong/lastCorrect are filled in', () => {
  const r = normalizeRecord({ attempts: 5, correct: 2, streak: 1, due: T, last: T - 5 });
  assert.equal(r.wrong, 3);
  assert.equal(r.lastWrong, T - 5);
  assert.equal(r.lastCorrect, T - 5);
  assert.equal(normalizeRecord({ attempts: 2, correct: 2, last: T }).lastWrong, null);
  assert.equal(recordAnswer({ attempts: 1, correct: 0, streak: 0, last: T }, true, T + 1).wrong, 1);
});

test('lists: wrong (never right) / recovered (right at least once) / saved / all', () => {
  const data = ['a', 'b', 'c', 'd'].map(id => ({ id }));
  const progress = {
    a: recordAnswer(undefined, false, T),                         // 틀림만
    b: recordAnswer(recordAnswer(undefined, false, T), true, T + 1), // 틀린 뒤 맞힘
    c: recordAnswer(undefined, true, T),                          // 맞힘만
  };
  const l = buildLists(data, progress, { d: T + 5, a: T + 9 });
  assert.deepEqual(l.wrong.map(e => e.item.id), ['a']);
  assert.deepEqual(l.recovered.map(e => e.item.id), ['b']);
  assert.deepEqual(l.all.map(e => e.item.id), ['a', 'b', 'c']);
  assert.deepEqual(l.saved.map(e => e.item.id), ['a', 'd']);
  assert.equal(l.saved[1].rec.attempts, 0);                       // 학습 전 저장한 단어도 목록에 들어감
});

test('sorting: recent wrong, most wrong, recently saved, recently studied', () => {
  const e = (id, wrong, lastWrong, savedAt, last) => ({ item: { id }, rec: { wrong, lastWrong, last }, savedAt });
  const list = [e('x', 1, T + 30, T + 1, T + 3), e('y', 5, T + 10, T + 3, T + 1), e('z', 5, T + 20, T + 2, T + 2)];
  assert.deepEqual(sortList(list, 'recent').map(v => v.item.id), ['x', 'z', 'y']);
  assert.deepEqual(sortList(list, 'wrongCount').map(v => v.item.id), ['z', 'y', 'x']);   // 횟수 같으면 최근 오답 우선
  assert.deepEqual(sortList(list, 'saved').map(v => v.item.id), ['y', 'z', 'x']);
  assert.deepEqual(sortList(list, 'studied').map(v => v.item.id), ['x', 'z', 'y']);
});

test('sorting all words: lowest accuracy, soonest review', () => {
  const e = (id, attempts, correct, wrong, due, last) => ({ item: { id }, rec: { attempts, correct, wrong, due, last } });
  const list = [e('p', 4, 3, 1, T + 50, T + 1), e('q', 2, 0, 2, T + 10, T + 2), e('r', 4, 1, 3, T + 30, T + 3), e('s', 1, 1, 0, T + 20, T + 4)];
  assert.deepEqual(sortList(list, 'accuracy').map(v => v.item.id), ['q', 'r', 'p', 's']);
  assert.deepEqual(sortList(list, 'due').map(v => v.item.id), ['q', 's', 'r', 'p']);
});

test('session size is limited to 1..50', () => {
  assert.equal(clampSessionSize(50), 50);
  assert.equal(clampSessionSize(80), 50);
  assert.equal(clampSessionSize(0), 1);
  assert.equal(clampSessionSize('abc'), 20);
});
