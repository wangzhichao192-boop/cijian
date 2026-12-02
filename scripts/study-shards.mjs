import {studyShardId, wordHelpShardCount} from '../public/word-help-data.js';
import {isGlossaryWordId} from '../public/core.js';

export function buildStudyShards(studyCatalog, data) {
 const shards = Array.from({length: wordHelpShardCount}, () => ({words: [], cards: [], history: []}));
 const coreWordIds = new Set();
 for (const ev of data.reviewEvents || []) {
  if (ev?.wordId && isGlossaryWordId(ev.wordId)) coreWordIds.add(ev.wordId);
 }

 const coreWords = [], coreCards = [], coreHistory = [];
 const cardWordIds = new Set((studyCatalog.cards || []).map(c => c.wordId));
 const enrollableKeys = [];

 for (const word of studyCatalog.words || []) {
  if (!isGlossaryWordId(word.id) || coreWordIds.has(word.id)) {
   coreWords.push(word);
  }
  if (isGlossaryWordId(word.id)) {
   shards[studyShardId(word.id)].words.push(word);
   if (cardWordIds.has(word.id)) enrollableKeys.push(word.id.slice(6));
  }
 }
 for (const card of studyCatalog.cards || []) {
  if (!isGlossaryWordId(card.wordId) || coreWordIds.has(card.wordId)) {
   coreCards.push(card);
  }
  if (isGlossaryWordId(card.wordId)) {
   shards[studyShardId(card.wordId)].cards.push(card);
  }
 }
 for (const hist of studyCatalog.history || []) {
  if (!isGlossaryWordId(hist.wordId) || coreWordIds.has(hist.wordId)) {
   coreHistory.push(hist);
  }
  if (isGlossaryWordId(hist.wordId)) {
   shards[studyShardId(hist.wordId)].history.push(hist);
  }
 }

 const core = {
  version: 1,
  sharded: true,
  shardCount: wordHelpShardCount,
  totalCatalogWords: (studyCatalog.words || []).length,
  totalCatalogCards: (studyCatalog.cards || []).length,
  words: coreWords,
  cards: coreCards,
  history: coreHistory,
  readingUnits: studyCatalog.readingUnits || {},
  enrollments: studyCatalog.enrollments || {},
 };

 return {core, shards, enrollableKeys: [...new Set(enrollableKeys)].sort()};
}
