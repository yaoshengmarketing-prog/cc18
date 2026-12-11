import fs from 'node:fs';
import cp from 'node:child_process';
import assert from 'node:assert/strict';
import {buildPublicProfile,choosePrimary} from '../../src/lib/performer-public-profile.mjs';
import {validateSupplement,performerFields} from '../../scripts/data/data-completeness-model.mjs';
const root=process.argv[2],baseline='0704114159749ecdca3ace5f7fdcf0aa74c37706';
const inventory=JSON.parse(fs.readFileSync('C:/Users/User/cc18-ops/briefs/next2-I2-missing-inventory.json','utf8')).filter(e=>e.batch===38),out=[];
for(const row of inventory){const path=`data/performer-profiles-extra/cc18-tv-actor-${row.id}.json`;if(!fs.existsSync(`${root}/${path}`))continue;const record=JSON.parse(fs.readFileSync(`${root}/${path}`));let old={facts:{}};try{old=JSON.parse(cp.execFileSync('git',['show',`${baseline}:${path}`],{cwd:root,encoding:'utf8',stdio:['pipe','pipe','ignore']}));}catch{}
 assert.deepEqual(validateSupplement(record,record.id,performerFields),[],row.id);
 for(const[field,entries]of Object.entries(old.facts))for(const entry of entries)assert.ok(record.facts[field].some(e=>JSON.stringify(e)===JSON.stringify(entry)),`${row.id} retained ${field}`);
 const birth=choosePrimary(record.facts.birth_date)?.primary,profile=buildPublicProfile(record);
 if(birth&&(birth.source_grade==='C'||!/^\d{4}-\d{2}-\d{2}$/.test(String(birth.value))))assert.equal(profile.jsonld.birthDate,'',row.id);
 assert.ok(!profile.hidden,row.id);
 out.push({id:row.id,name:row.name,all_original_source_records_retained:true,supplement_contract:'pass',selected_birth:birth?.value||null,grade:birth?.source_grade||null,jsonld_birthDate:profile.jsonld.birthDate||null});
}
fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b38-final-check.json`,JSON.stringify({baseline,people:out.length,rows:out},null,2)+'\n');console.log(`PASS ${out.length} people: supplement contract, original facts retained, partial/C dates excluded from JSON-LD`);
