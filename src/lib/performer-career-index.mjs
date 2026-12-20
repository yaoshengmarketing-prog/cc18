import coverComparisons from '../../data/cover-comparison-pilot.json' with {type:'json'};
import {isExcluded} from './exclusions.mjs';

const typeLabel = {lead: '個人作品', costar: '共同出演', multi: '多人出演', compilation: '合集', reissue: '再版', standalone: '單體作品'};
const day = /^\d{4}-\d{2}-\d{2}$/u;

export function performerCareerIndex(performer, releases, today) {
  const cards = new Map(performer.public_works.map((card) => [card.catalog_code, card]));
  const credited = new Map((performer.encyclopedia?.filmography ?? []).filter(({code}) => !isExcluded(code))
    .map((work) => [work.code, work]));
  const entries = new Set([...credited.keys(), ...cards.keys()]);
  const works = [...entries].map((code) => {
    const card = cards.get(code);
    const release = releases.get(code);
    const record = credited.get(code);
    const comparison = coverComparisons[code];
    const kind = release?.compilation ? 'compilation' : release?.reissue ? 'reissue'
      : record?.kind ?? (release?.standalone ? (release.performerIds.length === 1 ? 'lead' : 'standalone') : null);
    return {
      code, href: card?.href, title: record?.title_ja === null ? null : card?.title ?? record?.title_ja, kind,
      label: typeLabel[kind] ?? null,
      date: record?.date ?? release?.releaseDate ?? (card?.date_source === 'official_release' ? card.release_date : null),
      maker: record?.maker ?? release?.maker,
      cover: comparison?.cover ?? release?.cover,
      source: comparison?.source ?? release?.primarySource,
    };
  }).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.code.localeCompare(b.code));
  const released = works.filter(({date}) => day.test(date ?? '') && date <= today);
  const officialCovers = released.filter(({cover, href, source}) => cover && href && source);
  return {
    works: performer.encyclopedia ? works.filter(({href}) => href) : works, officialCovers, latest: released[0],
    latestSolo: released.find(({kind}) => kind === 'lead'),
    latestCompilation: released.find(({kind}) => kind === 'compilation'),
    upcoming: works.findLast(({date}) => day.test(date ?? '') && date > today),
  };
}
