import {readFileSync} from 'node:fs';
import {localizeWorkMarkdown} from './localize-work-markdown.mjs';

const workFile = /(?:^|[/\\])content[/\\]reviews[/\\]([A-Z0-9-]+)\.mdx?$/iu;

export function remarkLocalizeWorkNames() {
  const cache = new Map();
  const relationsFor = (id) => {
    if (!cache.has(id)) {
      let relations = [];
      try {
        const path = new URL('../../data/source-records/' + id + '.json', import.meta.url);
        relations = JSON.parse(readFileSync(path, 'utf8')).source_relations?.performers ?? [];
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      cache.set(id, relations);
    }
    return cache.get(id);
  };
  return (tree, file) => {
    const match = workFile.exec(file.path ?? '');
    if (match) localizeWorkMarkdown(tree, match[1].toUpperCase(), relationsFor);
  };
}
