import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {load} from 'cheerio';
import localization from '../data/localization/performers-zh-tw.json' with {type: 'json'};
import index from '../data/search-index-v1.json' with {type: 'json'};
import {buildApprovedPerformerTitleNames} from '../src/lib/performer-title-name.mjs';
import {batchThreeProtectedPaths} from '../src/lib/batch-three-protection.mjs';
import {performerHref} from '../src/lib/performer-url.mjs';
import {creditedNameChanges, useApprovedCreditedNames} from '../src/lib/credited-performer-names.mjs';

const approved = buildApprovedPerformerTitleNames(localization);
for (const {source_actor_id: id, display_name_zh_tw: name} of localization.performers) {
  if (name && !approved.has(id)) approved.set(id, {display_name_zh_tw: name});
}
const people = new Map(index.performers.map((person) => [person.stable_actor_id, person]));
const hash = (value) => createHash('sha256').update(JSON.stringify(value ?? null)).digest('hex');
const titlesFor = ($) => ({title: $('title').text(), 'og:title': $('meta[property="og:title"]').attr('content'), H1: $('h1').text()});
const schemasFor = ($) => $('script[type="application/ld+json"]').toArray().flatMap((el) => JSON.parse($(el).text()));

export function performerForNameCheck(route, id, field, actual, expected, matches, exceptions = {}) {
  if (matches) return null;
  const key = `${route} ${id} ${field}`;
  const fingerprint = hash(actual);
  if (batchThreeProtectedPaths.has(route) && exceptions[key] === fingerprint) return null;
  return {key, fingerprint, message: `${key} 應使用「${expected}」，實際為「${actual ?? ''}」`};
}

export function performerPageIssues($, route, id, expected, exceptions = {}) {
  const issues = Object.entries(titlesFor($)).map(([field, value]) =>
    performerForNameCheck(route, id, field, value, expected, value?.startsWith(expected), exceptions));
  const person = schemasFor($).find(({['@type']: type}) => type === 'Person');
  issues.push(performerForNameCheck(route, id, 'Person.name', person?.name, expected, person?.name === expected, exceptions));
  return issues.filter(Boolean);
}

export function workPageIssues($, route, cast, exceptions = {}) {
  const issues = [];
  for (const {id, name, changes} of cast) {
    const report = (field, actual, matches) =>
      issues.push(performerForNameCheck(route, id, field, actual, name, matches, exceptions));
    const links = $('a[data-performer-id]').filter((_, node) => $(node).attr('data-performer-id') === id
      && $(node).closest('#work-facts, .work-cast-line').length > 0 && !$(node).find('[lang="ja"]').length
      && !$(node).closest('.work-public-data').length).toArray().map((node) => $(node).text().trim());
    report('演員連結', links, links.length > 0 && links.every((value) => value === name));
    for (const [field, text] of Object.entries(titlesFor($))) {
      report(field, text, useApprovedCreditedNames(text, changes) === text);
    }
    const schema = schemasFor($).find(({['@type']: type}) => type === 'Article');
    if (!batchThreeProtectedPaths.has(route)) {
      for (const [field, text] of [
        ['中文片名', $('.zh-source-title b').text()],
        ['Article.headline', schema?.headline],
        ['VideoObject.name', schemasFor($).find(({['@type']: type}) => type === 'VideoObject')?.name],
      ]) {
        if (text) report(field, text, useApprovedCreditedNames(text, changes) === text);
      }
    }
    const castNames = (schema?.about ?? []).filter((entry) => typeof entry === 'string');
    report('Article.about', castNames, castNames.includes(name));
  }
  return issues.filter(Boolean);
}

export async function auditApprovedNames(dir, exceptions = {}) {
  const issues = [];
  const page = async (route) => load(await readFile(resolve(dir, route.slice(1), 'index.html'), 'utf8'));
  for (const [id, {display_name_zh_tw: name}] of approved) {
    if (!name) continue;
    const route = performerHref(id);
    let $;
    try {
      $ = await page(route);
    } catch (error) {
      if (error.code === 'ENOENT' && !people.has(id)) continue;
      throw error;
    }
    issues.push(...performerPageIssues($, route, id, name, exceptions));
    if (people.has(id)) {
      const actual = people.get(id).display_name;
      const issue = performerForNameCheck('/search/', id, 'display_name', actual, name, actual === name);
      if (issue) issues.push(issue);
    }
  }
  for (const {card, performer_ids, search} of index.movies) {
    const record = JSON.parse(await readFile(new URL('../data/source-records/' + card.catalog_code + '.json', import.meta.url), 'utf8'));
    const changes = creditedNameChanges(record.source_relations?.performers ?? []);
    const cast = performer_ids.filter((id) => approved.get(id)?.display_name_zh_tw).map((id) => ({
      id,
      name: approved.get(id).display_name_zh_tw,
      changes: changes.filter((change) => change.id === id),
    }));
    if (cast.length) issues.push(...workPageIssues(await page(card.href), card.href, cast, exceptions));
    for (const {id, name, changes: personChanges} of cast) {
      for (const [field, text] of Object.entries({title: card.title, article_title: search.article_title, display_short_title: search.display_short_title})) {
        const issue = performerForNameCheck(card.href, id, 'search.' + field, text, name,
          useApprovedCreditedNames(text, personChanges, {keepShorterAliases: field === 'title'}) === text);
        if (issue) issues.push(issue);
      }
    }
  }
  return issues;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const exceptions = JSON.parse(await readFile(new URL('../data/localization/approved-name-protected-exceptions.json', import.meta.url), 'utf8'));
  const issues = await auditApprovedNames(resolve('dist'), exceptions);
  if (issues.length) {
    console.error(issues.map(({message}) => message).join('\n'));
    process.exitCode = 1;
  } else {
    console.log('Approved performer names match the rendered actress and work pages and search index.');
  }
}
