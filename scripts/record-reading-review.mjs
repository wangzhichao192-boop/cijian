import fs from 'node:fs';
import {validateBackup,mergeBackup,emptyState,withStudyCatalog} from '../public/core.js';
const path=process.argv[2];if(!path)throw Error('Provide a verified reading-review JSON payload; never a generated article alone.');
const data=withStudyCatalog(JSON.parse(fs.readFileSync('public/data.json')),JSON.parse(fs.readFileSync('public/study-data.json'))),payload=JSON.parse(fs.readFileSync(path)),source=JSON.parse(fs.readFileSync('scripts/review-source.json'));
const incoming=validateBackup({...payload,version:1,favorites:[]},data.cards,data.words);
for(const e of incoming.events)if(!['reading-review','reading-plan'].includes(e.type)||!data.articles.some(a=>a.id===e.articleId&&e.context&&a.paragraphs.some(p=>p.includes(e.context)))||Date.parse(e.at)>Date.now()+300000)throw Error('Requires a verified reading plan or actual feedback with a real timestamp and article.');
const merged=mergeBackup({...emptyState(),events:source.events},incoming);source.events=merged.events;
fs.writeFileSync('scripts/review-source.json',JSON.stringify(source,null,2)+'\n');
console.log(JSON.stringify({readingEvidence:source.events.length,next:'Rebuild, test and publish with the same learning maintenance. Preserve original event IDs when importing browser readings.'}));
