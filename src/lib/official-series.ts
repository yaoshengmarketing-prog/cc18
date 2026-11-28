export interface OfficialSeriesExample {code: string; url: string; release_date: string; note: string;}
export interface OfficialSeries {
  schema_version: 1;
  stable_series_id: string;
  studio: string;
  official_name: string;
  official_url: string;
  official_entry_count: number;
  entry_count_scope: string;
  list_pages: string[];
  checked_at: string;
  examples: OfficialSeriesExample[];
}

const modules = import.meta.glob<{default: OfficialSeries}>('/data/official-series/*.json', {eager: true});
const records = new Map(Object.values(modules).map(({default: record}) => [record.stable_series_id, record]));

export const officialSeriesFor = (stableSeriesId: string): OfficialSeries | undefined => records.get(stableSeriesId);
