import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBackup,mergeBackup,mergeFavoriteOps,validateFavoriteOps,mistakeIds,emptyState} from '../public/core.js';
const data=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)));const c=data.cards[0];
const event={id:'offline:1',sessionId:'offline',cardId:c.id,wordId:c.wordId,at:'2026-10-16T02:00:00Z',choice:c.answer,correct:true};
test('old question answer is retained when current revision changes',()=>{const newer={...c,revision:2,answer:'new answer',distractors:['a','b','c']};const backup=validateBackup({version:1,events:[event],favorites:[]},[newer],data.words,[c]);assert.equal(backup.events[0].answer,c.answer);assert.equal(backup.events[0].correct,true);assert.equal(backup.events[0].revision,1);});
test('favorite removal wins over offline legacy favorite and merge is commutative',()=>{const a={wordId:c.wordId,saved:true,changedAt:'2000-01-01T00:00:00.000Z',operationId:'legacy'};const b={...a,saved:false,changedAt:'2026-10-16T02:00:00.000Z',operationId:'new'};assert.deepEqual(mergeFavoriteOps([a],[b]),[b]);assert.deepEqual(mergeFavoriteOps([b],[a]),[b]);assert.deepEqual(mergeFavoriteOps([b],[b]),[b]);});
test('invalid favorites and future clocks are rejected',()=>{assert.throws(()=>validateFavoriteOps([{wordId:c.wordId,saved:true,changedAt:'2999-01-01',operationId:'future'}],data.words));});
test('two devices merge attempts without duplicating original result',()=>{const one=validateBackup({version:1,events:[event],favorites:[]},data.cards,data.words);const two=validateBackup({version:1,events:[{...event,id:'other:1',sessionId:'other',choice:c.distractors[0],correct:false}],favorites:[]},data.cards,data.words);const state=mergeBackup(mergeBackup(mergeBackup(emptyState(),one),two),one);assert.equal(state.events.length,2);assert.equal(state.events.filter(e=>e.correct).length,1);});
test('one sense being correct never clears a different sense mistake',()=>{const cards=data.cards.filter(c=>c.wordId==='V0117');assert.equal(cards.length,2);const events=cards.map((c,i)=>({...event,id:String(i),cardId:c.id,wordId:c.wordId,correct:i===1}));assert.deepEqual([...mistakeIds(events)],[cards[0].id]);});

test('lookup assistance survives validation and cannot be changed on a repeated ID',()=>{
 const {cards,words}=data;
 const event={id:'hint-test',sessionId:'hint',cardId:cards[0].id,wordId:cards[0].wordId,at:'2026-10-16T12:00:00Z',choice:cards[0].answer,correct:true,lookupUsed:true};
 const checked=validateBackup({version:1,events:[event],favorites:[]},cards,words);
 assert.equal(checked.events[0].lookupUsed,true);
 assert.throws(()=>mergeBackup({...emptyState(),events:checked.events},{events:[{...checked.events[0],lookupUsed:false}],favorites:[]}));
});
