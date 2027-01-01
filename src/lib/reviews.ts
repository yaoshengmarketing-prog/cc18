import type {CollectionEntry} from 'astro:content';
import {buildTagChannels, editorialTagItems, tagItems, type TagItem} from './taxonomy';
import {workPath} from './work-url.mjs';
import {sourceRecordFor} from './source-records';
import {creditedNameChanges, projectWorkDisplayNames, useApprovedCreditedNames} from './credited-performer-names.mjs';

export type Review = CollectionEntry<'reviews'>;
const workRelations = (id: string) => sourceRecordFor(id)?.source_relations?.performers ?? [];
export const publicReviewData = (data: Review['data']): Review['data'] =>
  projectWorkDisplayNames(data, workRelations(data.id));
export const publicWorkCopy = (id: string, text: string, options?: Parameters<typeof useApprovedCreditedNames>[2]) =>
  useApprovedCreditedNames(text, creditedNameChanges(workRelations(id)), options);

export const byNewest = (a: Review, b: Review) =>
  b.data.releaseDate.getTime() - a.data.releaseDate.getTime();

// Retain the established API name for Markdown-driven cards while delegating
// the public URL contract to the shared work URL helper.
export const reviewHref = (review: Review) => workPath(review.data.id);

export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('zh-TW', {year: 'numeric', month: '2-digit', day: '2-digit'}).format(date);

export const isNewRelease = (review: Review, now = new Date()) => {
  const age = now.getTime() - review.data.releaseDate.getTime();
  return age >= 0 && age <= 7 * 24 * 60 * 60 * 1000;
};

export const visibleTags = (review: Review, now = new Date()): TagItem[] => {
  const channels = buildTagChannels(review.data);
  const items = tagItems(channels.canonicalTagIds);
  if (isNewRelease(review, now)) {
    items.unshift({label: '新片', href: '/latest/', kind: 'freshness'});
  }
  return items.slice(0, 8);
};

export const reviewTagIds = (review: Review) => {
  const channels = buildTagChannels(review.data);
  return [...new Set([...channels.canonicalTagIds, ...channels.editorialTagIds])];
};

export const reviewEditorialTags = (review: Review): TagItem[] => editorialTagItems(buildTagChannels(review.data).editorialTagIds);
