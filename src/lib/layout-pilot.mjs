import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {resolveProjectRoot} from './project-root.mjs';

export const layoutPilot = JSON.parse(readFileSync(
  resolve(resolveProjectRoot(), 'data/experiments/layout-pilot-20261210.json'), 'utf8',
));
export const layoutPilotIds = new Set(layoutPilot.ids);
