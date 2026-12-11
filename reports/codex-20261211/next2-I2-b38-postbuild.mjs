import fs from 'node:fs';
import assert from 'node:assert/strict';
const root=process.argv[2],ids=['53603','53678','53736','53772','53786','53986','53995','54077','54120','54204'],out=[];
const visit=(x,rows)=>{if(Array.isArray(x))x.forEach(v=>visit(v,rows));else if(x&&typeof x==='object'){if(x['@type']==='Person')rows.push(x);for(const value of Object.values(x))if(value&&typeof value==='object')visit(value,rows);}};
for(const id of ids){const html=fs.readFileSync(`${root}/dist/actresses/cc18-tv-actor-${id}/index.html`,'utf8'),people=[];for(const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g))visit(JSON.parse(match[1]),people);assert.equal(people.length,1,id);const dob=people[0].birthDate||null;if(['53678','54204'].includes(id))assert.equal(dob,id==='53678'?'1998-07-28':'1997-10-17');else assert.equal(dob,null,id);out.push({id,person_count:people.length,birthDate:dob});}
fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b38-postbuild.json`,JSON.stringify(out,null,2)+'\n');console.log('PASS: 10 rendered Person schemas; C/partial birthDate omitted; selected official full dates preserved');
