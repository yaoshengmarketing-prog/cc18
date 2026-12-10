// 正文不得只因來源檔日期與官方配信開始日同一天，就把來源檔日期寫成配信開始日。
export const SOURCE_DATE_MENTION = /來源檔(?:記錄的|的)?日期(?:原值)?|本站來源檔日期/;
export const SOURCE_DATE_TYPE_INFERENCE = /(?:(?<!不)可理解為|視為)(?:與配信開始(?:日)?相符(?:的日期紀錄)?|配信開始日(?!同日))/u;
const NEGATION = /不能|不可|不得|不要|別|勿|禁止/;
const WINDOW = 120;

export function bodyAfterFrontmatter(markdown) {
  const text = String(markdown ?? '').replace(/\r\n/g, '\n');
  if (text.startsWith('---')) {
    const end = text.indexOf('\n---\n', 3);
    if (end >= 0) return text.slice(end + 5);
  }
  return text;
}

function clauseBefore(text, index) {
  const before = text.slice(0, index);
  const last = Math.max(before.lastIndexOf('。'), before.lastIndexOf('；'), before.lastIndexOf('\n'), before.lastIndexOf('！'), before.lastIndexOf('？'));
  return before.slice(last + 1);
}

export function findSourceDateTypeInferences(body) {
  const text = String(body ?? '');
  const issues = [];
  const pattern = new RegExp(SOURCE_DATE_TYPE_INFERENCE.source, `${SOURCE_DATE_TYPE_INFERENCE.flags}g`);
  let match;
  while ((match = pattern.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    const nearby = text.slice(Math.max(0, start - WINDOW), Math.min(text.length, end + WINDOW));
    if (!SOURCE_DATE_MENTION.test(nearby)) continue;
    if (NEGATION.test(clauseBefore(text, start))) continue;
    issues.push({
      phrase: match[0],
      excerpt: nearby.replace(/\s+/g, ' ').trim(),
    });
  }
  return issues;
}
