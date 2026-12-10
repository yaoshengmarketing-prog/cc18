export function indexableCrossLinks(from, candidates) {
  return [...new Map(candidates
    .filter(target => target?.index_decision === 'INDEX_READY' && target.href && target.href !== from)
    .map(target => [target.href, target])).values()];
}
