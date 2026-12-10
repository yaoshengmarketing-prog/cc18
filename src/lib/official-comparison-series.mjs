export function sharesOfficialSeries(current, candidate) {
  return Boolean(current?.series_status === 'listed'
    && candidate?.series_status === 'listed'
    && current.series?.trim()
    && current.series.trim() === candidate.series?.trim()
    && current.maker?.trim()
    && current.maker.trim() === candidate.maker?.trim());
}
