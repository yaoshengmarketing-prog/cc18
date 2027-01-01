import {batchThreeWorkEligible} from './batch-three-protection.mjs';
import {creditedNameChanges, useApprovedCreditedNames} from './credited-performer-names.mjs';
import {excludedWorkIdFromHref as workIdFromHref} from './public-outbound.mjs';

export function localizeWorkMarkdown(tree, code, relationsFor) {
  if (!batchThreeWorkEligible(code)) return;
  const changesFor = (id) => creditedNameChanges(relationsFor(id) ?? []);
  const walk = (node, changes) => {
    if (node.type === 'text') {
      node.value = useApprovedCreditedNames(node.value, changes, {preserveOfficial: true});
      return;
    }
    const target = node.type === 'link' && workIdFromHref(node.url);
    const childChanges = target ? changesFor(target.toUpperCase()) : changes;
    for (const child of node.children ?? []) walk(child, childChanges);
  };
  walk(tree, changesFor(code));
}
