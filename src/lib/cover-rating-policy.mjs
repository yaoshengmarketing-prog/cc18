export const coverScoreWeights = Object.freeze({
  facial_features: 30,
  face_shape: 20,
  skin: 20,
  makeup: 15,
  body_lines: 15,
});

const tags = new Set(['臉修尖', '膚色修白', '磨皮過重', '睫毛落差大', '腰線修窄']);
const offTopic = /衣服|服裝|穿搭|外搭|衣著|配件|髮型|髮色|秀髮|妝髮|瀏海|打光|燈光|光線|色調|濾鏡|造型|光影|棚光|冷光|暖光|背景|布景|道具/u;
const disclaimer = /依據樣品圖比對|僅供參考|未觀看正片|不代表實際/u;
const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;

function httpsUrl(value) {
  const url = nonempty(value) ? URL.parse(value) : null;
  return url?.protocol === 'https:' && !url.username && !url.password && !url.hash ? url : null;
}

export function validateCoverRating(entry, facts) {
  const fail = (reason) => {
    throw Object.assign(new Error(`${facts.id}: cover_comparison ${reason}`), {code: 'INVALID_COVER_RATING'});
  };
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) fail('must be an object');
  const {source, source_label, version, cover, samples, scores, score, conclusion, checked_at,
    tags: reasons, performer, adults, verified_non_explicit, verified_same_version} = entry;
  const product = httpsUrl(source);
  if (!product || !facts.sources.some(({url, label}) => url === source && label === source_label) ||
      facts.fetch_status === 'unreadable' || !nonempty(version) || verified_same_version !== true) {
    fail('requires a verified official source and exact product version');
  }
  if (verified_non_explicit !== true || !Array.isArray(samples) || samples.length < 2 || samples.length > 3) {
    fail('requires a non-explicit cover and 2–3 verified non-explicit stills');
  }
  const images = [cover, ...samples].map(httpsUrl);
  if (images.some((url) => !url) || new Set(images.map((url) => url.origin + url.pathname)).size !== images.length) {
    fail('requires distinct HTTPS images');
  }
  // FANZA versions can additionally be bound to the exact CID in each image path.
  if (product.hostname === 'video.dmm.co.jp') {
    const cid = product.searchParams.get('id');
    const [coverUrl, ...stills] = images;
    const inVersion = (url) => ['awsimgsrc.dmm.co.jp', 'pics.dmm.co.jp'].includes(url.hostname)
      && url.pathname.startsWith(`/pics_dig/digital/video/${cid}/`);
    if (!/^[a-z0-9_]+$/iu.test(cid ?? '') || !version.includes(cid) || !images.every(inVersion) ||
        coverUrl.pathname.split('/').at(-1) !== `${cid}pl.jpg` ||
        stills.some((url) => !new RegExp(`^${cid}(?:jp|js)-[1-9][0-9]*\\.jpg$`, 'u').test(url.pathname.split('/').at(-1)))) {
      fail('FANZA images must match the official product CID and image roles');
    }
    if (new Set(stills.map((url) => url.pathname.match(/-([0-9]+)\.jpg$/u)[1])).size !== stills.length) {
      fail('FANZA stills must have different image numbers');
    }
  }
  const names = new Set(facts.performers_ja);
  if (!names.has(performer) || !Array.isArray(adults) || adults.length !== names.size ||
      new Set(adults.map((adult) => adult?.name)).size !== names.size ||
      adults.some((adult) => !names.has(adult?.name) || !httpsUrl(adult.source) ||
        adult.confirmed_at_release !== true || !nonempty(adult.evidence))) {
    fail('requires a named subject and sourced adult confirmation for every credited performer');
  }
  const date = Date.parse(checked_at + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(checked_at ?? '') || !Number.isFinite(date) ||
      new Date(date).toISOString().slice(0, 10) !== checked_at) fail('requires a valid checked_at date');
  if (!scores || Object.keys(scores).length !== Object.keys(coverScoreWeights).length ||
      Object.entries(coverScoreWeights).some(([key, max]) => !Number.isInteger(scores[key]) || scores[key] < 0 || scores[key] > max) ||
      score !== Object.values(scores).reduce((sum, value) => sum + value, 0)) {
    fail('requires five scores within 30/20/20/15/15 and their exact total');
  }
  if (!nonempty(conclusion) || offTopic.test(conclusion) || disclaimer.test(conclusion)) {
    fail('conclusion must describe visible face or body differences');
  }
  if (!Array.isArray(reasons) || new Set(reasons).size !== reasons.length || reasons.some((tag) => !tags.has(tag))) {
    fail('tags must be unique approved face/body tags');
  }
  return entry;
}
