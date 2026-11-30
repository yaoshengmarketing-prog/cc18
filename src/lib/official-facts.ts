export interface OfficialSource {label: string; url: string; checked_at: string;}
export interface OfficialFacts {
  schema_version: 1;
  id: string;
  checked_at: string;
  title_ja: string | null;
  withheld_fields?: Array<'title_ja' | 'performers_ja' | 'dates' | 'runtimes' | 'director' | 'series'>;
  maker?: string | null;
  performers_ja: string[];
  performers_status?: 'listed' | 'unlisted' | 'pending';
  dates: Array<{type: 'dvd_release' | 'distribution_start' | 'official_release'; label: string; value: string; source: number}>;
  runtimes: Array<{version: string; minutes: number; source: number}>;
  director: string | null;
  director_status: 'listed' | 'unlisted' | 'pending';
  series: string | null;
  series_status: 'listed' | 'unlisted' | 'pending';
  catalog_codes: Array<{version: string; code: string}>;
  sources: OfficialSource[];
  pending: string[];
  fetch_status?: 'read' | 'unreadable';
  unreadable_reason?: string;
}

const modules = import.meta.glob<{default: OfficialFacts}>('/data/official-facts/*.json', {eager: true});
const records = new Map(Object.values(modules).map(({default: record}) => [record.id, record]));

export const officialFactsFor = (id: string): OfficialFacts | undefined => records.get(id);

