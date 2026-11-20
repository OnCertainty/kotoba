import { test, expect } from '@playwright/test';

const KEY = 'kotoba-progress-v1';

// 첫 화면을 열고 JLPT 데이터 로딩이 끝날 때까지 기다립니다.
async function openHome(page) {
  await page.goto('/');
  const info = page.locator('.start-actions small');
  await expect(info).toContainText(/한 번에 최대 \d+문제/);
  await expect(info).not.toContainText('불러오는 중', { timeout: 20_000 });
  return info;
}

// 특정 문제들을 "복습할 단어"로 만들어 복습 세션에서 바로 나오게 합니다.
async function seedDue(page, ids) {
  await page.evaluate(([key, list]) => {
    const p = {};
    for (const id of list) p[id] = { attempts: 1, correct: 0, streak: 0, due: Date.now() - 1000, last: Date.now() - 2000 };
    localStorage.setItem(key, JSON.stringify(p));
  }, [KEY, ids]);
}

async function readHint(page) {
  await page.getByRole('button', { name: '읽기 힌트 보기' }).click();
  const text = await page.locator('.hint').innerText();
  const [, reading, romaji] = /읽기: (\S+) · 로마자: (\S+)/.exec(text);
  return { reading, romaji };
}

const answer = page => page.locator('#answer');
const candidates = page => page.locator('.candidates button');

test.describe('홈 화면', () => {
  test('JLPT 데이터를 불러오고 예문 수를 보여준다', async ({ page }) => {
    const info = await openHome(page);
    const n = Number((await info.innerText()).match(/(\d+)개 예문/)[1]);
    expect(n).toBeGreaterThan(4000);
    await expect(page.locator('footer')).toContainText('OpenJLPT');
    await expect(page.locator('footer a', { hasText: 'Tatoeba' })).toHaveAttribute('href', 'https://tatoeba.org');
  });

  test('분야를 모두 끄면 시작할 수 없다', async ({ page }) => {
    await openHome(page);
    await page.getByRole('button', { name: /JLPT \/ JPT/ }).click();
    await expect(page.getByRole('button', { name: /학습 시작하기/ })).toBeDisabled();
    await page.getByRole('button', { name: /영화 \/ 애니메이션/ }).click();
    await expect(page.locator('.start-actions small')).toContainText('5개 예문');
  });

  test('데이터 파일을 못 불러와도 샘플로 학습할 수 있다', async ({ page }) => {
    await page.route(/jlpt-n[1-5]-.*\.js$/, route => route.abort());
    await page.goto('/');
    await expect(page.locator('.start-actions small')).toContainText('불러오지 못했어요');
    await expect(page.locator('.start-actions small')).toContainText('7개 예문');
    await page.getByRole('button', { name: /학습 시작하기/ }).click();
    await expect(page.locator('.study-top span')).toHaveText('1 / 7');
  });
});

test.describe('학습 흐름', () => {
  test('한 세션 20문제를 모두 맞히면 결과와 기록이 남는다', async ({ page }) => {
    await openHome(page);
    await page.getByRole('button', { name: /학습 시작하기/ }).click();
    await expect(page.locator('.study-top span')).toHaveText('1 / 20');
    for (let i = 1; i <= 20; i++) {
      await expect(page.locator('.study-top span')).toHaveText(`${i} / 20`);
      const { romaji } = await readHint(page);
      await answer(page).fill(romaji);
      await page.getByRole('button', { name: '정답 확인' }).click();   // 후보를 고르지 않으면 히라가나 읽기로 제출
      await expect(page.locator('.feedback')).toHaveClass(/success/);
      await page.locator('.feedback .primary').click();
    }
    await expect(page.locator('.done')).toContainText('20문제 중 20문제 정답');
    const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    expect(Object.keys(saved)).toHaveLength(20);
    await page.getByRole('button', { name: /학습 기록/ }).click();
    await page.getByRole('tab', { name: /학습한 전체 단어/ }).click();
    await expect(page.getByRole('tab', { name: /학습한 전체 단어/ })).toContainText('20');
    await expect(page.locator('[data-testid=list-all] .word-row')).toHaveCount(15);   // 한 페이지 15개
    await expect(page.locator('[data-testid=list-all] .pager')).toContainText('1 / 2');
  });

  test('오답은 10분 뒤 복습으로 잡힌다', async ({ page }) => {
    await openHome(page);
    await page.getByRole('button', { name: /학습 시작하기/ }).click();
    await answer(page).fill('zzzz');
    await page.getByRole('button', { name: '정답 확인' }).click();
    await expect(page.locator('.feedback')).toHaveClass(/wrong/);
    const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    const rec = Object.values(saved)[0];
    expect(rec.correct).toBe(0);
    expect(rec.due - Date.now()).toBeGreaterThan(8 * 60_000);
    expect(rec.due - Date.now()).toBeLessThan(11 * 60_000);
  });

  test('Enter로 후보 선택 → 제출 → 다음 문제, 화살표로 후보 이동', async ({ page }) => {
    await openHome(page);
    await page.getByRole('button', { name: /학습 시작하기/ }).click();
    const { romaji } = await readHint(page);
    await answer(page).fill(romaji);
    await expect(candidates(page).first()).toBeVisible();
    if (await candidates(page).count() > 1) {
      await answer(page).press('ArrowDown');
      await expect(candidates(page).nth(1)).toHaveClass(/focused/);
      await answer(page).press('ArrowUp');
    }
    await expect(candidates(page).first()).toHaveClass(/focused/);
    await answer(page).press('Enter');
    await expect(page.locator('.conversion')).toContainText('선택:');
    await answer(page).press('Enter');
    await expect(page.locator('.feedback')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('.study-top span')).toHaveText('2 / 20');
    await expect(answer(page)).toBeFocused();
  });

  test('일본어 직접 입력 모드로 정답을 낼 수 있다', async ({ page }) => {
    await openHome(page);
    await page.getByRole('button', { name: /학습 시작하기/ }).click();
    const { reading } = await readHint(page);
    await page.getByRole('button', { name: '일본어', exact: true }).click();
    await answer(page).fill(reading);
    await answer(page).press('Enter');
    await expect(page.locator('.feedback')).toHaveClass(/success/);
  });

  test('N1만 고르면 N1 문제만 나온다', async ({ page }) => {
    await openHome(page);
    await page.getByRole('button', { name: '심화 · N1' }).click();
    await page.getByRole('button', { name: /학습 시작하기/ }).click();
    for (let i = 0; i < 5; i++) {
      await expect(page.locator('.question-meta .badge')).toHaveText('N1');
      await expect(page.locator('.question-meta a')).toHaveAttribute('href', /tatoeba\.org\/ko\/sentences\/show\/\d+/);
      await answer(page).fill('zz');
      await page.getByRole('button', { name: '정답 확인' }).click();
      await page.locator('.feedback .primary').click();
    }
  });

  test('저장소가 막히면 경고를 보여준다', async ({ page }) => {
    await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('quota'); }; });
    await openHome(page);
    await page.getByRole('button', { name: /학습 시작하기/ }).click();
    await answer(page).fill('zz');
    await page.getByRole('button', { name: '정답 확인' }).click();
    await expect(page.getByRole('alert')).toContainText('저장에 실패');
  });
});

test.describe('복습', () => {
  test('복습할 단어만 복습 세션에 나온다', async ({ page }) => {
    await page.goto('/');
    await seedDue(page, ['ojlpt-e22d9858a2', 'ojlpt-8d3e656e69']);
    await openHome(page);
    await expect(page.locator('.stats')).toContainText('2');
    await page.getByRole('button', { name: '선택 범위 복습하기' }).click();
    await expect(page.locator('.study-top span')).toHaveText('1 / 2');
  });
});

test.describe('로마자 변환 후보', () => {
  async function typeIn(page, text) {
    await page.goto('/');
    await seedDue(page, ['ojlpt-e22d9858a2']);
    await openHome(page);
    await page.getByRole('button', { name: '선택 범위 복습하기' }).click();
    await answer(page).fill(text);
    return (await candidates(page).allInnerTexts()).map(s => s.trim());
  }
  for (const [input, want, first] of [
    ['shakai', '社会', true], ['tabetakatta', '食べたかった', true], ['benkyoushita', '勉強した', true],
    ['koohii', 'コーヒー', false], ['konnichiwa', 'こんにちは', false], ['atchi', 'あっち', false], ['yobitometa', '呼び止めた', true],
  ]) {
    test(`${input} → ${want}`, async ({ page }) => {
      const list = await typeIn(page, input);
      if (first) expect(list[0]).toBe(want); else expect(list).toContain(want);
    });
  }
});

test.describe('정답 판정', () => {
  // 예문이 가나로 쓴 단어(うやまう)도 사전 첫 후보(敬う)를 고르면 정답이어야 합니다.
  for (const [id, romaji, pick] of [['ojlpt-d95334bf4d', 'uyamau', '敬う'], ['ojlpt-d95334bf4d', 'uyamau', 'うやまう'],
    ['ojlpt-ee23d690d0', 'kagetsu', 'ヶ月'], ['ojlpt-e22d9858a2', 'yobitometa', '呼び止めた']]) {
    test(`${romaji} → ${pick} 선택은 정답`, async ({ page }) => {
      await page.goto('/');
      await seedDue(page, [id]);
      await openHome(page);
      await page.getByRole('button', { name: '선택 범위 복습하기' }).click();
      await answer(page).fill(romaji);
      await candidates(page).filter({ hasText: new RegExp(`^${pick}$`) }).first().click();
      await page.getByRole('button', { name: '정답 확인' }).click();
      await expect(page.locator('.feedback')).toHaveClass(/success/);
    });
  }
});

test.describe('후리가나', () => {
  test('예문에 후리가나가 있고, 빈칸 읽기는 채점 전에 보이지 않으며, 끄고 켤 수 있다', async ({ page }) => {
    await page.goto('/');
    await seedDue(page, ['ojlpt-e22d9858a2']);   // 警察官が私を【呼び止めた】時、…
    await openHome(page);
    await page.getByRole('button', { name: '선택 범위 복습하기' }).click();
    const q = page.locator('.question');
    await expect(q.locator('rt').first()).toBeVisible();
    await expect(q.locator('ruby', { hasText: '警察官' })).toContainText('けいさつかん');
    await expect(q.locator('.blank rt')).toHaveCount(0);
    await expect(q).not.toContainText('よびとめた');
    const toggle = page.getByRole('button', { name: /ふりがな/ });
    await toggle.click();
    await expect(q.locator('rt')).toHaveCount(0);
    await expect(q).toContainText('警察官が私を');
    await page.reload();                                  // 설정은 다시 열어도 유지
    await openHome(page);
    await page.getByRole('button', { name: '선택 범위 복습하기' }).click();
    await expect(page.locator('.question rt')).toHaveCount(0);
    await page.getByRole('button', { name: /ふりがな/ }).click();
    await expect(page.locator('.question rt').first()).toBeVisible();
    await answer(page).fill('yobitometa');
    await page.getByRole('button', { name: '정답 확인' }).click();
    await expect(page.locator('.feedback .ruby-sentence ruby', { hasText: '呼び止めた' })).toContainText('よびとめた');
  });
});

test.describe('네이버 일본어 사전 링크', () => {
  test('채점 후 정답 아래에 기본형 검색 링크가 새 탭으로 열린다', async ({ page }) => {
    await page.goto('/');
    await seedDue(page, ['ojlpt-e22d9858a2']);   // 정답 呼び止めた, 기본형 呼び止める
    await openHome(page);
    await page.getByRole('button', { name: '선택 범위 복습하기' }).click();
    await expect(page.getByRole('link', { name: /네이버 일본어 사전에서 찾아보기/ })).toHaveCount(0);   // 채점 전에는 없음
    await answer(page).fill('zz');
    await page.getByRole('button', { name: '정답 확인' }).click();
    const link = page.getByRole('link', { name: /네이버 일본어 사전에서 찾아보기/ });
    await expect(link).toHaveAttribute('href', 'https://ja.dict.naver.com/#/search?query=' + encodeURIComponent('呼び止める'));
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toContainText('呼び止める');
  });
});

test.describe('모바일 @mobile', () => {
  test('가로 스크롤 없이 학습 화면을 쓸 수 있다 @mobile', async ({ page }) => {
    await openHome(page);
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    expect(await noOverflow()).toBe(true);
    await page.getByRole('button', { name: /학습 시작하기/ }).click();
    await answer(page).fill('shakai');
    expect(await noOverflow()).toBe(true);
    await page.getByRole('button', { name: '정답 확인' }).click();
    await expect(page.locator('.feedback')).toBeVisible();
    expect(await noOverflow()).toBe(true);
  });
});

// ---------- 학습 기록 (틀린 단어 · 저장된 단어 · 전체) ----------
import n5 from '../src/vocab/jlpt-n5.js';
const ids = n5.slice(0, 30).map(d => d.id);
const T0 = Date.now();
const rec = (wrong, correct, lastWrong, extra = {}) => ({
  attempts: wrong + correct, correct, wrong, streak: 0, due: T0 + 3_600_000, last: lastWrong,
  lastWrong, lastCorrect: correct ? lastWrong + 1 : null, ...extra,
});
async function seedStorage(page, values) {
  await page.goto('/');
  await page.evaluate(v => { localStorage.clear(); for (const [k, val] of Object.entries(v)) localStorage.setItem(k, JSON.stringify(val)); }, values);
}
async function openRecords(page, tab) {
  await openHome(page);
  await page.getByRole('button', { name: /학습 기록/ }).click();
  if (tab) await page.getByRole('tab', { name: tab }).click();
}
const rowIds = (page, list) => page.locator(`[data-testid=${list}] .word-row`).evaluateAll(els => els.map(e => e.dataset.id));

test.describe('학습 기록', () => {
  test('정답 칸 별표로 저장하고, 새로고침 후에도 유지되며, 목록에서 해제할 수 있다', async ({ page }) => {
    await page.goto('/');
    await seedDue(page, ['ojlpt-e22d9858a2']);
    await openHome(page);
    await page.getByRole('button', { name: '선택 범위 복습하기' }).click();
    await answer(page).fill('zz');
    await page.getByRole('button', { name: '정답 확인' }).click();
    const star = page.locator('.feedback .feedback-star');
    await expect(star).toHaveText('☆');
    await star.click();
    await expect(star).toHaveText('★');
    await expect(star).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await openRecords(page, /저장된 단어/);
    await expect(page.getByRole('tab', { name: /저장된 단어/ })).toContainText('1');
    await expect(page.locator('[data-testid=list-saved] .word-row')).toHaveCount(1);
    await expect(page.locator('[data-testid=list-saved] .word-row')).toContainText('呼び止める');
    await page.locator('[data-testid=list-saved] .word-row .star').click();
    await expect(page.locator('[data-testid=list-saved] .word-row')).toHaveCount(0);
  });

  test('틀린 단어는 틀린 단어 목록에, 다시 맞히면 "틀렸지만 다시 맞췄어요"로 옮겨진다', async ({ page }) => {
    await page.goto('/');
    await seedDue(page, ['ojlpt-e22d9858a2']);
    await openHome(page);
    await page.getByRole('button', { name: '선택 범위 복습하기' }).click();
    await answer(page).fill('zz');
    await page.getByRole('button', { name: '정답 확인' }).click();   // 또 틀림 (기존 기록 1회 + 1)
    await page.getByRole('button', { name: /학습 기록/ }).click();
    await page.getByRole('tab', { name: /틀린 단어/ }).click();
    await expect(page.locator('[data-testid=list-wrong] .word-row')).toContainText('틀림 2');
    await expect(page.locator('[data-testid=list-recovered] .word-row')).toHaveCount(0);
    // 다시 맞히기
    await page.evaluate(k => { const p = JSON.parse(localStorage.getItem(k)); for (const r of Object.values(p)) r.due = 0; localStorage.setItem(k, JSON.stringify(p)); }, KEY);
    await openHome(page);
    await page.getByRole('button', { name: '선택 범위 복습하기' }).click();
    await answer(page).fill('yobitometa');
    await page.getByRole('button', { name: '정답 확인' }).click();
    await expect(page.locator('.feedback')).toHaveClass(/success/);
    await page.getByRole('button', { name: /학습 기록/ }).click();
    await expect(page.locator('[data-testid=list-wrong] .word-row')).toHaveCount(0);
    await expect(page.locator('[data-testid=list-recovered] .word-row')).toContainText('맞힘 1');
    const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k))['ojlpt-e22d9858a2'], KEY);
    expect(saved.wrong).toBe(2);
    expect(saved.correct).toBe(1);
    expect(saved.lastWrong).toBeGreaterThan(0);
    expect(saved.lastCorrect).toBeGreaterThan(saved.lastWrong);
  });

  test('틀린 단어 정렬: 최근 틀린 순(기본) / 많이 틀린 순', async ({ page }) => {
    await seedStorage(page, { [KEY]: { [ids[0]]: rec(1, 0, T0 - 1000), [ids[1]]: rec(5, 0, T0 - 9000), [ids[2]]: rec(3, 0, T0 - 5000) } });
    await openRecords(page, /틀린 단어/);
    expect(await rowIds(page, 'list-wrong')).toEqual([ids[0], ids[2], ids[1]]);
    await page.locator('[data-testid=list-wrong]').getByRole('button', { name: '많이 틀린 순' }).click();
    expect(await rowIds(page, 'list-wrong')).toEqual([ids[1], ids[2], ids[0]]);
  });

  test('저장된 단어도 많이 틀린 순으로 정렬할 수 있다', async ({ page }) => {
    await seedStorage(page, {
      [KEY]: { [ids[0]]: rec(1, 0, T0 - 1000), [ids[1]]: rec(4, 2, T0 - 2000) },
      'kotoba-saved-v1': { [ids[0]]: T0, [ids[1]]: T0 - 100, [ids[2]]: T0 - 50 },
    });
    await openRecords(page, /저장된 단어/);
    expect(await rowIds(page, 'list-saved')).toEqual([ids[0], ids[2], ids[1]]);
    await page.locator('[data-testid=list-saved]').getByRole('button', { name: '많이 틀린 순' }).click();
    expect(await rowIds(page, 'list-saved')).toEqual([ids[1], ids[0], ids[2]]);
  });

  test('학습한 전체 단어: 최근 학습 / 많이 틀린 / 정답률 낮은 / 복습 임박 순 정렬', async ({ page }) => {
    await seedStorage(page, { [KEY]: {
      [ids[0]]: rec(1, 3, T0 - 1000, { due: T0 + 5 * 3_600_000 }),
      [ids[1]]: rec(4, 1, T0 - 3000, { due: T0 + 1 * 3_600_000 }),
      [ids[2]]: rec(2, 0, T0 - 2000, { due: T0 + 3 * 3_600_000 }),
    } });
    await openRecords(page, /학습한 전체 단어/);
    const list = page.locator('[data-testid=list-all]');
    expect(await rowIds(page, 'list-all')).toEqual([ids[0], ids[2], ids[1]]);
    await list.getByRole('button', { name: '많이 틀린 순' }).click();
    expect(await rowIds(page, 'list-all')).toEqual([ids[1], ids[2], ids[0]]);
    await list.getByRole('button', { name: '정답률 낮은 순' }).click();
    expect(await rowIds(page, 'list-all')).toEqual([ids[2], ids[1], ids[0]]);
    await list.getByRole('button', { name: '복습 임박 순' }).click();
    expect(await rowIds(page, 'list-all')).toEqual([ids[1], ids[2], ids[0]]);
    await expect(list.getByRole('button', { name: '복습 임박 순' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('목록이 길면 페이지로 나뉘고, 한 줄 높이는 48px 이하다', async ({ page }) => {
    const progress = Object.fromEntries(ids.slice(0, 22).map((id, i) => [id, rec(1, 0, T0 - i * 1000)]));
    await seedStorage(page, { [KEY]: progress });
    await openRecords(page, /틀린 단어/);
    const rows = page.locator('[data-testid=list-wrong] .word-row');
    await expect(rows).toHaveCount(15);
    const box = await rows.first().boundingBox();
    expect(box.height).toBeLessThanOrEqual(48);
    await page.locator('[data-testid=list-wrong] .pager').getByRole('button', { name: '다음 페이지' }).click();
    await expect(rows).toHaveCount(7);
    await expect(page.locator('[data-testid=list-wrong] .pager')).toContainText('2 / 2');
  });

  test('"이 목록으로 복습하기"는 선택한 문제 수만큼 그 목록의 단어로 세션을 시작한다', async ({ page }) => {
    const progress = Object.fromEntries(ids.slice(0, 8).map((id, i) => [id, rec(i + 1, 0, T0 - i * 1000)]));
    await seedStorage(page, { [KEY]: progress });
    await openRecords(page, /틀린 단어/);
    await page.locator('#records-session-size').selectOption('5');
    const btn = page.locator('[data-testid=list-wrong]').getByRole('button', { name: /이 목록으로 복습하기/ });
    await expect(btn).toContainText('5문제');
    await btn.click();
    await expect(page.locator('.study-top span')).toHaveText('1 / 5');
  });

  test('홈에서 한 세션 문제 수를 50개까지 고를 수 있고, 다시 열어도 유지된다', async ({ page }) => {
    await openHome(page);
    const select = page.locator('#home-session-size');
    await expect(select.locator('option')).toHaveText(['5', '10', '15', '20', '30', '40', '50']);
    await select.selectOption('50');
    await page.reload();
    await openHome(page);
    await expect(page.locator('#home-session-size')).toHaveValue('50');
    await page.getByRole('button', { name: /학습 시작하기/ }).click();
    await expect(page.locator('.study-top span')).toHaveText('1 / 50');
  });
});

test('학습 기록 화면도 휴대폰에서 가로 스크롤이 없다 @mobile', async ({ page }) => {
  const progress = Object.fromEntries(ids.slice(0, 5).map((id, i) => [id, rec(i + 1, i % 2, T0 - i * 1000)]));
  await seedStorage(page, { [KEY]: progress, 'kotoba-saved-v1': { [ids[0]]: T0 } });
  await openRecords(page);
  for (const tab of [/틀린 단어/, /저장된 단어/, /학습한 전체 단어/]) {
    await page.getByRole('tab', { name: tab }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
});
