# 데이터 출처와 라이선스

kotoba의 **앱 코드**와 **학습 데이터**는 라이선스가 다릅니다.

| 파일 | 내용 | 라이선스 |
|---|---|---|
| `src/vocab/jlpt-*.js` | JLPT 단어 빈칸 문제 (자동 생성) | **CC BY-SA 4.0** |
| `src/vocab/ime-dict.js` | 로마자 입력 변환 사전 (자동 생성) | **CC BY-SA 4.0** |
| `src/data.js`의 `data` 배열 | 자체 제작 샘플 예문 17개 | 프로젝트 저작물 |
| 그 밖의 소스 코드 | 앱 코드 | 프로젝트 저작물 (데이터 라이선스와 별개) |

## JLPT 단어 데이터 (`src/vocab/`)

`src/vocab/jlpt-*.js`는 아래 자료를 가공한 **2차적 저작물**이며,
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.ko)으로 배포합니다.
이 데이터를 다시 가공해 배포할 때도 CC BY-SA 4.0을 따라야 합니다.

> Contains data from [OpenJLPT](https://github.com/evanclan/OpenJLPT) (CC BY-SA 4.0), which uses
> JMdict and KANJIDIC2 (EDRDG), Jonathan Waller's JLPT lists, and Tatoeba.

| 출처 | 쓰인 곳 | 라이선스 |
|---|---|---|
| [OpenJLPT](https://github.com/evanclan/OpenJLPT) | 단어 목록, 읽기, 품사, 영어 뜻, 예문 연결 | CC BY-SA 4.0 |
| [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) — Electronic Dictionary Research and Development Group | 품사, 읽기 검증 (OpenJLPT 경유) | CC BY-SA 4.0 ([EDRDG 라이선스](https://www.edrdg.org/edrdg/licence.html)) |
| [Jonathan Waller의 JLPT 목록](https://www.tanos.co.uk/jlpt/) | N5~N1 등급 배정 (OpenJLPT 경유) | CC BY |
| [Tatoeba](https://tatoeba.org) | 일본어 예문, 영어·한국어 번역, 단어 색인(jpn_indices, Tanaka 코퍼스 B lines), 예문 후리가나(jpn_transcriptions) | [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/deed.ko) |

### 가공 내용
- Tatoeba 단어 색인으로 예문 속 단어 위치를 찾아 빈칸을 만들고, 정답을 어간과 활용 부분으로 나눴습니다.
- 색인에 없는 명사·부사 등 일부는 Tatoeba 일본어 문장에서 직접 찾았습니다 (`exampleMatch: "text"`).
- 품사 태그를 한국어 설명으로 바꾸고, 정답 읽기의 로마자를 만들었습니다.
- 예문 한국어 번역: Tatoeba에 사람이 번역한 한국어가 있으면 그것을 쓰고(`translationSource: "tatoeba"`), 없으면 [DeepL API](https://www.deepl.com/pro-api)로 기계 번역했습니다(`translationSource: "deepl"`, 앱에 "DeepL 번역" 표시). 원문 영어 번역은 `translationEn`에 남겨 두었습니다.
- 예문 후리가나는 OpenJLPT 예문 후리가나를 먼저 쓰고, 없으면 Tatoeba 후리가나(jpn_transcriptions)를 씁니다 (`furigana` 필드에 출처 표시). 원문과 글자가 정확히 일치하는 것만 썼습니다.

### 예문 출처 표시
각 문제의 `tatoebaId`(일본어)와 `tatoebaKoId`(한국어 번역이 있을 때)가 Tatoeba 문장 번호입니다.
문장과 기여자는 `https://tatoeba.org/sentences/show/<번호>`에서 확인할 수 있으며, 앱의 문제 화면에도 링크가 표시됩니다.

## 로마자 입력 변환 사전 (`src/vocab/ime-dict.js`)

[JMdict](https://www.edrdg.org/jmdict/j_jmdict.html)(Electronic Dictionary Research and Development Group, CC BY-SA 4.0)에서
자주 쓰는 단어(우선순위 태그가 있는 항목)와 OpenJLPT 단어의 읽기·표기만 뽑아 만든 2차적 저작물이며,
CC BY-SA 4.0으로 배포합니다. JMdict는 [EDRDG 라이선스](https://www.edrdg.org/edrdg/licence.html)에 따라 사용합니다.
뜻(영어 풀이)은 포함하지 않습니다.

### 최신 상태 유지
EDRDG 라이선스는 재배포 데이터를 적당히 최신으로 유지하도록 요구합니다. OpenJLPT는 매월 갱신되므로
아래 명령으로 주기적으로 다시 생성하세요.

```bash
node scripts/fetch-sources.mjs N5 N4 N3 N2 N1
node scripts/build-jlpt.mjs N1 N2 N3 N4 N5
node scripts/build-ime-dict.mjs
```

## 공식 등급 아님
JLPT 주최 측은 2010년 이후 공식 어휘 목록을 공개하지 않습니다. 등급은 Jonathan Waller 목록 기준의 추정치입니다.
