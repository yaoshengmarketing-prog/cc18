import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {resolveProjectRoot} from './project-root.mjs';

const groups = JSON.parse(readFileSync(resolve(resolveProjectRoot(), 'docs/upgrade-2026-11-29/groups.json'), 'utf8'));

const pickIds = (value) => {
  const list = Array.isArray(value) ? value : value?.ids ?? value?.works ?? [];
  return new Set(list.map((item) => (typeof item === 'string' ? item : item.id ?? item.ID)).filter(Boolean));
};

export const controlWorkIds = pickIds(groups.control);
export const isControlWork = (id) => typeof id === 'string' && controlWorkIds.has(id);
