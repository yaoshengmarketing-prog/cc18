import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {load} from 'cheerio';
import {controlWorkIds} from '../src/lib/control-group.mjs';
import {layoutPilot, layoutPilotIds} from '../src/lib/layout-pilot.mjs';
import {SITE_NAME} from '../src/lib/site-brand.mjs';
import {PUBLIC_SITE_ORIGIN} from '../src/lib/site-origin.mjs';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const pagePath = (id) => `/works/${id.toLowerCase()}/`;
const loadPage = async (id) => load(await read(`dist${pagePath(id)}index.html`));
const scalar = (frontmatter, field) => JSON.parse(frontmatter.match(new RegExp(`^${field}: (.+)$`, 'm'))[1]);
const displayWidth = (value) => [...value].reduce(
  (width, char) => width + (/^[\x20-\x7e\uff61-\uffdc\uffe8-\uffee]$/u.test(char) ? 0.5 : 1), 0,
);

test('試改名單恰有五部且避開對照組與保留頁', () => {
  const preserved = new Set(['WAAA-699', 'CEAD-763', 'ORECS-725', 'TKG-003', 'TKG-004']);
  assert.ok(layoutPilot.ids.length > 0);
  assert.equal(layoutPilotIds.size, layoutPilot.ids.length);
  assert.equal(layoutPilot.acceptance_date, '2027-01-07');
  for (const id of layoutPilotIds) {
    assert.ok(!controlWorkIds.has(id), id);
    assert.ok(!preserved.has(id), id);
  }
});

for (const id of layoutPilotIds) {
  test(`${id} 呈現試改版面、本站譯名與同一組標題`, async () => {
    const [$, markdown, qualityText, factsText] = await Promise.all([
      loadPage(id), read(`content/reviews/${id}.md`), read(`data/review-quality/${id}.json`),
      read(`data/official-facts/${id}.json`),
    ]);
    const frontmatter = markdown.split(/^---\s*$/m)[1];
    const seoTitle = scalar(frontmatter, 'seoTitle');
    const translation = scalar(frontmatter, 'translatedTitleZhTw');
    const facts = JSON.parse(factsText);
    const heading = $('h1').text();
    const shortTitle = heading.slice(id.length + 1);
    const title = $('title').text();
    const suffix = `｜${SITE_NAME}`;
    const article = $('script[type="application/ld+json"]').toArray()
      .flatMap((element) => JSON.parse($(element).text()))
      .find((record) => record['@type'] === 'Article');

    assert.equal($('h1').length, 1);
    assert.ok(heading.startsWith(`${id}｜`));
    assert.equal(heading, scalar(frontmatter, 'workTitle'));
    assert.ok(displayWidth(heading) <= 32);
    if (facts.performers_ja.length === 0) {
      assert.equal(seoTitle, heading);
    } else {
      assert.ok(seoTitle.startsWith(`${id} `));
    }
    assert.ok(seoTitle.endsWith(`｜${shortTitle}`));
    assert.ok(displayWidth(seoTitle) <= 26);
    assert.equal(title, seoTitle + suffix);
    assert.equal(title.split(suffix).length, 2);
    assert.equal(article.headline, heading);
    assert.deepEqual(article.alternateName, [...new Set([facts.title_ja, translation])]);
    const nameLine = $('h1').next('.zh-source-title');
    const label = nameLine.children('span');
    const titleValue = nameLine.children('b');
    const note = titleValue.children('small.zh-title-note');
    assert.equal(label.text(), '中文片名：');
    assert.equal(label.attr('style'), 'white-space:nowrap');
    assert.equal(titleValue.attr('style'), 'display:block');
    assert.equal(note.length, 1);
    assert.equal(note.text(), '（本站譯）');
    assert.equal(note.attr('style'), 'white-space:nowrap');
    assert.equal(nameLine.text(), `中文片名：${translation}（本站譯）`);
    assert.equal($('.identity-lines b[lang="ja"]').text(), facts.title_ja);
    const heroOriginalTitle = $('.work-page-hero .work-name-line b[lang="ja"]');
    if (id === 'MMPB-144') {
      assert.equal(heroOriginalTitle.length, 0);
    } else {
      assert.equal(heroOriginalTitle.prev('span').text(), '日文原題');
      assert.equal(heroOriginalTitle.text(), facts.title_ja);
    }
    assert.equal($('link[rel="canonical"]').attr('href'), new URL(pagePath(id), PUBLIC_SITE_ORIGIN).href);
    assert.doesNotMatch($('meta[name="robots"]').attr('content') ?? '', /noindex/);
    assert.ok($('.work-identity').text().includes(id.replace('-', '')));
    assert.equal($('.work-quick-links a[href="#work-facts"]').length, 1);
    assert.equal($('.work-quick-links a[href="#source-record"]').length, 1);
    assert.equal($('#work-facts[open]').length, 1);
    assert.equal(JSON.parse(qualityText).review_sha256, createHash('sha256').update(markdown).digest('hex'));
  });
}

test('DOKS-690 保留原有選片補充資料與演員作品時間軸', async () => {
  const $ = await loadPage('DOKS-690');
  const supplement = $('section[aria-label="選片補充資料"]');
  const headings = supplement.find('h2');
  assert.equal(headings.filter((_, heading) => $(heading).text() === '番號別寫法').length, 1);
  const timeline = headings.filter((_, heading) => $(heading).text().startsWith('演員作品時間軸'));
  assert.ok(timeline.next('ol').children('li').length >= 8);
  assert.equal(headings.filter((_, heading) => $(heading).text() === '共演與常合作片商').length, 1);
});

test('WA-597 保留評分總分與同演員差異度分項', async () => {
  const $ = await loadPage('WA-597');
  const score = $('section[aria-label="選片資料評分"]');
  assert.equal(score.find('h2').text(), '選片資料評分：6.8 / 10');
  assert.equal(score.find('dt').length, 4);
  const performerScore = score.find('dt').filter((_, item) => $(item).text() === '同演員差異度（25%）');
  assert.equal(performerScore.next('dd').children('strong').text(), '6 / 10');
});

test('名單外作品沿用來源名稱與版面，符合資格的主演在 H1 並列日文原名', async () => {
  const id = 'ABF-383';
  assert.ok(!layoutPilotIds.has(id));
  const [$, markdown] = await Promise.all([loadPage(id), read(`content/reviews/${id}.md`)]);
  const frontmatter = markdown.split(/^---\s*$/m)[1];
  assert.equal($('h1').text(), scalar(frontmatter, 'sourceTitle') + '（涼森れむ）');
  assert.equal($('.work-quick-links').length, 0);
  assert.equal($('.zh-title-note').length, 0);
  assert.equal($('.zh-source-title > span[style], .zh-source-title > b[style]').length, 0);
});

test('名單外作品的延伸選片沿用 MMPB-144 原有卡片標題', async () => {
  const $ = await loadPage('AVSA-228');
  const links = $('a[href="/works/mmpb-144/"]');
  assert.ok(links.text().includes('MMPB-144｜十人概念咖啡廳與指名競爭'));
});
