import data from '../../data/display-overrides.json';

export interface DisplayOverride {h1?: string; heading?: string; source_title?: string; source_description?: string; official_release?: string; reason?: string; decided_at?: string;}

const works = (data as {works: Record<string, DisplayOverride>}).works ?? {};

// Frozen display fields: what the work page and site search show instead of the raw source text.
export const displayOverrideFor = (id: string): DisplayOverride | undefined => works[id];
