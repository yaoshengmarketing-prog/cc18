import {createHash} from 'node:crypto';
import {readdir, readFile} from 'node:fs/promises';
import {excludedIds} from '../src/lib/exclusions.mjs';
import {buildSafeTitleSignals} from './editorial/lib/safe-editorial-payload.mjs';
import {buildPerformerLocalizationMap} from '../src/lib/performer-localization-policy.mjs';
import {validatePerformerIdentity} from '../src/lib/performer-identity.mjs';
import {autoExclusionDecision, jaccard, selectionIssues, selectionStart, shingles} from './editorial/lib/selection-gate.mjs';
import {validateOfficialFacts} from '../src/lib/official-facts-policy.mjs';
import {layoutPilotIds} from '../src/lib/layout-pilot.mjs';
import {batchThreeWorkEligible} from '../src/lib/batch-three-protection.mjs';
import {creditedNameChanges, projectWorkDisplayNames, useApprovedCreditedNames} from '../src/lib/credited-performer-names.mjs';
import {bodyAfterFrontmatter, findSourceDateTypeInferences} from './editorial/lib/source-date-type-inference.mjs';

const root = new URL('../', import.meta.url);
const readJson = async (relative) => JSON.parse(await readFile(new URL(relative, root), 'utf8'));
const taxonomy = await readJson('data/taxonomy.json');
const candidates = await readJson('data/tag-candidates.json');
const registry = await readJson('data/movie-registry.json');
const performerLocalization = await readJson('data/localization/performers-zh-tw.json');
const policy = await readJson('config/review-policy.json');
const titlePolicy = await readJson('config/title-policy.json');
const riskApprovals = await readJson('data/editorial-risk-approvals.json');
const scorecard = await readJson('config/review-scorecard.json');

const knownTagIds = new Set(taxonomy.tags.map(({id}) => id));
const editorialTagIds = new Set(taxonomy.tags.filter(({group}) => group === 'editorial').map(({id}) => id));
const ignoredSourceTags = new Set(taxonomy.ignored_source_tags);
const candidateLabels = new Set(candidates.candidates.map(({label}) => label));
const performersByStableId = buildPerformerLocalizationMap(performerLocalization);

const frontmatter = (markdown) => {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) throw new Error('Review is missing YAML frontmatter');
  return match[1];
};

const scalar = (yaml, key) => {
  const match = yaml.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  const value = match?.[1]?.trim();
  if (value?.startsWith('"') && value.endsWith('"')) {
    try { return JSON.parse(value); } catch { /* Keep the existing fallback for non-JSON YAML scalars. */ }
  }
  return value?.replace(/^['"]|['"]$/g, '');
};

const list = (yaml, key) => {
  const match = yaml.match(new RegExp(`^${key}:\\s*\\r?\\n((?:  - .+(?:\\r?\\n|$))*)`, 'm'));
  return match ? [...match[1].matchAll(/^  - (.+)$/gm)].map((item) => item[1].trim()) : [];
};

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const published = registry.records.filter(({review_status}) => review_status === 'published');
const approvedReviews = [];
const warnings = [];
const blockers = [];
const warn = (id, code, detail = '') => warnings.push({id, code, ...(detail ? {detail} : {})});

for (const record of published) {
  const reviewUrl = new URL(`content/reviews/${record.id}.md`, root);
  const sourceUrl = new URL(`data/source-records/${record.id}.json`, root);
  const sourceText = await readFile(sourceUrl, 'utf8');
  const source = JSON.parse(sourceText);
  const quality = await readJson(`data/review-quality/${record.id}.json`);
  const search = await readJson(`data/search-content/${record.id}.json`);
  const markdown = await readFile(reviewUrl, 'utf8');
  const yaml = frontmatter(markdown);
  const isLayoutPilot = layoutPilotIds.has(record.id);

  if (scalar(yaml, 'id') !== record.id) throw new Error(`${record.id}: frontmatter ID mismatch`);
  if (scalar(yaml, 'sourceTitle') !== source.title) throw new Error(`${record.id}: sourceTitle must exactly match the source record`);

  for (const issue of findSourceDateTypeInferences(bodyAfterFrontmatter(markdown))) {
    blockers.push({id: record.id, code: 'SOURCE_DATE_TYPE_INFERENCE', detail: issue.excerpt});
  }


  const seoTitle = scalar(yaml, 'seoTitle') ?? '';
  const displayTitle = scalar(yaml, 'title') ?? '';
  const socialTitle = scalar(yaml, 'socialTitle') ?? '';
  if (batchThreeWorkEligible(record.id)) {
    const fields = ['title', 'seoTitle', 'socialTitle', 'workTitle', 'displayShortTitle'];
    const relations = source.source_relations?.performers ?? [];
    const changes = creditedNameChanges(relations);
    const display = projectWorkDisplayNames({
      id: record.id,
      ...Object.fromEntries(fields.map((field) => [field, scalar(yaml, field)])),
    }, relations);
    for (const field of fields) {
      if (useApprovedCreditedNames(display[field], changes) !== display[field]) {
        blockers.push({id: record.id, code: 'PERFORMER_PRIMARY_NAME', detail: field});
      }
    }
  }
  const titleSignals = list(yaml, 'titleSignals').map((value) => value.replace(/^['"]|['"]$/g, ''));
  if (!displayTitle.includes(record.id)) warn(record.id, 'display_title_missing_catalog_number');
  if (!seoTitle.includes(record.id)) warn(record.id, 'seo_title_missing_catalog_number');
  if (!socialTitle.includes(record.id)) warn(record.id, 'social_title_missing_catalog_number');
  validatePerformerIdentity({
    catalogCode: record.id,
    registryNames: record.actress ?? [],
    sourceNames: source.actress ?? [],
    relations: source.source_relations?.performers ?? [],
    localizations: performersByStableId,
  });
  const minimumSignals = titlePolicy.validation.display_title_minimum_signals;
  const maximumSignals = titlePolicy.keyword_stack_strategy.maximum_title_signals;
  if (titleSignals.length < minimumSignals || titleSignals.length > maximumSignals) {
    warn(record.id, 'title_signal_count', `expected ${minimumSignals}-${maximumSignals}; received ${titleSignals.length}`);
  }
  const sourceCorpus = [
    source.title, source.description, ...(source.actress ?? []), source.series,
    ...(source.source_tags ?? []), ...buildSafeTitleSignals(source).map(({value}) => value),
  ].filter(Boolean).join('\n');
  for (const signal of titleSignals) {
    if (!sourceCorpus.includes(signal)) warn(record.id, 'untraceable_title_signal', signal);
  }
  const matchedKeywords = titleSignals.filter((keyword) => displayTitle.includes(keyword));
  if (matchedKeywords.length < Math.min(minimumSignals, titleSignals.length)) {
    warn(record.id, 'display_title_source_signal_coverage', `matched ${matchedKeywords.length}/${titleSignals.length}`);
  }
  if (titleSignals.length && !titleSignals.some((keyword) => socialTitle.includes(keyword))) {
    warn(record.id, 'social_title_source_signal_coverage');
  }
  const originalTitleJa = scalar(yaml, 'originalTitleJa');
  const translatedTitleZhTw = scalar(yaml, 'translatedTitleZhTw');
  if (originalTitleJa && originalTitleJa !== source.original_title_ja) throw new Error(`${record.id}: originalTitleJa must match source record`);
  if (isLayoutPilot) {
    const official = await readJson(`data/official-facts/${record.id}.json`);
    if (!translatedTitleZhTw || !official.title_ja?.trim()) {
      throw new Error(`${record.id}: layout pilot requires an editorial translation and an official Japanese title`);
    }
    const workTitle = scalar(yaml, 'workTitle');
    const usesCastlessTitle = official.performers_ja?.length === 0 && seoTitle === workTitle;
    if (!workTitle?.startsWith(`${record.id}｜`) || (!seoTitle.startsWith(`${record.id} `) && !usesCastlessTitle)) {
      throw new Error(`${record.id}: layout pilot requires the catalog number at the start of seoTitle and workTitle`);
    }
  } else {
    if (translatedTitleZhTw && translatedTitleZhTw !== source.translated_title_zh_tw) throw new Error(`${record.id}: translatedTitleZhTw must match source record`);
    if (translatedTitleZhTw && !originalTitleJa) throw new Error(`${record.id}: translatedTitleZhTw requires originalTitleJa`);
  }

  const tagIds = list(yaml, 'canonicalTagIds');
  const reviewEditorialTagIds = list(yaml, 'editorialTagIds');
  if (!tagIds.length) warn(record.id, 'missing_canonical_tags');
  if (tagIds.length > taxonomy.policy.max_visible_tags_per_review) warn(record.id, 'excess_visible_canonical_tags', `${tagIds.length}`);
  for (const id of tagIds) {
    if (!knownTagIds.has(id)) throw new Error(`${record.id}: unknown canonical tag ID ${id}`);
  }
  for (const id of reviewEditorialTagIds) {
    if (!editorialTagIds.has(id)) throw new Error(`${record.id}: ${id} is not an editorial tag`);
  }

  for (const sourceTag of source.source_tags ?? []) {
    const handled = taxonomy.source_tag_map[sourceTag] || ignoredSourceTags.has(sourceTag) || candidateLabels.has(sourceTag);
    if (!handled) warn(record.id, 'unmapped_source_tag', sourceTag);
  }

  if (quality.review_sha256 !== sha256(markdown)) throw new Error(`${record.id}: quality approval is stale; review hash changed`);
  if ((quality.evidence ?? []).length < policy.production.minimum_evidence_items) warn(record.id, 'insufficient_source_evidence', `${quality.evidence?.length ?? 0}`);
  if (!quality.approved_for_publish) throw new Error(`${record.id}: quality record is not approved`);
  if (quality.rewrite_attempts > policy.production.maximum_rewrite_attempts) warn(record.id, 'rewrite_limit_observed', `${quality.rewrite_attempts}`);

  if (search.movie_id !== record.id) throw new Error(`${record.id}: search-content identity mismatch`);
  if (search.source_snapshot_hash !== `sha256:${sha256(sourceText)}`) throw new Error(`${record.id}: search-content source snapshot is stale`);
  if ((search.quick_decision?.thesis ?? '').length < 20) warn(record.id, 'missing_quick_decision');
  if ((search.quick_decision?.presentation ?? []).length < 2) warn(record.id, 'insufficient_presentation_signals');
  if ((search.audience_fit?.for ?? []).length < 2 || (search.audience_fit?.not_for ?? []).length < 2) warn(record.id, 'insufficient_audience_fit');
  if ((search.questions_answered ?? []).length < 3) warn(record.id, 'insufficient_search_intents');
  if (search.sample_windows > 0) {
    if ((search.timeline_summary ?? []).length !== 3) warn(record.id, 'incomplete_timeline_summary', `${search.timeline_summary?.length ?? 0}`);
    const refs = (search.timeline_summary ?? []).flatMap((item) => item.evidence_windows ?? []);
    if (refs.some((index) => !Number.isInteger(index) || index < 0 || index >= search.sample_windows)) throw new Error(`${record.id}: invalid timeline evidence reference`);
  }
  const publishedIds = new Set(published.map(({id}) => id));
  for (const recommendation of search.recommendations ?? []) {
    if (recommendation.movie_id === record.id || !publishedIds.has(recommendation.movie_id)) throw new Error(`${record.id}: invalid recommendation target ${recommendation.movie_id}`);
    if ((recommendation.reason ?? '').length < 20) warn(record.id, 'short_recommendation_reason', recommendation.movie_id);
    if (!(recommendation.shared_signals ?? []).length || !(recommendation.contrast_signals ?? []).length) warn(record.id, 'incomplete_recommendation_signals', recommendation.movie_id);
  }

  const scores = quality.scores ?? {};
  const gate = policy.publication_gate;
  const thresholds = Object.fromEntries(Object.entries({
    overall: gate.minimum_overall,
    source_fidelity: gate.minimum_source_fidelity,
    specificity: gate.minimum_specificity,
    originality: gate.minimum_originality,
    decision_value: gate.minimum_decision_value,
    ...(scores.search_value === undefined ? {} : {search_value: gate.minimum_search_value}),
  }).filter(([, minimum]) => Number.isFinite(minimum)));
  for (const [dimension, minimum] of Object.entries(thresholds)) {
    if (!Number.isFinite(scores[dimension]) || scores[dimension] < minimum) {
      warn(record.id, 'quality_score_below_target', `${dimension}=${scores[dimension] ?? 'missing'}; target=${minimum}`);
    }
  }

  const body = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---/, '');
  if (!isLayoutPilot && scalar(yaml, 'workTitle')) {
    const firstArticleHeading = body.match(/^##\s+(.+)$/m)?.[1]?.trim();
    if (firstArticleHeading !== displayTitle) {
      throw new Error(`${record.id}: first article H2 must match the approved article title`);
    }
  }
  approvedReviews.push({id: record.id, displayTitle, body, markdown, yaml, quality, source,
    publishedAt: scalar(yaml, 'publishedAt'), updatedAt: scalar(yaml, 'modifiedAt') ?? scalar(yaml, 'updatedAt')});
}

approvedReviews.sort((a, b) => (a.publishedAt ?? '').localeCompare(b.publishedAt ?? '') || a.id.localeCompare(b.id));
for (let index = 0; index < approvedReviews.length; index += 1) {
  const review = approvedReviews[index];
  const current = shingles(review.body);
  let highest = 0;
  for (const previous of approvedReviews.slice(Math.max(0, index - 30), index)) {
    if (review.displayTitle === previous.displayTitle) warn(`${review.id}/${previous.id}`, 'duplicate_display_title', review.displayTitle);
    highest = Math.max(highest, jaccard(current, shingles(previous.body)));
  }
  const approval = riskApprovals.approvals.find(({id}) => id === review.id);
  const issues = selectionIssues({body: review.body, publicCopy: review.markdown, quality: review.quality, source: review.source,
    scoreDimensions: Object.keys(scorecard.dimensions), similarity: highest, approvedRisks: approval?.approved_terms ?? [],
    shortBodyReason: scalar(review.yaml, 'shortBodyReason')});
  const explicitSelection = scalar(review.yaml, 'editorialFormat') === 'selection-analysis-v1';
  const datedSelection = [review.publishedAt, review.updatedAt].some((date) => date && date.slice(0, 10) >= selectionStart);
  for (const issue of issues) {
    // The hourly publisher can still emit shorter legacy-format drafts. Its date-only
    // trigger remains a warning until the writer and publisher are proven compliant.
    if (explicitSelection) blockers.push({id: review.id, ...issue});
    else warn(review.id, issue.code, `${issue.detail ?? ''}${datedSelection ? ' (publisher compatibility warning)' : ''}`.trim());
  }
}

const reviewDirectory = new URL('content/reviews/', root);
const reviewFiles = (await readdir(reviewDirectory)).filter((name) => name.endsWith('.md'));
for (const [directory, files] of [
  ['content/reviews/', reviewFiles],
  ['data/search-content/', (await readdir(new URL('data/search-content/', root))).filter((name) => name.endsWith('.json'))],
]) {
  for (const file of files) {
    const path = `${directory}${file}`;
    // Scan decoded JSON so a Unicode escape cannot hide text shown to readers.
    const copy = file.endsWith('.json')
      ? JSON.stringify(await readJson(path))
      : await readFile(new URL(path, root), 'utf8');
    if (copy.includes('題供')) {
      blockers.push({id: file.replace(/\.(?:md|json)$/u, ''), code: 'INTERNAL_TIGONG_COPY', detail: `${directory}${file}`});
    }
  }
}
const searchIndex = JSON.parse(await readFile(new URL('data/search-index-v1.json', root), 'utf8'));
for (const movie of searchIndex.movies ?? []) {
  if (excludedIds().has(movie.card?.catalog_code?.toUpperCase())) blockers.push({id: movie.card.catalog_code, code: 'EXCLUDED_SEARCH_INDEX'});
}
const byCode = (items) => Object.fromEntries([...new Set(items.map(({code}) => code))].sort().map((code) =>
  [code, items.filter((item) => item.code === code).length]));
// Official facts sit beside the review (never inside it) so rewrites cannot overwrite them.
const publishedIds = new Set(published.map(({id}) => id));
for (const file of await readdir(new URL('data/official-facts/', root)).catch(() => [])) {
  if (!file.endsWith('.json')) continue;
  const id = file.replace(/\.json$/u, '');
  if (!publishedIds.has(id)) throw new Error(`${id}: official facts exist for a work that is not published`);
  const facts = validateOfficialFacts(await readJson(`data/official-facts/${file}`), id);
  if (autoExclusionDecision({title: facts.title_ja ?? ''}).excluded) throw new Error(`${id}: official title states a minor or school-age role; do not publish`);
}


let skipOfficialRequirement = new Set();
let resolveStudioKey = () => null;
try {
  const officialMap = await import('./editorial/fetch-official-facts.mjs');
  skipOfficialRequirement = await officialMap.loadSkipIds();
  resolveStudioKey = officialMap.resolveStudioKey;
} catch { /* isolated content fixtures may omit the fetcher */ }
for (const record of published) {
  if (skipOfficialRequirement.has(record.id)) continue;
  const source = await readJson(`data/source-records/${record.id}.json`).catch(() => null);
  if (!resolveStudioKey(record.id, source?.studio)) continue;
  try { await readJson(`data/official-facts/${record.id}.json`); }
  catch { blockers.push({id: record.id, code: 'OFFICIAL_FACTS_MISSING'}); }
}
console.log(`Content ${blockers.length ? 'invalid' : 'valid'}: ${published.length} published review(s), ${reviewFiles.length} total review file(s), ${warnings.length} warning(s), ${blockers.length} blocker(s).`);
console.log(JSON.stringify({event: 'content_validation_summary', warning_counts: byCode(warnings), blocker_counts: byCode(blockers)}));
if (warnings.length) console.warn(JSON.stringify({event: 'content_validation_warnings', counts: byCode(warnings)}));
if (blockers.length) {
  console.error(JSON.stringify({event: 'content_validation_blockers', blockers: blockers.slice(0, 30)}, null, 2));
  process.exitCode = 1;
}
