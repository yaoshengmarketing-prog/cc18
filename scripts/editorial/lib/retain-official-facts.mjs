import {randomUUID} from 'node:crypto';
import {linkSync, mkdirSync, readFileSync, unlinkSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';

export function createOrReadOfficialFacts(path, incoming) {
  try {
    return {facts: JSON.parse(readFileSync(path, 'utf8')), created: false};
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  mkdirSync(dirname(path), {recursive: true});
  const temporary = `${path}.${randomUUID()}.tmp`;
  writeFileSync(temporary, JSON.stringify(incoming, null, 2) + '\n', {encoding: 'utf8', flag: 'wx'});
  try {
    // Publish a complete file in one operation without replacing an existing path.
    linkSync(temporary, path);
    return {facts: incoming, created: true};
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return {facts: JSON.parse(readFileSync(path, 'utf8')), created: false};
  } finally {
    unlinkSync(temporary);
  }
}
