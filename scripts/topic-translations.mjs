import fs from 'node:fs';
import {sentences} from '../public/context.js';

// Topic knowledge supplies translations without creating study/review records.
export function loadTopicTranslations(root=new URL('../',import.meta.url)){
 const read=name=>JSON.parse(fs.readFileSync(new URL(name,root),'utf8'));
 const translations={},topicReadings=read('scripts/topic-reading-help.json');
 const add=(fr,zh)=>{if(typeof fr!=='string'||!fr.trim()||typeof zh!=='string'||!zh.trim())throw Error('Missing topic translation: '+fr);translations[fr]??=zh;};
 const paired=value=>{if(Array.isArray(value))value.forEach(paired);else if(value&&typeof value==='object'){if(typeof value.fr==='string'&&typeof value.zh==='string')add(value.fr,value.zh);Object.values(value).forEach(paired);}};
 for(const name of ['body-parts','kitchen'])paired(read('public/topics/'+name+'.json'));
 const kitchen=read('public/topics/kitchen.json');let sentenceCount=0;
 for(const story of kitchen.readings){
  add(story.title,story.titleZh);
  const paragraphs=topicReadings['topic-kitchen-'+story.id];
  if(!paragraphs||paragraphs.length!==story.paragraphs.length)throw Error('Missing topic sentence help: '+story.id);
  story.paragraphs.forEach((fr,i)=>{
   const p=paragraphs[i],parsed=sentences(fr);
   if(p.text!==fr||parsed.length!==p.sentences.length||parsed.some((s,j)=>s.text!==p.sentences[j].fr))throw Error('Topic body changed; review sentence translations: '+story.id+':'+i);
   add(fr,story.translations[i]);
   for(const row of p.sentences){add(row.fr,row.zh);sentenceCount++;}
  });
 }
 return {translations,topicReadings,coverage:{topicTranslations:Object.keys(translations).length,topicSentenceTranslations:sentenceCount}};
}
