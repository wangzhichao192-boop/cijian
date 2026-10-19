import fs from 'node:fs';
import {sentences} from '../public/context.js';
const data=JSON.parse(fs.readFileSync('public/data.json','utf8'));
const path='scripts/reading-help.json';
if(fs.existsSync(path))throw Error('Existing curated source: edit reading-help.json in place; do not realign changed text automatically.');
const rows=fs.readFileSync('scripts/reading-translations.tsv','utf8').trim().split('\n').map(x=>x.split('\t'));
const out={};
for(const a of data.articles){out[a.id]=a.paragraphs.map((p,i)=>{const row=rows.find(r=>r[0]===a.id&&Number(r[1])===i);if(!row)throw Error(`Missing paragraph ${a.id}:${i}`);const zh=row[2].split('¦'),ss=sentences(p);if(ss.length!==zh.length)throw Error(`Alignment ${a.id}:${i}: ${ss.length} != ${zh.length}`);return {text:p,sentences:ss.map((s,j)=>({fr:s.text,zh:zh[j]}))};});}
fs.writeFileSync(path,JSON.stringify(out,null,2)+'\n');
console.log('Curated reading translation source created.');
