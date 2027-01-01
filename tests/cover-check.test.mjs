import assert from 'node:assert/strict';
import {test} from 'node:test';
import legacy from '../data/cover-comparison-pilot.json' with {type: 'json'};
import supplements from '../data/cover-comparison-supplements.json' with {type: 'json'};
import verified from '../data/cover-comparison-verified.json' with {type: 'json'};
import searchIndex from '../data/search-index-v1.json' with {type: 'json'};
import {batchThreeProtectedPaths} from '../src/lib/batch-three-protection.mjs';
import {excludedIds} from '../src/lib/exclusions.mjs';
import {normalizeCatalogCode} from '../src/lib/catalog-search.mjs';
import {coverGrade, coverSearchValues, getCoverComparison} from '../src/lib/cover-check.mjs';
import {performerCoverRatingsById} from '../src/lib/performer-cover-ratings.mjs';
import {readScheduledCoverRating} from '../src/lib/scheduled-cover-ratings.mjs';
import {cc18WorkPromoHref} from '../src/lib/cc18-promo-link.mjs';

test('cover check uses the exact CC18 work URL and falls back to the CC18 homepage', () => {
  const source = 'https://cc18.tv/player.php?uuid=example&cat=19';
  assert.equal(cc18WorkPromoHref(source), source);
  for (const input of [undefined, '', 'invalid', 'https://example.org/player.php']) {
    assert.equal(cc18WorkPromoHref(input), 'https://cc18.tv/');
  }
});

test('cover score grade boundaries and invalid values', () => {
  for (const [score, grade] of [
    [0, '落差明顯'], [69, '落差明顯'], [70, '微幅修圖'], [84, '微幅修圖'],
    [85, '高還原'], [100, '高還原'], [-1, null], [101, null], [84.5, null],
  ]) assert.equal(coverGrade(score), grade, String(score));
});

test('cover comparisons stay off protected and excluded work routes', () => {
  const protectedCodes = [...batchThreeProtectedPaths].flatMap((path) => {
    const code = /^\/works\/([^/]+)\/$/u.exec(path)?.[1];
    return code ? [code.toUpperCase()] : [];
  });
  for (const code of [...protectedCodes, ...excludedIds()]) {
    assert.equal(getCoverComparison(code), null, code);
    assert(!Object.hasOwn(verified, code), code);
  }
});

test('verified comparisons use distinct same-product stills and keep legacy content', () => {
  const officialImage = /^https:\/\/(?:awsimgsrc\.dmm\.co\.jp\/pics_dig\/digital\/video\/|deeps\.net\/item\/|cdn\.up-timely\.com\/image\/)/u;
  const fanzaImage = /\/video\/([a-z0-9]+)\/\1(?:pl|jp-[1-9]\d*)\.jpg$/u;
  const notes = new Set();
  for (const [code, entry] of Object.entries(verified)) {
    const comparison = getCoverComparison(code);
    assert(comparison, code);
    assert(coverGrade(entry.score), code);
    assert.match(entry.checked_at, /^\d{4}-\d{2}-\d{2}$/u, code);
    assert(entry.samples.length >= 2 && entry.samples.length <= 3, code);
    assert.equal(new Set([comparison.cover, ...entry.samples]).size, entry.samples.length + 1, code);
    assert(entry.conclusion.trim() && !/依據樣品圖比對|僅供參考|未觀看正片/u.test(entry.conclusion), code);
    assert(!notes.has(entry.conclusion), code);
    notes.add(entry.conclusion);
    if (entry.scores) {
      const {sample, note, ...published} = readScheduledCoverRating(code);
      assert.deepEqual(entry, JSON.parse(JSON.stringify(published)), code);
      continue;
    }
    for (const image of [comparison.cover, ...entry.samples]) assert.match(image, officialImage, code);
    if (legacy[code]) {
      for (const key of ['note', 'sample']) assert.equal(comparison[key], legacy[code][key], code);
      for (const key of ['source', 'cover', 'source_label']) {
        assert.equal(comparison[key], entry[key] ?? legacy[code][key], code);
      }
    }
    if (entry.cover || !legacy[code]) {
      const cid = comparison.cover.match(fanzaImage)?.[1];
      assert(cid, code);
      assert.equal(new URL(comparison.source).searchParams.get('id'), cid, code);
      for (const sample of entry.samples) assert.equal(sample.match(fanzaImage)?.[1], cid, code);
    }
  }
});

test('every visible pilot note has a reviewed supplement or a documented missing review', () => {
  const awaitingReview = new Set(['ADN-810', 'SNOS-422']);
  const hanCount = (value) => (value.match(/\p{Script=Han}/gu) ?? []).length;
  const supplemented = [];

  for (const [code, original] of Object.entries(legacy)) {
    const comparison = getCoverComparison(code);
    if (!comparison || comparison.note !== original.note) continue;
    if (awaitingReview.has(code)) {
      assert.equal(comparison.conclusion, undefined, code);
      assert.equal(comparison.score, undefined, code);
      continue;
    }

    const supplement = supplements[code];
    assert(comparison.conclusion && supplement, code);
    assert(hanCount(supplement) >= hanCount(original.note), code);
    assert(!supplement.includes(comparison.conclusion) && supplement !== original.note, code);
    assert.doesNotMatch(supplement, /服裝|衣料|配件|髮型|瀏海|打光|色調|背景|布景|道具/u, code);
    assert.deepEqual(supplement.match(/\d+/gu), original.note.match(/\d+/gu), code);
    supplemented.push(code);
  }

  assert.deepEqual(Object.keys(supplements).sort(), supplemented.sort());
});

test('cover search includes every indexed cast name and preserves catalog and display matches', () => {
  const people = new Map(searchIndex.performers.map((person) => [person.stable_actor_id, person]));
  const valuesByCode = new Map();
  const codesByActor = new Map();
  const missing = [];

  for (const {card, performer_ids} of searchIndex.movies) {
    if (getCoverComparison(card.catalog_code)?.score == null) continue;
    const cast = performer_ids.map((id) => {
      const person = people.get(id);
      assert(person, `${card.catalog_code}: ${id}`);
      return person;
    });
    const values = new Set(coverSearchValues(card, [], cast));
    valuesByCode.set(card.catalog_code, values);
    for (const name of [card.catalog_code, ...card.performers]) {
      assert(values.has(normalizeCatalogCode(name)), `${card.catalog_code}: ${name}`);
    }

    for (const person of cast) {
      const id = person.stable_actor_id;
      if (!codesByActor.has(id)) codesByActor.set(id, []);
      codesByActor.get(id).push(card.catalog_code);
      const {aliases = [], ...fields} = person.names ?? {};
      const romanized = fields.name_romaji?.value.trim().split(/\s+/u);
      const expected = [
        person.display_name, person.display_name_zh_tw, person.name_ja, person.source_name,
        ...Object.values(fields).map((field) => field?.value),
        ...aliases.map((alias) => typeof alias === 'string' ? alias : alias?.value),
        ...(person.searchable_aliases ?? []), ...(person.sourced_search_names ?? []),
        ...(person.partial_search_names ?? []),
        romanized?.length === 2 ? romanized.toReversed().join(' ') : null,
      ].filter(Boolean);
      for (const name of expected) {
        if (!values.has(normalizeCatalogCode(name))) missing.push(`${card.catalog_code} ${id}: ${name}`);
      }
    }
  }
  assert.deepEqual(missing, []);

  for (const [id, names] of [
    ['cc18.tv:actor:25900', ['白峰ミウ', '白峰美羽', 'Shiromine Miu', 'Miu Shiromine']],
    ['cc18.tv:actor:16075', ['明里つむぎ']],
  ]) {
    const codes = codesByActor.get(id);
    assert(codes?.length, id);
    const examples = id === 'cc18.tv:actor:25900' ? ['DSOD-125', 'ADN-814', 'DSOD-096'] : codes;
    for (const code of new Set([...codes, ...examples.filter((code) => valuesByCode.has(code))])) {
      for (const name of names) assert(valuesByCode.get(code).has(normalizeCatalogCode(name)), `${code}: ${name}`);
    }
  }
  assert(valuesByCode.get('SNOS-554')?.has(normalizeCatalogCode('snos554')));
});

test('cover search keeps cast display values and deduplicates normalized string aliases', () => {
  const values = coverSearchValues({catalog_code: 'AB-001', performers: ['卡片姓名']}, ['主演姓名'], [{
    names: {aliases: [' Ａｌｉａｓ ', {value: 'alias'}, {value: '另一個別名'}, {}, null, ' ']},
  }]);
  assert.deepEqual(values, ['ab001', '主演姓名', '卡片姓名', 'alias', '另一個別名']);
});

test('performer ratings credit the sole cast member or the explicitly assessed performer', () => {
  const ratings = performerCoverRatingsById(searchIndex.movies);
  const includes = (actor, code) => ratings.get(actor)?.some((rating) => rating.code === code) ?? false;
  assert(includes('cc18.tv:actor:72', 'DSOD-165'));
  assert(!includes('cc18.tv:actor:39679', 'DSOD-165'));
  assert(includes('cc18.tv:actor:25900', 'DSOD-125'));
  for (const [actor, rows] of ratings) {
    assert.equal(new Set(rows.map(({code}) => code)).size, rows.length, actor);
    for (const {code, score, conclusion, grade} of rows) {
      assert.equal(score, verified[code].score, code);
      assert.equal(conclusion, verified[code].conclusion, code);
      assert.equal(grade, coverGrade(score), code);
    }
  }
  assert(![...ratings.values()].flat().some(({code}) => code === 'DSJH-020'));
});
