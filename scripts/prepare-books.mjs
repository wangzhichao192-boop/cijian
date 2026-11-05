// Authored bilingual book source; knowledge preparation never records learning.
import fs from 'node:fs';
import {sentences} from '../public/context.js';
const books=JSON.parse(fs.readFileSync('scripts/books-source.json'));
const help=JSON.parse(fs.readFileSync('scripts/reading-help.json')),answers=JSON.parse(fs.readFileSync('scripts/reading-answers.json')),notes=JSON.parse(fs.readFileSync('scripts/sentence-notes.json'));
for(const book of books)for(const c of book.chapters){
 const paragraphs=c.paragraphs.map(p=>p.map(s=>s.fr).join(' '));
 for(const p of c.paragraphs){const body=p.map(s=>s.fr).join(' ');if(JSON.stringify(sentences(body).map(s=>s.text))!==JSON.stringify(p.map(s=>s.fr)))throw Error('Review sentence boundaries '+c.id);}
 help[c.id]=c.paragraphs.map((p,i)=>({text:paragraphs[i],sentences:p.map(({fr,zh})=>({fr,zh}))}));
 answers[c.id]={paragraphs,questions:c.questions,answers:c.answers};
 for(const p of c.paragraphs)for(const s of p){if(!s.zh||!s.note)throw Error('Missing help '+s.fr);notes[s.fr]=[s.note];}
}
for(const [path,value]of [['scripts/reading-help.json',help],['scripts/reading-answers.json',answers],['scripts/sentence-notes.json',notes]])fs.writeFileSync(path,JSON.stringify(value,null,2));
console.log('Prepared '+books.reduce((n,b)=>n+b.chapters.length,0)+' book chapters with reviewed sentence help.');
