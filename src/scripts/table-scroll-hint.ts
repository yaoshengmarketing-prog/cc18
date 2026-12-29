const regions = [...document.querySelectorAll<HTMLElement>('.table-scroll, .article-body .work-comparison')]
  .flatMap((region) => {
    const table = region.querySelector('table');
    return table ? [{region, table}] : [];
  });

if (regions.length) {
  const mobile = window.matchMedia('(max-width: 768px)');
  const updateHints = () => {
    for (const {region, table} of regions) {
      const tableWidth = Math.max(table.offsetWidth, table.scrollWidth);
      region.toggleAttribute('data-table-overflow', mobile.matches && tableWidth > region.clientWidth);
    }
  };

  const observer = new ResizeObserver(updateHints);
  for (const {region, table} of regions) {
    observer.observe(region);
    observer.observe(table);
  }
  mobile.addEventListener('change', updateHints);
  updateHints();
}
