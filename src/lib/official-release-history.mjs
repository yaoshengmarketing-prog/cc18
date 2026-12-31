const fold = (value) => String(value ?? '').normalize('NFKC').replace(/\s+/gu, ' ').trim();
const validSource = (source) => /^https:\/\//u.test(source ?? '');

export function retainOfficialReleaseHistory(previous, next) {
  if (!previous || previous.id !== next.id) return next;
  const history = [...(previous.release_history ?? [])];
  const add = (label, detail, source) => {
    if (!validSource(source) || !/^\d{4}-\d{2}-\d{2}$/u.test(next.checked_at)
      || next.checked_at < previous.checked_at
      || history.some((row) => row.observed === next.checked_at && row.label === label && row.detail === detail && row.source === source)) return;
    history.push({observed: next.checked_at, label, detail, source});
  };
  if (previous.fetch_status !== 'unreadable' && next.fetch_status !== 'unreadable') {
    for (const [field, identity, value] of [['dates', 'type', 'value'], ['runtimes', 'version', 'minutes']]) {
      for (const row of next[field]) {
        const source = next.sources[row.source]?.url;
        const earlier = previous[field].find((entry) => entry[identity] === row[identity]
          && previous.sources[entry.source]?.url === source);
        if (earlier && earlier[value] !== row[value]) {
          add(field === 'dates' ? '發行日期異動' : '版本片長異動',
            `${row.label ?? row.version}　${earlier[value]} → ${row[value]}${field === 'runtimes' ? ' 分鐘' : ''}`, source);
        } else if (field === 'dates' && row.type === 'distribution_start' && previous.sources.length
          && !previous.dates.some(({type}) => type === row.type)) {
          add('新增官方配信資料', `${row.label}　${row.value}`, source);
        }
      }
    }
    const firstSource = next.sources[0]?.url;
    if (firstSource === previous.sources[0]?.url) {
      for (const [field, label] of [['title_ja', '公開商品名稱異動'], ['series', '官方系列名稱異動']]) {
        if (fold(previous[field]) && fold(next[field]) && fold(previous[field]) !== fold(next[field])) {
          add(label, `${previous[field]} → ${next[field]}`, firstSource);
        }
      }
      if (previous.performers_ja.every((name) => next.performers_ja.some((item) => fold(item) === fold(name)))) {
        const added = next.performers_ja.filter((name) => !previous.performers_ja.some((item) => fold(item) === fold(name)));
        if (added.length) add('官方演員名單補充', added.join('、'), firstSource);
      }
    }
  }
  return history.length ? {...next, release_history: history} : next;
}
