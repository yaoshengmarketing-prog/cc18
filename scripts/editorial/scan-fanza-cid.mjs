#!/usr/bin/env node
// 查不到的 FANZA 作品：用台灣 IP 的公開 GraphQL 掃常見 CID 前綴（1–2100 與 h_1–h_2100），不花日本 IP 額度。
// 用法：node scripts/editorial/scan-fanza-cid.mjs ABC-123 [DEF-45 ...]
// 只有 makerContentId 與站內番號完全一致才算命中；命中後再用 fanza-cid-candidates.mjs 的 VENDORS_BY_LABEL 補上前綴。
const QUERY = 'query($id:ID!){ppvContent(id:$id){id makerContentId title makerReleasedAt deliveryStartDate duration}}';

async function probe(cid) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch('https://api.video.dmm.co.jp/graphql', {
        method: 'POST',
        headers: {'content-type': 'application/json', 'user-agent': 'Mozilla/5.0'},
        body: JSON.stringify({query: QUERY, variables: {id: cid}}),
      });
      if (response.status !== 200) {
        await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
        continue;
      }
      return (await response.json())?.data?.ppvContent ?? null;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  return null;
}

for (const id of process.argv.slice(2).map((value) => value.toUpperCase())) {
  const [label, number] = id.toLowerCase().split('-');
  const numbers = [...new Set([number.padStart(5, '0'), number])];
  const prefixes = [''];
  for (let i = 1; i <= 2100; i += 1) prefixes.push(String(i), `h_${i}`);
  const candidates = prefixes.flatMap((prefix) => numbers.map((value) => `${prefix}${label}${value}`));
  let index = 0;
  let found = null;
  const worker = async () => {
    while (!found && index < candidates.length) {
      const cid = candidates[index++];
      const product = await probe(cid);
      if (product && String(product.makerContentId || '').toUpperCase() === id) found = {cid, product};
    }
  };
  await Promise.all(Array.from({length: 12}, worker));
  console.log(found ? `${id} HIT ${found.cid}` : `${id} none`);
}