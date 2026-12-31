for (const panel of document.querySelectorAll('[data-career-index]')) {
  const form = panel.querySelector('form');
  if (!form.elements.length) continue;
  const rows = [...panel.querySelectorAll('ol > li')];
  const status = panel.querySelector('[data-career-status]');
  form.hidden = false;
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('change', () => {
    const active = [...new FormData(form)].filter(([, value]) => value);
    for (const row of rows) row.hidden = active.some(([key, value]) => row.dataset[key] !== value);
    status.textContent = `符合 ${rows.filter((row) => !row.hidden).length} 筆作品。`;
  });
}

for (const panel of document.querySelectorAll('[data-combined-filters]')) {
  const form = panel.querySelector('[data-work-filters]');
  const input = panel.querySelector('[data-work-search]');
  const groups = [...panel.querySelectorAll('details[data-year]')].map((details) => ({
    details, rows: [...details.querySelectorAll('ol > li')],
  }));
  const filter = () => {
    const query = input.value.trim().toLowerCase();
    const active = [...new FormData(form)].filter(([, value]) => value);
    const filtering = Boolean(query || active.length);
    for (const {details, rows} of groups) {
      for (const row of rows) {
        row.hidden = !row.textContent.toLowerCase().includes(query)
          || active.some(([key, value]) => row.dataset[key === 'year' ? 'yearValue' : key] !== value);
      }
      details.hidden = rows.every((row) => row.hidden);
      if (filtering && !details.hidden) details.open = true;
    }
  };
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('change', filter);
  input.addEventListener('input', filter);
}
