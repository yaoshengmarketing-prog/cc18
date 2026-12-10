// Shared wording for deep-research question lists (batches 05–19 and the queue generator).
// Official sources come first; if official pages have nothing, one public website is enough.

export const MISSING_RESEARCH_DATA_RULE = '找不到就寫「找不到」，不要編造、不要猜測，也不要填沒有標示的推估。';

export const RESEARCH_RULES_BULLETS = [
  '官方資料優先；官方沒寫時，可用非官方公開網站資料。一家來源即可，多家寫法一致更好，不必自行證實真假。',
  '多家寫法不同時：答案寫最多家使用的寫法，其他寫法放「另有說法」欄（或在答案裡加「又譯／另有說法：…」）。',
  MISSING_RESEARCH_DATA_RULE,
  '不要寫未成年內容；不要提供真實姓名、住址或私人帳號。只有官方原文明寫國小、國中、中學生、高校生（含 JK／JC／JS）或未滿 18 歲的作品不寫；「學生」「大學生」「校園風格」「制服」這類成年設定照常。',
  '非官方來源須標「網路公開資料整理」。官方後來公布同一欄時，改以官方為主，網站寫法改列又譯／另有說法。',
];

export const ATTRIBUTION_TABLE_COLUMNS = '題號｜番號｜女優日文名｜女優中文名｜來源網址｜一致家數｜另有說法';
export const FIELD_TABLE_COLUMNS = '題號｜答案｜來源網址｜一致家數｜另有說法';

export const ATTRIBUTION_FIELD_LABEL = '女優歸屬／掛名狀態';

export const ATTRIBUTION_STANDARD = '官方商品頁、經紀公司作品名單或本人官方貼文優先；官方沒寫時，AV 資料庫、維基、論壇、販售頁、影評站、女優作品列表等公開網站一家即可，不必證實真假。不要用外貌或照片猜測，不要寫真實姓名或住址';

export const PERFORMER_STANDARD = '官方優先（事務所人物頁、本人公開帳號、片商商品頁）；官方沒寫時，公開網站一家即可，不必證實真假。中文名可用台灣市場用例。多家寫法不同時採多數決，其他寫入又譯／另有說法';

export const WORK_STANDARD = '官方優先（片商或 FANZA／DMM 官方商品，品番須與作品相同）；官方沒寫時，公開網站一家即可，不必證實真假。版本資料分配信、DVD、藍光，分別列日與分鐘；收錄關係寫原作番號或可識別的出處';

export const ATTRIBUTION_NOTE = '不要用外貌或照片猜測；公開網站的寫法可以列，一家即可';

// Phrases that made GPT batches 05–07 answer 找不到 for every title, because the list
// still demanded official credit evidence after the 2026-12-07 owner rule change.
export const CONFLICTING_PROMPT_PATTERNS = [
  /官方署名證據/u,
  /必須官方/u,
  /必須是官方/u,
  /還必須附可公開核對的證據/u,
  /只接受可公開核對的證據/u,
  /沒有這樣的證據就寫「找不到」/u,
  /不要用外貌、照片或論壇猜測來歸戶/u,
];

export function findConflictingPromptPhrases(text, filename = '') {
  const hits = [];
  for (const pattern of CONFLICTING_PROMPT_PATTERNS) {
    const match = String(text ?? '').match(pattern);
    if (match) hits.push({filename, phrase: match[0]});
  }
  return hits;
}

export function assertResearchPromptText(text, filename = 'question list') {
  const hits = findConflictingPromptPhrases(text, filename);
  if (hits.length) {
    const detail = hits.map((item) => `${item.filename}: ${item.phrase}`).join('; ');
    throw new Error(`${filename} contains wording that conflicts with the 2026-12-07 collection rules: ${detail}`);
  }
  return true;
}

export function researchBatchPreamble({batch, kind, count}) {
  const table = kind === '無掛名歸戶' ? ATTRIBUTION_TABLE_COLUMNS : FIELD_TABLE_COLUMNS;
  const tableHelp = kind === '無掛名歸戶'
    ? '說明：每題一行。題號寫阿拉伯數字。來源網址寫完整 https 網址，多家用分號分隔。一致家數寫阿拉伯數字。找不到時，女優日文名與女優中文名寫「找不到」，來源網址、一致家數與另有說法寫「無」。'
    : '說明：每題每個欄位一行，題號寫成「1-欄位名」（例如 1-出道日）。來源網址寫完整 https 網址，多家用分號分隔。一致家數寫阿拉伯數字。找不到時，答案寫「找不到」，來源網址、一致家數與另有說法寫「無」。';
  const kindNote = kind === '無掛名歸戶'
    ? '本批題型是「無掛名歸戶」。請上網搜尋每個番號，官方沒寫時，只要任何公開網站有寫演出女優是誰就列出來，一家即可，多家更好，不必證實真假。不要用外貌或照片猜測。'
    : '';
  return [
    `【CC18 深挖批次 ${String(batch).padStart(2, '0')}｜題型：${kind}｜共 ${count} 題】`,
    '',
    '請依下列題目逐題查核並回答。這是資料蒐集，不是要你評斷網站正版或盜版。',
    '',
    '規則：',
    ...RESEARCH_RULES_BULLETS.map((item) => `- ${item}`),
    '',
    '請用固定表格回覆，欄位為：',
    '',
    table,
    '',
    tableHelp,
    ...(kindNote ? ['', kindNote] : []),
    '',
    '以下是本批題目：',
    '',
  ].join('\n');
}
