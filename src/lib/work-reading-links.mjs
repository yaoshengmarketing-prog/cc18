import {isExcluded} from './exclusions.mjs';

const byDate = (left, right) => left.release_date.localeCompare(right.release_date)
  || left.catalog_code.localeCompare(right.catalog_code, 'en');

export function buildWorkReadingLinks({reviews, aggregateCatalog, performerCatalog, seriesCatalog}) {
  const published = new Set(reviews.map(({data}) => data.id));
  const lists = new Map();
  const add = (id, card) => {
    if (!lists.has(id)) lists.set(id, []);
    lists.get(id).push(card);
  };
  const groups = [
    seriesCatalog.series,
    performerCatalog.performers,
    aggregateCatalog.studios,
  ];
  const nearby = groups.map((family) => {
    const candidates = new Map();
    for (const group of family) {
      const cards = group.public_works.filter((card) => published.has(card.catalog_code) && !isExcluded(card.catalog_code) && card.release_date).sort(byDate);
      for (const [index, card] of cards.entries()) {
        const choices = candidates.get(card.catalog_code) ?? {earlier: [], later: []};
        if (index > 0) choices.earlier.push(cards[index - 1]);
        if (index + 1 < cards.length) choices.later.push(cards[index + 1]);
        candidates.set(card.catalog_code, choices);
      }
    }
    return candidates;
  });

  for (const month of aggregateCatalog.months) {
    const cards = month.public_works.filter((card) => published.has(card.catalog_code) && !isExcluded(card.catalog_code));
    for (const current of cards) {
      const id = current.catalog_code;
      const selected = new Set([id]);
      for (const family of nearby) {
        const choices = family.get(id);
        if (!choices) continue;
        for (const direction of ['earlier', 'later']) {
          const ordered = choices[direction].sort(byDate);
          if (direction === 'earlier') ordered.reverse();
          const match = ordered.find((card) => !selected.has(card.catalog_code));
          if (match && selected.size <= 5) {
            selected.add(match.catalog_code);
            add(id, match);
          }
        }
      }
      for (const card of cards) {
        if (selected.size > 6) break;
        if (selected.has(card.catalog_code)) continue;
        selected.add(card.catalog_code);
        add(id, card);
      }
    }
  }
  return lists;
}
