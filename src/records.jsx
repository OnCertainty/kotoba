// 학습 기록 화면: 틀린 단어 / 저장된 단어 / 학습한 전체 단어
import React, { useMemo, useState } from 'react';
import { buildLists, sortList, SESSION_SIZES } from './progress';

export const PAGE_SIZE = 15;   // 한 줄 목록 기준, 데스크톱 한 화면에 들어오는 수
const TAB_KEY = 'kotoba-records-tab';
const readTab = () => { try { return localStorage.getItem(TAB_KEY) || 'wrong'; } catch { return 'wrong'; } };

const fmt = t => (t ? new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

// 문제 수 선택 (홈 화면과 학습 기록에서 같이 씀)
export function SessionSizeSelect({ value, onChange, id }) {
  return (
    <label className="session-size" htmlFor={id}>
      한 번에
      <select id={id} value={value} onChange={e => onChange(Number(e.target.value))}>
        {SESSION_SIZES.map(n => <option key={n} value={n}>{n}</option>)}
      </select>
      문제
    </label>
  );
}

export function StarButton({ on, onClick, className = '' }) {
  return (
    <button type="button" className={`star ${on ? 'on' : ''} ${className}`} aria-pressed={on}
      aria-label={on ? '저장된 단어에서 빼기' : '저장된 단어에 추가'} title={on ? '저장 해제' : '단어 저장'} onClick={onClick}>
      {on ? '★' : '☆'}
    </button>
  );
}

function WordRow({ entry, kind, saved, onToggleSave }) {
  const { item, rec } = entry;
  const stat = kind === 'all'
    ? <><b>{rec.correct}</b>/{rec.attempts} 정답</>
    : <><span className="miss">틀림 <b>{rec.wrong}</b></span> · 맞힘 <b>{rec.correct}</b></>;
  const time = kind === 'all'
    ? (rec.due <= Date.now() ? '지금 복습 가능' : `${fmt(rec.due)} 복습`)
    : kind === 'saved' ? `저장 ${fmt(entry.savedAt)}`
    : kind === 'recovered' ? `최근 정답 ${fmt(rec.lastCorrect)}`
    : `최근 오답 ${fmt(rec.lastWrong)}`;
  return (
    <li className="word-row" data-id={item.id}>
      <StarButton on={!!saved} onClick={() => onToggleSave(item.id)} />
      <span className="lv">{item.level}</span>
      <span className="word" lang="ja" title={`${item.base} (${item.baseReading})`}>
        <strong>{item.base}</strong>{item.baseReading !== item.base && <small>{item.baseReading}</small>}
      </span>
      <span className="mean" title={item.meaning}>{item.meaning}</span>
      <span className="stat">{stat}</span>
      <span className="time">{time}</span>
    </li>
  );
}

function WordList({ title, desc, list, kind, saved, onToggleSave, onStart, sessionSize, sortOptions, sort, onSort, emptyText, testId }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const shown = list.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  return (
    <section className="word-list" data-testid={testId}>
      <div className="word-list-head">
        <div><h2>{title} <span className="count">{list.length}</span></h2>{desc && <p>{desc}</p>}</div>
        <div className="word-list-tools">
          {sortOptions && (
            <div className="sort" role="group" aria-label="정렬">
              {sortOptions.map(([v, label]) => (
                <button key={v} type="button" className={sort === v ? 'chosen' : ''} aria-pressed={sort === v} onClick={() => { onSort(v); setPage(0); }}>{label}</button>
              ))}
            </div>
          )}
          {onStart && (
            <button type="button" className="secondary" disabled={!list.length} onClick={() => onStart(list.map(e => e.item))}>
              이 목록으로 복습하기 ({Math.min(sessionSize, list.length)}문제)
            </button>
          )}
        </div>
      </div>
      {!list.length ? <p className="word-list-empty">{emptyText}</p> : (
        <>
          <ul className="word-rows">
            {shown.map(e => <WordRow key={e.item.id} entry={e} kind={kind} saved={saved[e.item.id]} onToggleSave={onToggleSave} />)}
          </ul>
          {pages > 1 && (
            <nav className="pager" aria-label={`${title} 페이지`}>
              <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label="이전 페이지">‹</button>
              <span>{current + 1} / {pages}</span>
              <button type="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} aria-label="다음 페이지">›</button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}

export default function Records({ data, progress, saved, onToggleSave, onStartList, sessionSize, onSessionSize, loading, onGoHome }) {
  const [tab, setTabState] = useState(readTab);
  const setTab = t => { setTabState(t); try { localStorage.setItem(TAB_KEY, t); } catch { /* 저장 불가 시 무시 */ } };
  const [wrongSort, setWrongSort] = useState('recent');
  const [savedSort, setSavedSort] = useState('saved');
  const lists = useMemo(() => buildLists(data, progress, saved), [data, progress, saved]);
  const wrong = useMemo(() => sortList(lists.wrong, wrongSort), [lists, wrongSort]);
  const recovered = useMemo(() => sortList(lists.recovered, wrongSort), [lists, wrongSort]);
  const savedList = useMemo(() => sortList(lists.saved, savedSort), [lists, savedSort]);
  const [allSort, setAllSort] = useState('studied');
  const all = useMemo(() => sortList(lists.all, allSort), [lists, allSort]);
  const allSorts = [['studied', '최근 학습 순'], ['wrongCount', '많이 틀린 순'], ['accuracy', '정답률 낮은 순'], ['due', '복습 임박 순']];
  const allDesc = { studied: '최근에 학습한 순서예요.', wrongCount: '많이 틀린 단어가 위에 있어요.', accuracy: '정답률이 낮은 단어가 위에 있어요.', due: '복습할 때가 가까운 단어가 위에 있어요.' }[allSort];
  const common = { saved, onToggleSave, sessionSize, onStart: onStartList };
  const wrongSorts = [['recent', '최근 틀린 순'], ['wrongCount', '많이 틀린 순']];
  const tabs = [
    ['wrong', '틀린 단어', lists.wrong.length + lists.recovered.length],
    ['saved', '★ 저장된 단어', lists.saved.length],
    ['all', '학습한 전체 단어', lists.all.length],
  ];

  return (
    <section className="section records">
      <p className="eyebrow">YOUR LEARNING JOURNEY</p>
      <h1>나의 학습 기록</h1>
      <p>현재 브라우저에서 학습한 단어와 다음 복습 일정입니다.{loading && ' JLPT 단어를 불러오는 중…'}</p>
      <div className="records-bar">
        <div className="tabs" role="tablist" aria-label="학습 기록 종류">
          {tabs.map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'chosen' : ''} onClick={() => setTab(id)}>
              {label} <span className="count">{n}</span>
            </button>
          ))}
        </div>
        <SessionSizeSelect id="records-session-size" value={sessionSize} onChange={onSessionSize} />
      </div>

      {tab === 'wrong' && <>
        <WordList {...common} testId="list-wrong" title="틀린 단어" desc="틀렸고 아직 맞힌 적이 없는 단어예요." list={wrong} kind="wrong"
          sortOptions={wrongSorts} sort={wrongSort} onSort={setWrongSort} emptyText="아직 틀린 단어가 없어요." />
        <WordList {...common} testId="list-recovered" title="틀렸지만 다시 맞췄어요" desc="틀린 적이 있지만 한 번 이상 맞힌 단어예요." list={recovered} kind="recovered"
          sortOptions={wrongSorts} sort={wrongSort} onSort={setWrongSort} emptyText="다시 맞힌 단어가 아직 없어요." />
      </>}
      {tab === 'saved' && (
        <WordList {...common} testId="list-saved" title="저장된 단어" desc="학습 중 정답 칸의 ☆를 눌러 저장한 단어예요." list={savedList} kind="saved"
          sortOptions={[['saved', '최근 저장 순'], ['wrongCount', '많이 틀린 순']]} sort={savedSort} onSort={setSavedSort}
          emptyText="저장한 단어가 없어요. 학습 중 정답 칸 오른쪽 위의 ☆를 눌러 보세요." />
      )}
      {tab === 'all' && (
        !lists.all.length
          ? <div className="empty">아직 기록이 없어요. 첫 단어를 만나보세요.<br /><button className="primary" onClick={onGoHome}>학습하러 가기</button></div>
          : <WordList {...common} onStart={null} testId="list-all" title="학습한 전체 단어" desc={allDesc} list={all} kind="all"
              sortOptions={allSorts} sort={allSort} onSort={setAllSort} emptyText="" />
      )}
      <p className="notice">브라우저 데이터를 삭제하면 기록도 사라집니다. 기기 간 동기화는 지원하지 않습니다.</p>
    </section>
  );
}
