// Count-only troubleshooting for the existing fail-closed typed-relation gate.
// Neither identifiers, hrefs nor rendered page content are emitted.
export function visibleRelationLinkDiagnostics(actualLinks, expectedRelations) {
  const expectedIds = new Set(expectedRelations.map((relation) => relation.stable_performer_id));
  const actualById = new Map();
  for (const link of actualLinks) {
    const links = actualById.get(link.stablePerformerId) ?? [];
    links.push(link);
    actualById.set(link.stablePerformerId, links);
  }
  const missingIds = new Set();
  const unexpectedIds = new Set([...actualById.keys()].filter((id) => !expectedIds.has(id)));
  const wrongMultiplicityIds = new Set();
  const wrongHrefIds = new Set();
  for (const relation of expectedRelations) {
    const id = relation.stable_performer_id;
    const links = actualById.get(id) ?? [];
    if (links.length === 0) {
      missingIds.add(id);
      continue;
    }
    if (links.length < 2 || links.length > 3) wrongMultiplicityIds.add(id);
    if (links.some((link) => link.href !== relation.href)) wrongHrefIds.add(id);
  }
  return {
    expectedDistinctIds: expectedIds.size,
    actualDistinctIds: actualById.size,
    actualLinks: actualLinks.length,
    missingIds: missingIds.size,
    unexpectedIds: unexpectedIds.size,
    wrongMultiplicityIds: wrongMultiplicityIds.size,
    wrongHrefIds: wrongHrefIds.size,
  };
}
