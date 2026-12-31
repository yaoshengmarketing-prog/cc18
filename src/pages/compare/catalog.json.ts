import {loadPublicReleaseData, workComparisonRecord} from '../../lib/public-release-data.mjs';

export const prerender = true;

export async function GET() {
  const records = await loadPublicReleaseData();
  return new Response(JSON.stringify([...records.values()].map(workComparisonRecord)), {
    headers: {'content-type': 'application/json; charset=utf-8'},
  });
}
