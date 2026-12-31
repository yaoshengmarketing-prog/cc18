import experiment from '../../data/experiments/exp-28pages-20261213.json' with {type: 'json'};
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {batchThreeProtectedPaths} from './batch-three-protection.mjs';
import {resolveProjectRoot} from './project-root.mjs';
import {hiddenReasonForWork} from './work-public-profile.mjs';

const extraProtectedProfiles = new Set(['/actresses/cc18-tv-actor-29025/']);

export const editorialPanelWorkEligible = (code) =>
  !hiddenReasonForWork(code) && !Object.hasOwn(experiment.workTitles, code)
  && !Object.hasOwn(experiment.controls, `/works/${code.toLowerCase()}/`);

export const editorialPanelPerformerEligible = (performer) =>
  !extraProtectedProfiles.has(performer.href)
  && !experiment.actresses.includes(performer.route_segment)
  && !Object.hasOwn(experiment.controls, performer.href);

export function quickCastInfo({cast, peopleById, publicProfiles, code, maker, factsFor}) {
  if (!editorialPanelWorkEligible(code)) return [];
  const protectedWork = batchThreeProtectedPaths.has('/works/' + code.toLowerCase() + '/');
  return cast.flatMap(({stable_performer_id: id, primary_display_name: name}) => {
    const person = peopleById.get(id);
    if (!person) return [];
    const profile = person.profile;
    const encyclopedia = protectedWork && person.encyclopedia?.preserve_profile ? null : person.encyclopedia;
    const publicRows = publicProfiles.get(person.route_segment)?.rows ?? [];
    const publicName = (field) => publicRows.find(({key}) => key === field)?.items[0]?.text;
    const japanese = person.name_ja ?? profile?.name_ja ?? encyclopedia?.identity.name_ja ?? publicName('name_ja');
    const romaji = profile?.name_romaji ?? encyclopedia?.identity.romaji ?? publicName('name_romaji');
    const aliases = (person.searchable_aliases ?? [])
      .filter(({type, verification_status}) => type === 'VERIFIED_TW_MARKET_NAME' && verification_status === 'VERIFIED_TW_MARKET')
      .map(({name}) => name);
    const studioCount = maker ? person.public_works.filter(({catalog_code: workCode}) =>
      factsFor(workCode)?.maker === maker).length : 0;
    const release = person.public_works.find(({catalog_code}) => catalog_code === code);
    const datedWorks = person.public_works.filter(({date_source, release_date}) =>
      date_source === 'official_release' && release_date)
      .sort((left, right) => left.release_date.localeCompare(right.release_date));
    const earlier = release?.date_source === 'official_release'
      ? datedWorks.findLast(({release_date}) => release_date < release.release_date) : null;
    const later = release?.date_source === 'official_release'
      ? datedWorks.find(({release_date}) => release_date > release.release_date) : null;
    return [{
      name,
      href: person.href,
      japanese: japanese === name ? null : japanese,
      romaji,
      aliases: [...new Set(aliases)].filter((alias) => alias !== name),
      count: person.public_work_count,
      studioCount,
      earlier,
      later,
    }];
  });
}

export async function loadEditorialCovers(performers) {
  const root = resolveProjectRoot();
  const codes = new Set(performers.filter((person) => person.encyclopedia && editorialPanelPerformerEligible(person))
    .flatMap(({public_works}) => public_works.filter(({date_source, release_date}) =>
      date_source === 'official_release' && release_date).map(({catalog_code}) => catalog_code)));
  const covers = await Promise.all([...codes].map(async (code) => {
    try {
      const record = JSON.parse(await readFile(resolve(root, 'data/official-facts-extra', `${code}.json`), 'utf8'));
      const cover = record.facts?.cover?.find(({value, source_grade: grade, verified_at: checkedAt}) =>
        grade === 'A' && checkedAt && /^https:\/\/(?:pics|awsimgsrc)\.dmm\.co\.jp\//iu.test(value));
      return [code, cover?.value];
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return [code, null];
    }
  }));
  return new Map(covers.filter(([, url]) => url));
}

export function performerReleaseSummary(performer, publicProfile, today, officialCovers) {
  if (!editorialPanelPerformerEligible(performer) || !performer.encyclopedia) return null;
  const {filmography, checked_at: checkedAt, status, identity, on_site_codes: onSite, career} = performer.encyclopedia;
  const released = filmography.filter(({date}) => /^\d{4}-\d{2}-\d{2}$/u.test(date) && date <= today)
    .sort((left, right) => right.date.localeCompare(left.date));
  const upcoming = filmography.filter(({date}) => /^\d{4}-\d{2}-\d{2}$/u.test(date) && date > today)
    .sort((left, right) => left.date.localeCompare(right.date));
  const latest = released[0];
  const latestLead = released.find(({kind}) => kind === 'lead');
  const elapsedDays = latestLead ? (Date.parse(today) - Date.parse(latestLead.date)) / 86400000 : null;
  const latestPublicEvent = career.filter(({source_ids: sources, text}) =>
    sources?.length && /公開活動|見面會|活動出演|活動出席/u.test(text))
    .sort((left, right) => right.date.localeCompare(left.date))[0];
  const confirmedCovers = performer.public_works.filter(({catalog_code, release_date, date_source}) =>
    officialCovers.has(catalog_code) && release_date && date_source === 'official_release')
    .map((card) => ({...card, source_cover: officialCovers.get(card.catalog_code)}))
    .sort((left, right) => right.release_date.localeCompare(left.release_date));
  const names = [
    {label: '繁體中文藝名', values: [performer.primary_display_name]},
    {label: '本站資料原有寫法', values: [performer.legacy_display_name]},
    {label: '日文藝名', values: [identity.name_ja]},
    {label: '假名', values: [identity.ruby]},
    {label: '羅馬拼音', values: [identity.romaji]},
    ...(publicProfile?.rows ?? []).filter(({key}) => ['name_tw_market', 'aliases', 'name_change'].includes(key))
      .map(({label, items, variants}) => ({label, values: [...items, ...variants].map(({text}) => text)})),
  ].map(({label, values}) => ({label, values: [...new Set(values.filter(Boolean))]})).filter(({values}) => values.length);
  const kindLabels = new Map([
    ['lead', '個人作品'], ['costar', '共同出演'], ['multi', '多人出演'], ['compilation', '合集收錄'], ['reissue', '重新發行'],
  ]);
  const publicCodes = new Set(onSite);
  const releaseGroups = [...kindLabels].map(([kind, label]) => {
    const works = released.filter((work) => work.kind === kind);
    return {
      label,
      total: works.length,
      linked: works.filter(({code}) => publicCodes.has(code)).length,
      recent: works.slice(0, 5).map(({code, date, maker, series}) => ({
        code, date, maker, series, href: publicCodes.has(code) ? `/works/${code.toLowerCase()}/` : null,
      })),
    };
  }).filter(({total}) => total);
  return {
    latest, latestLead, latestPublicEvent, elapsedDays, upcoming, checkedAt, status,
    confirmedCovers, names, releaseGroups, fullCatalogHref: `${performer.href}works/`,
  };
}
