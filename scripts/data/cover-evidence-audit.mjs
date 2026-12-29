// Read-only, offline evidence-reference metadata audit.
// Run: node scripts/data/cover-evidence-audit.mjs [--details | --self-test]
// Intentionally does not load remote resources, evaluate images, or change records.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export function auditCoverMetadata(index, pilot, verified, facts) {
  const keys=(o)=>Object.keys(o??{});
  const published=new Set(index.entries.filter(x=>x.is_published&&!x.is_demo).map(x=>x.catalog_code));
  const union=[...new Set([...published,...keys(pilot),...keys(verified)])].sort();
  const isUrl=(s)=>typeof s==='string'&&/^https:\/\/[^/\s]+(?:\/|$)/i.test(s);
  const imageCid=(s)=>typeof s==='string'?(/https:\/\/awsimgsrc\.dmm\.co\.jp\/pics_dig\/digital\/video\/([a-z0-9]+)\/\1(?:pl|jp-[1-9]\d*)\.jpg$/i.exec(s)?.[1]?.toLowerCase()??null):null;
  const sourceCid=(s)=>typeof s==='string'&&/^https:\/\/video\.dmm\.co\.jp\//i.test(s)?(/[?&]id=([a-z0-9]+)(?:&|$)/i.exec(s)?.[1]?.toLowerCase()??null):null;
  const rows=[];
  for (const id of union) {
    const old=pilot[id], current=verified[id];
    // Follow getCoverComparison's precedence: legacy owns source/cover;
    // verified owns samples/checked_at when it exists. Never fetch any URL.
    const source=old?old.source:current?.source;
    const cover=old?old.cover:current?.cover;
    const samples=current?current.samples:old?[old.sample]:[];
    const issues=[];
    const record=old&&current?'both':current?'verified_only':old?'pilot_only':'no_record';
    const sourceValid=isUrl(source), coverValid=isUrl(cover), samplesValid=Array.isArray(samples)&&samples.length>0&&samples.every(isUrl);
    if (!sourceValid) issues.push('source_missing_or_invalid');
    if (!coverValid) issues.push('cover_missing_or_invalid');
    if (!samplesValid) issues.push('sample_missing_or_invalid');
    if (samplesValid&&coverValid&&new Set([cover,...samples]).size!==samples.length+1) issues.push('duplicate_image_reference');
    const fallback=!!(old&&current&&!isUrl(current.cover)&&coverValid);
    const metadata=record==='no_record'?'no_record':issues.length?'incomplete':'reference_fields_present';
    let mapping='not_checked_non_fanza';
    if (metadata!=='reference_fields_present') mapping='insufficient_references';
    else {
      const all=[cover,...samples];
      const cids=all.map(imageCid);
      const found=cids.filter(Boolean);
      const direct=sourceCid(source);
      if (direct) mapping=found.length===all.length&&found.every(x=>x===direct)?'direct_source_id_match':'direct_source_id_mismatch';
      else if (found.length) {
        const codes=(Array.isArray(facts[id])?facts[id]:[]).filter(x=>/^FANZA (?:品番|CID)$/iu.test(x.version??'')).map(x=>String(x.code??'').toLowerCase());
        mapping=!codes.length?'mixed_catalog_id_unavailable':found.every(x=>codes.includes(x))&&new Set(found).size===1?'mixed_catalog_id_match':'mixed_catalog_id_mismatch';
      }
    }
    rows.push({id,published:published.has(id),record,metadata,cover_legacy_fallback:fallback,
      source_legacy_fallback:!!(old&&current&&!isUrl(current.source)&&sourceValid),score_recorded:current?.score!=null,mapping,issues});
  }
  const summarize=(rs, key)=>rs.reduce((all,row)=>(all[row[key]]=(all[row[key]]??0)+1,all),{});
  const pub=rows.filter(x=>x.published);
  return {scope:'stored metadata only; not a live image, edition, or eligibility verification',published:pub.length,
    unpublished_record_count:rows.length-pub.length,records:summarize(pub,'record'),metadata:summarize(pub,'metadata'),
    legacy_cover_fallback:pub.filter(x=>x.cover_legacy_fallback).length,legacy_source_fallback:pub.filter(x=>x.source_legacy_fallback).length,
    score_record_exists:pub.filter(x=>x.score_recorded).length,mappings:summarize(pub,'mapping'),rows};
}

const dataRoot = new URL('../../data/', import.meta.url);
async function readData(path, optional = false) {
  try { return JSON.parse(await readFile(new URL(path, dataRoot), 'utf8')); }
  catch (error) { if (optional && error.code === 'ENOENT') return null; throw error; }
}
async function run() {
  const [index, pilot, verified] = await Promise.all([
    readData('movie-master/index.json'), readData('cover-comparison-pilot.json'), readData('cover-comparison-verified.json'),
  ]);
  const ids = [...new Set([...Object.keys(pilot), ...Object.keys(verified)])].filter(id => {
    // Only open the saved product identifier metadata when a mixed record has
    // a DMM reference. Do not open or retrieve the URL itself.
    const old = pilot[id], current = verified[id];
    const refs = [old?.cover ?? current?.cover, ...(current ? (Array.isArray(current.samples) ? current.samples : []) : [old?.sample])];
    return /^[A-Za-z0-9-]+$/.test(id)
      && refs.some(value => typeof value === 'string' && value.includes('awsimgsrc.dmm.co.jp/pics_dig/digital/video/'))
      && !/^https:\/\/video\.dmm\.co\.jp\//i.test(old?.source ?? current?.source ?? '');
  });
  const facts = Object.fromEntries(await Promise.all(ids.map(async id => [
    id, (await readData(`official-facts/${id}.json`, true))?.catalog_codes ?? [],
  ])));
  const {rows, ...summary} = auditCoverMetadata(index, pilot, verified, facts);
  console.log(JSON.stringify(process.argv.includes('--details') ? {...summary, rows} : summary, null, 2));
}
function selfTest() {
  const index = {entries: ['A-1','A-2','A-3','A-4','A-5','A-6','A-7','A-8'].map(catalog_code => ({catalog_code,is_published:true,is_demo:false}))};
  const cdn = cid => `https://awsimgsrc.dmm.co.jp/pics_dig/digital/video/${cid}/${cid}jp-1.jpg`;
  const cover = cid => `https://awsimgsrc.dmm.co.jp/pics_dig/digital/video/${cid}/${cid}pl.jpg`;
  const source = cid => `https://video.dmm.co.jp/av/content/?id=${cid}`;
  const pilot = {
    'A-1':{source:'https://example.org/source',cover:'https://example.org/cover',sample:'https://example.org/sample'},
    'A-2':{source:'https://example.org/source',cover:'https://example.org/cover',sample:'https://example.org/sample'},
    'A-5':{source:'https://example.org/source',cover:'https://example.org/cover',sample:'https://example.org/sample'},
    'A-7':{source:'https://example.org/source',cover:'https://example.org/cover',sample:'https://example.org/sample'},
  };
  const verified = {
    'A-2':{samples:[cdn('test1')],score:80},
    'A-3':{source:source('test2'),cover:cover('test2'),samples:[cdn('test3')]},
    'A-4':{source:source('test2'),cover:cover('test2'),samples:[cdn('test2')]},
    'A-5':{samples:[cdn('test4')]},
    'A-6':{source:'',cover:'',samples:{invalid:true}},
    'A-7':{samples:[cdn('test8')]},
  };
  const facts = {'A-2':[{version:'FANZA 品番',code:'test1'}], 'A-7':[{version:'FANZA CID',code:'test7'}]};
  const result = auditCoverMetadata(index,pilot,verified,facts);
  assert.equal(result.published,8);
  assert.equal(result.legacy_cover_fallback,3);
  assert.equal(result.legacy_source_fallback,3);
  assert.equal(result.score_record_exists,1);
  assert.deepEqual(result.records,{pilot_only:1,both:3,verified_only:3,no_record:1});
  assert.equal(result.rows.find(row=>row.id==='A-1').record,'pilot_only');
  assert.equal(result.rows.find(row=>row.id==='A-2').mapping,'mixed_catalog_id_match');
  assert.equal(result.rows.find(row=>row.id==='A-3').mapping,'direct_source_id_mismatch');
  assert.equal(result.rows.find(row=>row.id==='A-4').mapping,'direct_source_id_match');
  assert.equal(result.rows.find(row=>row.id==='A-5').mapping,'mixed_catalog_id_unavailable');
  assert.equal(result.rows.find(row=>row.id==='A-6').metadata,'incomplete');
  assert.equal(result.rows.find(row=>row.id==='A-7').mapping,'mixed_catalog_id_mismatch');
  assert.equal(result.rows.find(row=>row.id==='A-8').metadata,'no_record');
  console.log('cover evidence metadata self-test passed');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--self-test')) selfTest();
  else await run();
}
