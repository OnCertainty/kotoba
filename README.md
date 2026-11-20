# kotoba · React 일본어 학습 웹앱

## 실행 (처음 사용하는 분)
1. Node.js LTS를 공식 사이트 https://nodejs.org 에서 설치합니다.
2. ZIP을 풀고 kotoba 폴더를 VS Code에서 엽니다.
3. VS Code의 터미널 → 새 터미널을 선택합니다.
4. `npm install`을 입력하고 완료될 때까지 기다립니다.
5. `npm run dev`를 입력합니다.
6. 터미널에 표시되는 Local 주소를 브라우저에서 엽니다.
7. 종료할 때 터미널에서 Ctrl+C를 누릅니다.

배포용 파일: `npm run build` → dist 폴더. Vercel/Netlify 등의 Vite 프로젝트로 배포할 수 있습니다. 서버·계정·유료 API는 필요하지 않습니다.

## 구현 내용
- React 18 + Vite, 반응형 화면
- JLPT N5~N1 또는 전체 수준 선택, 콘텐츠 다중 선택
- JLPT N5~N1 실제 단어 약 6,850개: OpenJLPT 단어 + Tatoeba 실제 예문 빈칸 문제 (N5 638, N4 602, N3 1,594, N2 1,535, N1 2,483)
- 영화/애니메이션 대사풍, JPOP 노랫말풍 등 자체 제작 샘플 예문 17개
- 정답을 어간과 활용 부분으로 나눠 표시 (예: 食べ + たかった)
- 예문 한자 위에 후리가나 표시 (OpenJLPT·Tatoeba 출처). 빈칸 읽기는 채점 후에만 보이며, 문제 화면의 ふりがな 버튼으로 끄고 켤 수 있음 (설정은 브라우저에 저장)
- 한 세션 최대 20문제 (복습할 단어 → 새 단어 순)
- 로마자 → 히라가나 변환, 내장 사전 기반 한자 후보 클릭·키보드 선택
- 일본어 직접 입력 및 IME 조합 중 제출 방지
- 정답 제출 후 정답 표기·읽기·기본형·뜻·품사·활용·후리가나 표시
- 정답은 한자 또는 히라가나로 허용. 문장에 지정한 활용형과 일치해야 함
- 브라우저 localStorage 기록, 정답 숙련도별 1/2/4/8/16/30일 복습, 오답 10분 후 복습
- 기록 화면, 학습 세션 결과

## 로마자 사용
`nomimasu` → `のみます` → `飲みます` 후보 선택 → 정답 확인.
`hashi` → `橋 / 箸 / 端 / はし` 후보.
Enter 한 번으로 현재 후보 선택, 다시 Enter로 제출. ↑↓로 후보 이동.
`nn` 또는 `n'`, `xn`은 ん, 겹자음과 `tch`(`matcha` → まっちゃ)는 っ, `-`는 ー로 변환.
작은 글자는 `x`·`l` 접두: `xtu`/`ltu` → っ, `la` → ぁ, `lya` → ゃ, `lwa` → ゎ. 외래어 표기 `fa`, `thi`, `she`, `tsa`, `wi` 등도 지원.
조사 は·へ·を는 `wa`·`e`·`o`로 입력해도 정답 처리 (`konnichiwa` → こんにちは). 단어 첫 글자에는 적용하지 않음.
가타카나 장음은 후보에서 선택: `koohii` 또는 `ko-hi-` → `コーヒー` 후보.
변환 후보는 JMdict 기반 사전(자주 쓰는 단어 약 3만 개)에서 빈도 순으로 나오고, 입력 중인 읽기로 시작하는 단어도 예측 후보로 함께 보여줍니다 (`shaka` → `社会`). 활용형도 변환합니다: 입력한 가나를 규칙으로 기본형까지 되돌려 사전에서 찾은 뒤 어미를 다시 붙입니다 (`tabetakatta` → `食べたかった`, `benkyoushita` → `勉強した`, `kita` → `来た`, `takakunai` → `高くない`). 5단·1단·来る·する 동사, する 명사, い형용사의 ない·ます·て·た·ば·よう·명령·가능·수동·사역·たい형과 ている·てしまう 등 보조 동사 조합을 지원합니다. 같은 읽기가 여럿이면 빈도와 JLPT 등급(쉬운 등급 우선) 순으로 보여줍니다.
영어 단어를 일본어로 번역하는 기능은 아닙니다.

## 파일
- src/main.jsx: 화면·학습 상태·복습 기록
- src/data.js: 샘플 예문, JLPT 데이터 불러오기
- src/vocab/jlpt-n1.js … jlpt-n5.js: JLPT 등급별 단어 문제 (자동 생성, CC BY-SA 4.0)
- src/vocab/ime-dict.js: 로마자 입력 변환 사전 (자동 생성, CC BY-SA 4.0)
- scripts/fetch-sources.mjs, scripts/build-jlpt.mjs, scripts/build-ime-dict.mjs: 원본 내려받기와 데이터·사전 생성
- DATA_LICENSE.md: 데이터 출처와 라이선스
- src/engine.js: 로마자 변환·정답 판정·후보 사전
- src/style.css: 스타일
- tests/engine.test.js: 단위 테스트
- e2e/app.spec.js, playwright.config.js: E2E 테스트

## 제한 사항 / 다음 개발
- JLPT 단어 예문은 Tatoeba 문장(CC BY 2.0 FR)이며 출처는 DATA_LICENSE.md에 있습니다. 실제 작품 대사·가사·시험 문제는 수록하지 않았습니다.
- JLPT 단어 뜻은 아직 영어입니다. 예문 번역은 Tatoeba 사람 번역(약 3%)을 우선 쓰고, 나머지는 DeepL 기계 번역입니다 (화면에 "DeepL 번역" 표시).
- 권장 JLPT 등급은 샘플용이며 공식 어휘 분류가 아닙니다. JPT 점수별 분류는 미구현입니다.
- 입문 문자 강좌, 전체 일본어 IME, 문맥 기반 한자 변환, 음성, 계정 및 동기화는 아직 없습니다.
- 후보는 학습 데이터에 등장하는 정답 표기와 소규모 동음이의어 사전으로 구성합니다. 일반 일본어 문장 입력용 변환기가 아닙니다.
- 후리가나는 단어 전체 위에 읽기를 표시합니다. 개별 한자별 분할 후리가나는 미구현입니다.
- 브라우저 기록은 기기별로 다릅니다. 데이터 삭제·시크릿 모드에서는 기록 유지가 보장되지 않습니다.
- Google Fonts는 선택적 외부 요청이며 실패하면 시스템 폰트로 표시합니다.
- 비밀번호·결제·개인정보를 처리하는 서버는 없습니다.

예문 추가: src/data.js의 raw 배열에 동일 구조로 추가하세요. 운영 서비스에서는 고정된 데이터 ID와 검수된 사전, 서버 DB를 사용하는 방식으로 확장하는 것을 권장합니다.

테스트:
- 단위 테스트: `npm test` (로마자 변환, 역활용, 변환 사전, 생성 데이터 약 6,850문제 전수 검사)
- E2E 테스트: `npm run test:e2e` (배포용 빌드를 띄워 설치된 Chrome으로 학습 흐름·복습·저장 실패·모바일 화면 등 24개 시나리오 검사. 처음 한 번 `npm install` 필요)

## JLPT 데이터·변환 사전 다시 만들기
```bash
node scripts/fetch-sources.mjs N5 N4 N3 N2 N1
node scripts/translate-deepl.mjs      # 선택: 한국어 번역이 없는 예문을 DeepL로 번역 (환경 변수 DEEPL_AUTH_KEY 필요, 이미 번역한 문장은 건너뜀)
node scripts/build-jlpt.mjs N1 N2 N3 N4 N5
node scripts/build-ime-dict.mjs
```
DeepL 번역 결과는 `.data-cache/deepl-ko.json`에 보관되므로, 데이터를 다시 만들 때 재번역하지 않습니다. 원본은 `.data-cache/`(Git 제외)에 저장되고, 생성 통계는 `.data-cache/build-report.json`에 남습니다.
