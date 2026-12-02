// Split mixed DVD / 配信 minutes so a video.dmm.co.jp line only states 配信版 minutes.
export function splitFrontmatter(markdown) {
  const match = String(markdown ?? '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/u);
  if (!match) return {fm: '', body: String(markdown ?? '')};
  return {fm: match[1], body: match[2]};
}

export function deliveryMinutes(facts) {
  const row = (facts?.runtimes ?? []).find((item) => /配信/u.test(item.version ?? ''));
  return row == null || row.minutes == null ? null : Number(row.minutes);
}

export function repairRuntimeLines(markdown, facts) {
  const delivery = deliveryMinutes(facts);
  if (delivery == null) return markdown;
  const modern = /https:\/\/video\.dmm\.co\.jp\/(?:av|amateur)\/content\/\?id=/u;
  const minutes = /(\d{2,4})\s*分鐘/gu;
  const {fm, body} = splitFrontmatter(markdown);
  const next = body.split('\n').map((line) => {
    if (!modern.test(line)) return line;
    const mins = [...line.matchAll(minutes)].map((item) => Number(item[1]));
    if (!mins.some((value) => value !== delivery && value !== 2 && value !== 24)) return line;
    const parts = line.split(/(?<=。)/u).filter((part) => part !== '');
    if (parts.length > 1) return parts.join('\n');
    const idx = line.search(modern);
    if (idx > 0) return `${line.slice(0, idx).trimEnd()}\n${line.slice(idx)}`;
    return line.replace(/(既有官方頁資料記錄的版本片長為\s*\d{2,4}\s*分鐘|DVD 版\s*\d{2,4}\s*分鐘)/gu, '\n$1');
  }).join('\n');
  return fm ? `---\n${fm}\n---\n${next}` : next;
}
