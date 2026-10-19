import fs from 'node:fs';
import crypto from 'node:crypto';
import {notes,cats,shop} from '../public/relax.js';
import {bare} from '../public/context.js';
const d=JSON.parse(fs.readFileSync('public/data.json','utf8'));
const existing=JSON.parse(fs.readFileSync('public/audio-index.json','utf8')).recordings||{};
const reader=JSON.parse(fs.readFileSync('public/reader-data.json','utf8'));
const tasks=[],seen=new Set();
const id=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,20);
function add(text,voice='female',kind='sentence',items=null){if(seen.has(text)||existing[text])return;seen.add(text);tasks.push({id:id(voice+text),text,voice,kind,...(items?{items}:{})});}
for(const a of d.articles)add(a.paragraphs.join('\n\n'),'female','article');
for(const c of d.cards)add(c.example);
for(const n of notes)add(n[1]);
for(const c of cats)add(c[0],'male');
for(const s of shop)add(s.fr);
for(const w of d.words)for(const e of w.examples||[])add(e.fr);
for(const k of Object.values(reader.lexicon))for(const e of k.examples||[])add(e.fr);
const headings=Object.values(reader.lexicon).map(k=>d.words.find(w=>bare(w.word)===bare(k.lemma))?.word||k.lemma);
const words=[...new Set([...d.words.map(w=>w.word),...headings])].filter(w=>!seen.has(w)&&!existing[w]);
for(let i=0;i<words.length;i+=25){const items=words.slice(i,i+25);add(items.map(w=>w+'.').join('\n\n'),'female','words',items);}
fs.mkdirSync('work',{recursive:true});fs.writeFileSync('work/audio-plan.json',JSON.stringify(tasks));
console.log(JSON.stringify({requests:tasks.length,characters:tasks.reduce((n,t)=>n+t.text.length,0),wordTitles:words.length,articles:d.articles.length}));
