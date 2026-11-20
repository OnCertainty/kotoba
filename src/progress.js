// 단어별 학습 기록과 학습 기록 화면의 목록 계산 (화면과 분리한 순수 함수 → 단위 테스트 대상)
//
// 기록 형식 (localStorage 'kotoba-progress-v1', 문제 id → 기록):
//   attempts    전체 시도 횟수
//   correct     맞힌 횟수            lastCorrect  마지막으로 맞힌 시각
//   wrong       틀린 횟수            lastWrong    마지막으로 틀린 시각
//   streak      연속 정답 수          due          다음 복습 시각
//   last        마지막 학습 시각
// 예전 기록(wrong·lastCorrect·lastWrong 없음)은 normalizeRecord가 채워 줍니다.

const DAY = 86_400_000;

export function normalizeRecord(r = {}) {
  const attempts = r.attempts || 0, correct = r.correct || 0;
  const wrong = r.wrong ?? Math.max(0, attempts - correct);
  const last = r.last || 0;
  return {
    attempts, correct, wrong,
    streak: r.streak || 0,
    due: r.due || 0,
    last,
    // 예전 기록에는 시각이 따로 없으므로 마지막 학습 시각으로 대신합니다.
    lastCorrect: r.lastCorrect ?? (correct > 0 ? last : null),
    lastWrong: r.lastWrong ?? (wrong > 0 ? last : null),
  };
}

// 답을 낸 뒤의 새 기록. 정답이면 1/2/4/8/16/30일 뒤, 오답이면 10분 뒤 복습.
export function recordAnswer(old, ok, now = Date.now()) {
  const r = normalizeRecord(old);
  const streak = ok ? r.streak + 1 : 0;
  return {
    ...r,
    attempts: r.attempts + 1,
    correct: r.correct + (ok ? 1 : 0),
    wrong: r.wrong + (ok ? 0 : 1),
    streak,
    due: now + (ok ? Math.min(30, 2 ** (streak - 1)) * DAY : 10 * 60_000),
    last: now,
    lastCorrect: ok ? now : r.lastCorrect,
    lastWrong: ok ? r.lastWrong : now,
  };
}

// 학습 기록 화면의 목록들. 각 원소는 { item, rec, savedAt }
//   wrong      틀린 단어 (틀린 적이 있고 아직 한 번도 맞힌 적 없음)
//   recovered  틀렸지만 다시 맞췄어요 (틀린 적이 있고 맞힌 횟수 1 이상)
//   saved      별표로 저장한 단어
//   all        학습한 전체 단어
export function buildLists(data, progress, saved = {}) {
  const lists = { wrong: [], recovered: [], saved: [], all: [] };
  for (const item of data) {
    const raw = progress[item.id];
    const rec = raw ? normalizeRecord(raw) : null;
    if (rec) {
      lists.all.push({ item, rec });
      if (rec.wrong > 0) (rec.correct > 0 ? lists.recovered : lists.wrong).push({ item, rec });
    }
    if (saved[item.id]) lists.saved.push({ item, rec: rec || normalizeRecord(), savedAt: saved[item.id] });
  }
  return lists;
}

// 정렬: recent(마지막으로 틀린 시각) · wrongCount(틀린 횟수) · saved(저장한 시각) · studied(마지막 학습 시각)
//       accuracy(정답률 낮은 순) · due(복습 시각 빠른 순). 키가 큰 값이 위이므로 작은 값이 위여야 하면 음수로 둡니다.
const SORTS = {
  recent: e => [e.rec.lastWrong || 0],
  wrongCount: e => [e.rec.wrong, e.rec.lastWrong || 0],
  saved: e => [e.savedAt || 0],
  studied: e => [e.rec.last || 0],
  accuracy: e => [-(e.rec.attempts ? e.rec.correct / e.rec.attempts : 1), e.rec.wrong, e.rec.last || 0],
  due: e => [-(e.rec.due || 0), e.rec.last || 0],
};
export function sortList(list, by) {
  const key = SORTS[by] || SORTS.recent;
  return [...list].sort((a, b) => {
    const ka = key(a), kb = key(b);
    for (let i = 0; i < ka.length; i++) if (kb[i] !== ka[i]) return kb[i] - ka[i];
    return a.item.id < b.item.id ? -1 : 1;
  });
}

export const SESSION_SIZES = [5, 10, 15, 20, 30, 40, 50];
export const MAX_SESSION = 50;
export const clampSessionSize = n => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(MAX_SESSION, Math.max(1, v)) : 20;
};
