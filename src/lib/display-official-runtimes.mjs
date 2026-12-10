export function displayOfficialRuntimes(runtimes, legacyDvdMinutes) {
  const byVersion = new Map();
  for (const {version, minutes} of runtimes) {
    const label = version?.trim() || '官方頁';
    const values = byVersion.get(label) ?? new Set();
    values.add(minutes);
    byVersion.set(label, values);
  }
  if (legacyDvdMinutes && ![...byVersion.keys()].some(label => /DVD/iu.test(label))) {
    byVersion.set('DVD', new Set([legacyDvdMinutes]));
  }
  return [...byVersion].map(([label, values]) =>
    label + ' ' + [...values].map(minutes => minutes + '分').join('／')).join('、');
}
