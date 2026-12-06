import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {bodyAfterFrontmatter, findSourceDateTypeInferences} from '../scripts/editorial/lib/source-date-type-inference.mjs';
import {sourceSnapshotHash} from '../scripts/editorial/lib/search-content.mjs';
import {refreshApprovedReviewHash} from '../scripts/image/lib/approval-gate.mjs';

// This is the explicitly reviewed package, not a snapshot of the site's work count.
// Other legacy briefs remain separate work; no pages are excluded from publication.
const reviewedIds = ['EKDV-801', 'MIDA-410', 'MIDA-912', 'PRED-888', 'ROYD-377'];
const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const json = file => JSON.parse(read(file));
const sourceQuotesFor = id => {
  const source = json(`data/source-records/${id}.json`);
  return [source.title, source.description, json(`data/official-facts/${id}.json`).title_ja];
};
const legacyTemplate = /透過分段安排呈現角色面對新規則時的變化|主角與企劃參與者之間的互動關係|主角在不同階段逐步理解企劃規則|不只停留在片名，而成為前後段落的推進邏輯|^一般室內場景$|以初段理解規則與後段形成回應製造對照|讓每個段落回答不同的選片問題|用角色心態與互動方式的變化串連全篇|的企劃呈現與觀看取向|偏好角色互動、演員魅力與企劃推進的觀眾|願意接受鋪陳並觀察前後節奏差異的觀眾|只想看高密度快速節奏、不重視角色鋪陳的觀眾|偏好強情節衝突、不喜歡展示型企劃的觀眾|可比較不同題材下的人物定位與呈現方式/u;

// Select authored fields; never run copy rules over original titles, source tags,
// title_basis/source_keywords, historical handoff metadata or frozen title fields.
function withoutSourceQuotes(text, sourceQuotes = []) {
  for (const quote of sourceQuotes.filter(Boolean)) {
    // Only exact, identified source quotations are exempt, never arbitrary text
    // between quotation marks. Paraphrases still follow authored-copy rules.
    if (text === quote) return '';
    for (const wrapped of [`「${quote}」`, `『${quote}』`, `> ${quote}`]) text = text.replaceAll(wrapped, '');
  }
  return text;
}

function authoredStrings(record, sourceQuotes = []) {
  const selected = ['local_creative_brief', 'research_question', 'angle_candidates',
    'selected_thesis', 'short_review', 'editorial_angle', 'evidence', 'decision_guide',
    'sections', 'quick_decision', 'audience_fit', 'questions_answered'];
  const result = [];
  function visit(value, field) {
    if (typeof value === 'string') result.push({field, text: withoutSourceQuotes(value, sourceQuotes)});
    else if (Array.isArray(value)) value.forEach((item, i) => visit(item, `${field}[${i}]`));
    else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) visit(item, `${field}.${key}`);
    }
  }
  selected.forEach(key => visit(record[key], key));
  record.recommendations?.forEach((item, i) => visit(item.reason, `recommendations[${i}].reason`));
  return result;
}

function reviewCopy(markdown, sourceQuotes = []) {
  // The first H1 is stored as ## in this repository and is frozen. All other
  // authored paragraphs and shortReview/editorialAngle still need checking.
  const body = bodyAfterFrontmatter(markdown).replace(/^## [^\n]+\n/mu, '');
  const summary = markdown.match(/^(?:shortReview|editorialAngle):.*$/gmu) ?? [];
  return withoutSourceQuotes([...summary, body].join('\n'), sourceQuotes);
}

function issues(strings) {
  return strings.flatMap(({field, text}) => {
    const found = [];
    if (legacyTemplate.test(text)) found.push(`${field}: template: ${text}`);
    for (const issue of findSourceDateTypeInferences(text)) found.push(`${field}: ${issue.phrase}`);
    if (/第三方稽核|外部審查|寫稿前要回答的問題/u.test(text)) found.push(`${field}: internal/external audit voice`);
    return found;
  });
}

test('copy guard rejects original stale sentences and permits distinct date records', () => {
  for (const text of [
    '來源檔日期與配信開始日同日，可理解為配信開始日，仍須與官方發售日分開保留。',
    '來源檔日期尚未核實，可理解為與配信開始相符的日期紀錄。',
    '作品以某設定作為企劃起點，透過分段安排呈現角色面對新規則時的變化。',
    '主角與企劃參與者之間的互動關係', '一般室內場景',
    '高畫質的企劃呈現與觀看取向', '獨家配信的企劃呈現與觀看取向',
    '偏好角色互動、演員魅力與企劃推進的觀眾',
    '願意接受鋪陳並觀察前後節奏差異的觀眾',
    '同樣由某人出演，可比較不同題材下的人物定位與呈現方式。',
  ]) assert.ok(issues([{field: 'fixture', text}]).length > 0, text);
  assert.deepEqual(issues([{field: 'fixture', text: '來源檔日期與官方配信開始日同日，仍是另一筆紀錄，不能據此改稱為配信開始日。'}]), []);
});

test('original source fields and frozen titles are outside authored-copy scanning', () => {
  const source = '學生：一般室內場景；來源檔日期可理解為配信開始日。';
  assert.deepEqual(authoredStrings({
    title: source, seo_title: source, social_title: source,
    sourceTitle: source, source_title: source, official_description: source,
    source_tags: [source], title_signals: [{value: source}],
    title_basis: {source_keywords: [source]},
  }), []);
  const markdown = `---\nsourceTitle: "${source}"\ntitle: "${source}"\n---\n\n## ${source}\n\n### 設定\n\n師生劇情設定。\n`;
  assert.doesNotMatch(reviewCopy(markdown), /學生|一般室內場景/u);
  assert.match(reviewCopy(markdown.replace('師生劇情設定。', '學生的設定。')), /學生/u);
  const quote = '官方簡介的學生與教師設定。';
  const cited = {sections: [{body: `來源原文：「${quote}」；本文採師生劇情設定。`}]};
  assert.doesNotMatch(authoredStrings(cited, [quote])[0].text, /學生/u);
  assert.match(authoredStrings(cited)[0].text, /學生/u, 'unidentified quotes are not exempt');
  assert.doesNotMatch(reviewCopy(`${markdown}\n> ${quote}\n`, [quote]), /學生/u);
});

for (const id of reviewedIds) {
  test(`${id}: reviewed brief, search copy and quality evidence contain no stale wording`, () => {
    const sourceQuotes = sourceQuotesFor(id);
    for (const directory of ['editorial-briefs', 'search-content', 'review-quality']) {
      const record = json(`data/${directory}/${id}.json`);
      assert.deepEqual(issues(authoredStrings(record, sourceQuotes)), [], `${directory}/${id}`);
    }
    const markdown = read(`content/reviews/${id}.md`);
    assert.deepEqual(issues([{field: 'review', text: reviewCopy(markdown, sourceQuotes)}]), []);
    const quality = json(`data/review-quality/${id}.json`);
    const expected = refreshApprovedReviewHash({movieId: id, markdown, quality: structuredClone(quality)});
    assert.equal(quality.review_sha256, expected.review_sha256);
    assert.equal(json(`data/search-content/${id}.json`).source_snapshot_hash,
      sourceSnapshotHash(read(`data/source-records/${id}.json`)));
  });
}

test('MIDA-410 audience guidance is synchronized with search content and specific to its setting', () => {
  const guide = json('data/editorial-briefs/MIDA-410.json').decision_guide;
  const search = json('data/search-content/MIDA-410.json').audience_fit;
  assert.deepEqual(search.for, guide.audience_for);
  assert.deepEqual(search.not_for, guide.audience_not_for);
  for (const text of [...search.for, ...search.not_for]) assert.match(text, /親屬|兄妹|女僕|考試|賽馬/u);
});

test('PRED-888 uses neutral teacher-role wording outside frozen titles and source originals', () => {
  const sourceQuotes = sourceQuotesFor('PRED-888');
  for (const directory of ['editorial-briefs', 'search-content', 'review-quality']) {
    for (const {field, text} of authoredStrings(json(`data/${directory}/PRED-888.json`), sourceQuotes)) {
      assert.doesNotMatch(text, /學生/u, `${directory}: ${field}`);
    }
  }
  assert.doesNotMatch(reviewCopy(read('content/reviews/PRED-888.md'), sourceQuotes), /學生/u);
  assert.match(read('content/reviews/PRED-888.md'), /^title: "已有女友的學生，如何改變女教師題材的選片方向？"$/mu);
});

test('MIDA-912 preserves official Japanese credit but uses the existing Chinese primary name in authored copy', () => {
  const officialCredit = /片商官方日文署名為百田光稀。/gu;
  const sourceQuotes = sourceQuotesFor('MIDA-912');
  for (const directory of ['editorial-briefs', 'search-content', 'review-quality']) {
    for (const {field, text} of authoredStrings(json(`data/${directory}/MIDA-912.json`), sourceQuotes)) {
      assert.doesNotMatch(text.replace(officialCredit, ''), /光稀/u, `${directory}: ${field}`);
    }
  }
  const markdown = read('content/reviews/MIDA-912.md');
  assert.match(markdown, officialCredit);
  assert.doesNotMatch(reviewCopy(markdown, sourceQuotes).replace(officialCredit, ''), /光稀/u);
});
