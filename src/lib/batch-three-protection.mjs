import experiment from '../../data/experiments/exp-28pages-20261213.json' with {type: 'json'};
import layoutPilot from '../../data/experiments/layout-pilot-20261210.json' with {type: 'json'};
import {controlWorkIds} from './control-group.mjs';
import {isExcluded} from './exclusions.mjs';

const workHref = (code) => `/works/${code.toLowerCase()}/`;
const actressHref = (segment) => `/actresses/${segment}/`;
export const protectedEditorialPaths = new Set([
  ...['WAAA-699', 'CEAD-763', 'ORECS-725', 'TKG-003', 'TKG-004'].map(workHref),
  ...[...controlWorkIds].map(workHref),
  ...Object.keys(experiment.workTitles).map(workHref),
  ...experiment.actresses.map(actressHref),
  ...Object.keys(experiment.controls),
  actressHref('cc18-tv-actor-29025'),
]);
export const batchThreeProtectedPaths = new Set([...protectedEditorialPaths, ...layoutPilot.ids.map(workHref)]);
export const batchThreeWorkEligible = (code) => !isExcluded(code) && !batchThreeProtectedPaths.has(workHref(code));
