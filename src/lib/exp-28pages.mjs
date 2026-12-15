import {foldText} from './official-facts-match.mjs';

const datePattern = /^\d{4}-\d{2}-\d{2}$/u;
export const taipeiDate = (date = new Date()) => new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Taipei'}).format(date);

export function preferredReleaseDate(facts) {
  const dates = (facts?.dates ?? []).filter(({value}) => datePattern.test(value));
  return dates.find(({type}) => type === 'official_release')
    ?? dates.find(({type}) => type === 'dvd_release')
    ?? dates.find(({type}) => type === 'distribution_start');
}

export function workExperimentStats(work, published, performers, factsFor, today = taipeiDate()) {
  const ownFacts = factsFor(work.data.id);
  const version = (ownFacts?.runtimes ?? []).some(({version}) => version === '配信版') ? '配信版' : 'DVD';
  const minutesFor = (facts) => facts?.runtimes?.find((item) => item.version === version && Number.isInteger(item.minutes) && item.minutes > 0)?.minutes;
  const minutes = minutesFor(ownFacts);
  const peers = work.data.studio ? published.filter(({data}) => data.studio === work.data.studio && data.id !== work.data.id) : [];
  const runtimes = peers.map(({data}) => minutesFor(factsFor(data.id))).filter((value) => value !== undefined);
  const average = minutes && runtimes.length
    ? {minutes, version, mean: Math.round(10 * runtimes.reduce((sum, value) => sum + value, 0) / runtimes.length) / 10, count: runtimes.length}
    : null;
  const positions = performers.flatMap((person) => {
    const dated = person.timeline.filter(({release_date}) => datePattern.test(release_date ?? '') && release_date <= today);
    const current = dated.find(({catalog_code}) => catalog_code === work.data.id);
    if (!current) return [];
    return [{
      name: person.primary_display_name,
      href: person.href,
      position: dated.filter(({release_date}) => release_date < current.release_date).length + 1,
      tied: dated.filter(({release_date}) => release_date === current.release_date).length > 1,
    }];
  });
  return {average, positions};
}

export function performerExperimentTimeline(performer, factsFor, profileFor, today = taipeiDate(), creditedNames = []) {
  const works = performer.timeline.map((work) => {
    const facts = factsFor(work.catalog_code);
    const verified = facts?.fetch_status !== 'unreadable' && facts?.sources?.length > 0 && facts?.performers_ja?.some((name) =>
      [performer.name_ja, performer.profile?.name_ja, performer.primary_display_name, performer.source_name, ...creditedNames]
        .some((candidate) => candidate && foldText(candidate) === foldText(name)));
    const types = profileFor(work.catalog_code)?.rows?.find(({key}) => key === 'work_types')?.items[0]?.text ?? '';
    const title = facts?.title_ja ?? '';
    const cast = facts?.performers_ja?.length ?? 0;
    const category = types.includes('VR') || /(?:^|[^a-z])VR(?:[^a-z]|$)/iu.test(title) ? 'VR'
      : /精選|總集篇/u.test(types) || /総集編|ベスト盤/u.test(title) ? '合集'
      : cast > 1 ? '共演' : cast === 1 ? '單體' : '類型待補';
    const date = preferredReleaseDate(facts);
    const source = date && facts.sources?.[date.source];
    const creditSource = verified && facts.sources.find(({label}) => /官方作品頁|FANZA 商品頁/u.test(label));
    return {...work, category, officialDate: date?.value, officialLabel: date?.label, source, creditSource, verified};
  }).sort((a, b) => (b.officialDate ?? b.release_date ?? '').localeCompare(a.officialDate ?? a.release_date ?? '') || a.catalog_code.localeCompare(b.catalog_code));
  const latest = works.filter(({officialDate}) => officialDate && officialDate <= today).sort((a,b) => b.officialDate.localeCompare(a.officialDate))[0];
  const upcoming = works.filter(({officialDate}) => officialDate && officialDate > today).sort((a,b) => a.officialDate.localeCompare(b.officialDate));
  return {works, latest, upcoming, externalCount: works.filter(({verified}) => verified).length};
}
