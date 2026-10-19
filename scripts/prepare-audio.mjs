import fs from 'node:fs';
import crypto from 'node:crypto';
import {notes,cats,shop} from '../public/relax.js';
const d=JSON.parse(fs.readFileSync('public/data.json','utf8'));
const tasks=[],seen=new Set();
const id=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,20);
function add(text,voice='female',kind='sentence',items=null){if(seen.has(text))return;seen.add(text);tasks.push({id:id(voice+text),text,voice,kind,...(items?{items}:{})});}
for(const a of d.articles)add(a.paragraphs.join('\n\n'),'female','article');
for(const c of d.cards)add(c.example);
for(const n of notes)add(n[1]);
for(const c of cats)add(c[0],'male');
for(const s of shop)add(s.fr);
const words=[...new Set(d.words.map(w=>w.word))].filter(w=>!seen.has(w));
for(let i=0;i<words.length;i+=25){const items=words.slice(i,i+25);add(items.map(w=>w+'.').join('\n\n'),'female','words',items);}
fs.mkdirSync('work',{recursive:true});fs.writeFileSync('work/audio-plan.json',JSON.stringify(tasks));
console.log(JSON.stringify({requests:tasks.length,characters:tasks.reduce((n,t)=>n+t.text.length,0),wordTitles:words.length,articles:d.articles.length}));
