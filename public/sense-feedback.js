import {senseKey} from './core.js?v=20261127-p1';

export function reviewSensesByWord(cards) {
 const byWord=new Map();
 for(const card of cards) {
  if(!byWord.has(card.wordId))byWord.set(card.wordId,new Map());
  const senses=byWord.get(card.wordId),key=senseKey(card);
  if(!senses.has(key))senses.set(key,card);
 }
 return byWord;
}

const normalizeMeaning = text => text.replace(/[\s。，；、：？！…,.!?;:（）()]/g,'');
export function feedbackCard(senses,{senseId,meaning='',context=''}={}) {
 if(!senses?.size)return null;
 if(senseId)return senses.get(senseId)||null;
 const choices=[...senses.values()];
 if(context) {
  const example=choices.filter(card=>card.example===context);
  if(example.length===1)return example[0];
 }
 const gloss=normalizeMeaning(meaning);
 if(gloss) {
  const matches=choices.filter(card=>normalizeMeaning(card.answer)===gloss);
  if(matches.length===1)return matches[0];
  return null;
 }
 return choices.length===1?choices[0]:null;
}
