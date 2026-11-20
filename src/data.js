// 자체 제작 학습 예문(샘플). level은 샘플용 권장 수준입니다. JLPT 실제 단어는 아래 loadJlptData()로 불러옵니다.
// id는 기존 학습 기록과 연결됩니다. 변경하거나 재사용하지 마세요.
// 변환 사전과 학습 데이터를 분리하여 관리합니다.
// conjugationClass: godan-* = 5단 동사, ichidan = 1단 동사,
// suru = する 활용 가능한 명사, none = 동사 활용 없음.
// 行く의 て형 등 예외는 향후 변환 엔진에서 별도로 처리해야 합니다.

export const data = [
  {
    "category": "exam",
    "level": "N5",
    "before": "毎朝、コーヒーを",
    "after": "。",
    "translation": "매일 아침 커피를 마십니다.",
    "answer": "飲みます",
    "reading": "のみます",
    "base": "飲む",
    "baseReading": "のむ",
    "meaning": "마시다",
    "grammar": "동사 · 정중형",
    "romaji": "nomimasu",
    "id": "word-1",
    "partOfSpeech": "verb",
    "conjugationClass": "godan-mu"
  },
  {
    "category": "exam",
    "level": "N5",
    "before": "学校へ",
    "after": "。",
    "translation": "학교에 갑니다.",
    "answer": "行きます",
    "reading": "いきます",
    "base": "行く",
    "baseReading": "いく",
    "meaning": "가다",
    "grammar": "동사 · 정중형",
    "romaji": "ikimasu",
    "id": "word-2",
    "partOfSpeech": "verb",
    "conjugationClass": "godan-ku"
  },
  {
    "category": "exam",
    "level": "N5",
    "before": "パンを",
    "after": "。",
    "translation": "빵을 먹습니다.",
    "answer": "食べます",
    "reading": "たべます",
    "base": "食べる",
    "baseReading": "たべる",
    "meaning": "먹다",
    "grammar": "동사 · 정중형",
    "romaji": "tabemasu",
    "id": "word-3",
    "partOfSpeech": "verb",
    "conjugationClass": "ichidan"
  },
  {
    "category": "exam",
    "level": "N4",
    "before": "友達に",
    "after": "。",
    "translation": "친구를 만났습니다.",
    "answer": "会いました",
    "reading": "あいました",
    "base": "会う",
    "baseReading": "あう",
    "meaning": "만나다",
    "grammar": "동사 · 정중 과거형",
    "romaji": "aimashita",
    "id": "word-4",
    "partOfSpeech": "verb",
    "conjugationClass": "godan-u"
  },
  {
    "category": "exam",
    "level": "N3",
    "before": "予定を",
    "after": "してください。",
    "translation": "예정을 확인해 주세요.",
    "answer": "確認",
    "reading": "かくにん",
    "base": "確認",
    "baseReading": "かくにん",
    "meaning": "확인",
    "grammar": "명사 · する 동사",
    "romaji": "kakunin",
    "id": "word-5",
    "partOfSpeech": "noun",
    "conjugationClass": "suru"
  },
  {
    "category": "exam",
    "level": "N2",
    "before": "この案に",
    "after": "します。",
    "translation": "이 안에 찬성합니다.",
    "answer": "賛成",
    "reading": "さんせい",
    "base": "賛成",
    "baseReading": "さんせい",
    "meaning": "찬성",
    "grammar": "명사 · する 동사",
    "romaji": "sansei",
    "id": "word-6",
    "partOfSpeech": "noun",
    "conjugationClass": "suru"
  },
  {
    "category": "exam",
    "level": "N1",
    "before": "二つの説明は",
    "after": "している。",
    "translation": "두 설명은 모순되고 있다.",
    "answer": "矛盾",
    "reading": "むじゅん",
    "base": "矛盾",
    "baseReading": "むじゅん",
    "meaning": "모순",
    "grammar": "명사 · する 동사",
    "romaji": "mujun",
    "id": "word-7",
    "partOfSpeech": "noun",
    "conjugationClass": "suru"
  },
  {
    "category": "scene",
    "level": "N5",
    "before": "今日はもう",
    "after": "。",
    "translation": "오늘은 이제 돌아갈게.",
    "answer": "帰る",
    "reading": "かえる",
    "base": "帰る",
    "baseReading": "かえる",
    "meaning": "돌아가다",
    "grammar": "동사 · 기본형",
    "romaji": "kaeru",
    "id": "word-8",
    "partOfSpeech": "verb",
    "conjugationClass": "godan-ru"
  },
  {
    "category": "scene",
    "level": "N4",
    "before": "ここで少し",
    "after": "。",
    "translation": "여기서 조금 기다려 줘.",
    "answer": "待って",
    "reading": "まって",
    "base": "待つ",
    "baseReading": "まつ",
    "meaning": "기다리다",
    "grammar": "동사 · て형",
    "romaji": "matte",
    "id": "word-9",
    "partOfSpeech": "verb",
    "conjugationClass": "godan-tsu"
  },
  {
    "category": "scene",
    "level": "N3",
    "before": "大丈夫、君を",
    "after": "。",
    "translation": "괜찮아, 너를 믿고 있어.",
    "answer": "信じている",
    "reading": "しんじている",
    "base": "信じる",
    "baseReading": "しんじる",
    "meaning": "믿다",
    "grammar": "동사 · ている형",
    "romaji": "shinjiteiru",
    "id": "word-10",
    "partOfSpeech": "verb",
    "conjugationClass": "ichidan"
  },
  {
    "category": "scene",
    "level": "N2",
    "before": "その話には",
    "after": "できない。",
    "translation": "그 이야기는 납득할 수 없어.",
    "answer": "納得",
    "reading": "なっとく",
    "base": "納得",
    "baseReading": "なっとく",
    "meaning": "납득",
    "grammar": "명사 · する 동사",
    "romaji": "nattoku",
    "id": "word-11",
    "partOfSpeech": "noun",
    "conjugationClass": "suru"
  },
  {
    "category": "scene",
    "level": "N1",
    "before": "彼の決意は",
    "after": "。",
    "translation": "그의 결의는 흔들리지 않는다.",
    "answer": "揺るがない",
    "reading": "ゆるがない",
    "base": "揺るぐ",
    "baseReading": "ゆるぐ",
    "meaning": "흔들리다",
    "grammar": "동사 · 부정형",
    "romaji": "yuruganai",
    "id": "word-12",
    "partOfSpeech": "verb",
    "conjugationClass": "godan-gu"
  },
  {
    "category": "song",
    "level": "N5",
    "before": "空に白い",
    "after": "が浮かぶ。",
    "translation": "하늘에 하얀 구름이 떠 있다.",
    "answer": "雲",
    "reading": "くも",
    "base": "雲",
    "baseReading": "くも",
    "meaning": "구름",
    "grammar": "명사",
    "romaji": "kumo",
    "id": "word-13",
    "partOfSpeech": "noun",
    "conjugationClass": "none"
  },
  {
    "category": "song",
    "level": "N4",
    "before": "遠い街の君を",
    "after": "。",
    "translation": "먼 도시의 너를 떠올린다.",
    "answer": "思い出す",
    "reading": "おもいだす",
    "base": "思い出す",
    "baseReading": "おもいだす",
    "meaning": "떠올리다 · 기억해 내다",
    "grammar": "동사 · 기본형",
    "romaji": "omoidasu",
    "id": "word-14",
    "partOfSpeech": "verb",
    "conjugationClass": "godan-su"
  },
  {
    "category": "song",
    "level": "N3",
    "before": "胸に小さな",
    "after": "を抱く。",
    "translation": "가슴에 작은 희망을 품는다.",
    "answer": "希望",
    "reading": "きぼう",
    "base": "希望",
    "baseReading": "きぼう",
    "meaning": "희망",
    "grammar": "명사",
    "romaji": "kibou",
    "id": "word-15",
    "partOfSpeech": "noun",
    "conjugationClass": "suru"
  },
  {
    "category": "song",
    "level": "N2",
    "before": "夜明けまでこの声を",
    "after": "。",
    "translation": "새벽까지 이 목소리를 울린다.",
    "answer": "響かせる",
    "reading": "ひびかせる",
    "base": "響かせる",
    "baseReading": "ひびかせる",
    "meaning": "울리게 하다",
    "grammar": "동사 · 기본형",
    "romaji": "hibikaseru",
    "id": "word-16",
    "partOfSpeech": "verb",
    "conjugationClass": "ichidan"
  },
  {
    "category": "song",
    "level": "N1",
    "before": "あの日の景色を",
    "after": "。",
    "translation": "그날의 풍경을 마음속으로 그리워한다.",
    "answer": "懐かしむ",
    "reading": "なつかしむ",
    "base": "懐かしむ",
    "baseReading": "なつかしむ",
    "meaning": "그리워하다",
    "grammar": "동사 · 기본형",
    "romaji": "natsukashimu",
    "id": "word-17",
    "partOfSpeech": "verb",
    "conjugationClass": "godan-mu"
  }
];

export const categories = [
  {
    "id": "exam",
    "icon": "学",
    "name": "JLPT / JPT",
    "desc": "시험 대비 · 자체 제작 예문"
  },
  {
    "id": "scene",
    "icon": "映",
    "name": "영화 / 애니메이션",
    "desc": "대사풍 자체 제작 예문"
  },
  {
    "id": "song",
    "icon": "音",
    "name": "JPOP",
    "desc": "노랫말풍 자체 제작 예문"
  }
];

// JLPT 실제 단어 데이터 (OpenJLPT + Tatoeba, CC BY-SA 4.0). scripts/build-jlpt.mjs로 생성합니다.
// 용량이 커서 첫 화면과 분리해 비동기로 불러옵니다. id는 'ojlpt-<OpenJLPT id>'로 고정입니다.
export async function loadJlptData() {
  const levels = await Promise.all([
    import('./vocab/jlpt-n5.js'), import('./vocab/jlpt-n4.js'), import('./vocab/jlpt-n3.js'),
    import('./vocab/jlpt-n2.js'), import('./vocab/jlpt-n1.js'),
  ]);
  return levels.flatMap(m => m.default);
}

// 로마자 입력 변환 사전 (JMdict 파생, CC BY-SA 4.0). scripts/build-ime-dict.mjs로 생성합니다.
export async function loadImeDictText() {
  return (await import('./vocab/ime-dict.js')).default;
}
