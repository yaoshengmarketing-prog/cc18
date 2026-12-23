import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {load} from 'cheerio';
import evidence from '../data/localization/performer-name-evidence.json' with {type: 'json'};
import index from '../data/search-index-v1.json' with {type: 'json'};
import {searchCatalog} from '../src/lib/catalog-search.mjs';

const route = (id) => '/actresses/' + id.replace('cc18.tv:actor:', 'cc18-tv-actor-') + '/';
const readPage = (id, dir = new URL('../dist/', import.meta.url)) =>
  load(readFileSync(new URL('.' + route(id) + 'index.html', dir), 'utf8'));
const compact = (name) => name.replace(/\s/gu, '');
const approvedHeading = ({primary, japanese}) => compact(primary) === compact(japanese)
  ? primary : primary + '（' + compact(japanese) + '）';
const details = ($) => [$('title').text(), $('h1').text(), $('meta[property="og:title"]').attr('content')];
const decisions = Object.entries(evidence).filter(([, entry]) => entry.title_decision);
const legacyHeading = new Map([
  ['cc18.tv:actor:47519', '坂本りお'],
  ['cc18.tv:actor:53711', 'マリアバレンタイン'],
  ['cc18.tv:actor:54171', 'さくまつな'],
  ['cc18.tv:actor:27185', '一ノ瀬ラム'],
  ['cc18.tv:actor:37244', '松山みなみ'],
]);

for (const [id, {title_decision: decision}] of decisions) {
  test(id + ' approved profile heading and search', () => {
    const $ = readPage(id);
    const [title, heading, socialTitle] = details($);
    assert.equal(heading, decision.preserve_title ? legacyHeading.get(id) : approvedHeading(decision));
    assert.match(title.slice(heading.length), /^作品(?:年表)?與人物資料｜JAV 影格$/u);
    assert.ok(title.startsWith(heading));
    assert.equal(socialTitle, title);
    assert.doesNotMatch($('meta[name="robots"]').attr('content') ?? '', /noindex/iu);
    assert.equal(new URL($('link[rel="canonical"]').attr('href')).pathname, route(id));
    if (decision.intro) assert.equal($('h1').next().text(), decision.intro);
    const schemas = $('script[type="application/ld+json"]').toArray().flatMap((el) => JSON.parse($(el).text()));
    assert.ok(schemas.some((item) => item['@type'] === 'Person'));
    assert.ok(!schemas.some((item) => item['@type'] === 'ProfilePage'));
    const person = schemas.find((item) => item['@type'] === 'Person');
    for (const name of decision.excluded_aliases ?? []) {
      assert.ok(!$('main').text().includes(name), name);
      assert.ok(!searchCatalog(index, name).people.some((item) => item.stable_actor_id === id), name);
    }
    for (const name of [...(decision.search_only ?? []), ...(decision.excluded_aliases ?? [])]) {
      assert.ok(!(person.alternateName ?? []).includes(name), name);
    }
    const queries = new Set([heading, decision.primary, decision.japanese, decision.reading,
      ...(decision.aliases ?? []), ...(decision.search_only ?? [])].filter(Boolean));
    for (const query of queries) {
      assert.ok(searchCatalog(index, query).people.some((item) => item.stable_actor_id === id), query);
    }
    for (const query of decision.excluded_search_names ?? []) {
      assert.ok(!searchCatalog(index, query).people.some((item) => item.stable_actor_id === id), query);
    }
  });
}
