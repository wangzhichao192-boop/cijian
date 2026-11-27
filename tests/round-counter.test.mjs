import test from 'node:test';
import assert from 'node:assert/strict';
import {roundCounter, resumeReviewRound} from '../public/quiz-round.js';
import {dailyReviewPlan, makeRound, dayKey, senseKey} from '../public/core.js';

const today = '2026-10-26';
const fixture = count => {
  const cards = Array.from({length: count}, (_, index) => {
    const wordId = `V${String(index + 1).padStart(4, '0')}`;
    return {id: `${wordId}-01`, wordId, revision: 1, group: '生活日常', answer: '有', distractors: ['无', '去', '来'], example: 'Il a un livre.'};
  });
  return {cards, words: cards.map(card => ({id: card.wordId, review: {suggestedDate: '2026-10-01'}}))};
};
const quiz = (card, index, extras = {}) => ({
  id: `quiz:${index}`, sessionId: 'today', at: `${today}T02:00:00.000Z`,
  cardId: card.id, wordId: card.wordId, senseId: senseKey(card), revision: 1,
  choice: card.answer, correct: true, ...extras,
});
const assignReading = card => ({
  id: `plan:${card.id}`, sessionId: 'reading-plan', at: `${today}T01:00:00.000Z`,
  type: 'reading-plan', wordId: card.wordId, senseId: senseKey(card),
  articleId: 'r008', action: 'assign', context: card.example, meaning: card.answer,
});

test('daily counter uses the actual allocated question group instead of a fixed shared allowance', () => {
  assert.equal(roundCounter({mode: 'daily', ids: Array(80).fill('card'), index: 27, answers: []}), '今日 28 / 80');
  assert.equal(roundCounter({mode: 'daily', ids: Array(94).fill('card'), index: 0, answers: []}), '今日 01 / 94');
  assert.equal(roundCounter({mode: 'daily', ids: Array(8).fill('card'), index: 2, answers: []}), '今日 03 / 08');
  assert.equal(roundCounter({mode: 'daily', ids: ['remaining'], index: 0, answers: []}), '今日 01 / 01');
});

test('reading reservations reduce the choice allocation to its actual 80 or 94 questions', () => {
  const {cards, words} = fixture(160);
  const original = dailyReviewPlan(cards, {words, today});
  for (const readingCount of [20, 6]) {
    const events = original.items.slice(0, readingCount).map(({card}) => assignReading(card));
    const ids = makeRound(cards, {mode: 'daily', words, events, seed: today});
    assert.equal(ids.length, 100 - readingCount);
    assert.equal(roundCounter({mode: 'daily', ids, index: 0}), `今日 01 / ${100 - readingCount}`);
    assert.ok(events.every(event => !ids.includes(event.senseId)));
    assert.ok(original.overflow.every(({card}) => !ids.includes(card.id)));
  }
});

test('answered question prefixes keep their actual allocation while completion never refills from the waiting pool', () => {
  const {cards, words} = fixture(160);
  const original = dailyReviewPlan(cards, {words, today});
  const reservations = original.items.slice(0, 6).map(({card}) => assignReading(card));
  const initial = makeRound(cards, {mode: 'daily', words, events: reservations, seed: today});
  const byId = new Map(cards.map(card => [card.id, card]));
  const prefix = initial.slice(0, 10);
  const answers = prefix.map((id, index) => quiz(byId.get(id), index, index === 0 ? {correct: false, choice: '__unknown__'} : {}));
  const events = [...reservations, ...answers];
  const pending = makeRound(cards, {mode: 'daily', words, events, seed: today});
  assert.deepEqual(pending, initial.slice(10));
  const round = {mode: 'daily', ids: [...prefix, ...pending], index: 10, answers};
  assert.equal(round.ids.length, 94);
  assert.equal(roundCounter(round), '今日 11 / 94');
  assert.ok(original.overflow.every(({card}) => !round.ids.includes(card.id)));
  const finishedEvents = [...reservations, ...initial.map((id, index) => quiz(byId.get(id), index))];
  assert.deepEqual(makeRound(cards, {mode: 'daily', words, events: finishedEvents, seed: today}), []);
  assert.equal(dailyReviewPlan(cards, {words, events: finishedEvents, today}).items.length, 6);
  assert.equal(dailyReviewPlan(cards, {words, events: finishedEvents, today}).overflow.length, 60);
});

test('a newly opened or synchronized remaining group shows its own actual count without counting reading as quiz answers', () => {
  const {cards, words} = fixture(160);
  const original = dailyReviewPlan(cards, {words, today});
  const events = original.items.slice(0, 20).map(({card}, index) => index < 10
    ? quiz(card, index)
    : {id: `reading:${card.id}`, sessionId: 'reading', at: `${today}T03:00:00.000Z`, type: 'reading-review', wordId: card.wordId, senseId: senseKey(card), articleId: 'r008', context: card.example, meaning: card.answer, outcome: 'understood'});
  const saved = structuredClone(events);
  const remaining = makeRound(cards, {mode: 'daily', words, events, seed: today});
  assert.equal(remaining.length, 80);
  assert.equal(roundCounter({mode: 'daily', ids: remaining, index: 0, answers: []}), '今日 01 / 80');
  assert.deepEqual(events, saved);
});

test('voluntary practice has a question number without any pool-size denominator and remains uncapped', () => {
  const {cards, words} = fixture(260);
  for (const word of words.slice(160)) word.review.suggestedDate = '2026-10-28';
  const originalPlan = dailyReviewPlan(cards, {words, today});
  const events = originalPlan.items.map(({card}, index) => quiz(card, index));
  const plan = dailyReviewPlan(cards, {words, events, today});
  assert.equal(plan.completedCount, 100);
  assert.deepEqual(plan.items, []);
  const free = makeRound(cards, {mode: 'free', words, events, seed: today});
  assert.equal(free.length, 160);
  assert.equal(new Set(free).size, 160);
  assert.equal(roundCounter({mode: 'free', ids: free, index: 27}, plan), '随心练 · 第 28 题');
  assert.equal(roundCounter({mode: 'free', ids: free, index: 100}, plan), '随心练 · 第 101 题');
  assert.equal(roundCounter({mode: 'free', ids: free, index: 159}, plan), '随心练 · 第 160 题');
});

test('targeted practice retains its finite round counter', () => {
  for (const mode of ['mistakes', 'favorites', 'single', 'retry']) {
    assert.equal(roundCounter({mode, ids: Array(12).fill('card'), index: 2}, {limit: 100, completedCount: 50}), '03 / 12');
    assert.equal(roundCounter({mode, ids: ['card'], index: 0}, {limit: 100, completedCount: 50}), '01 / 01');
  }
});

test('today daily and free sessions resume, while an earlier Shanghai day returns to the daily queue', () => {
  assert.equal(resumeReviewRound(null, today), false);
  assert.equal(resumeReviewRound(undefined, today), false);
  for (const mode of ['daily', 'free']) {
    assert.equal(resumeReviewRound({mode, date: today, index: 27, scheduleVersion: 2}, today), true);
    assert.equal(resumeReviewRound({mode, date: '2026-10-25', index: 27, scheduleVersion: 4}, today), false);
    assert.equal(resumeReviewRound({mode, index: 27, scheduleVersion: 4}, today), false);
  }
  const beforeMidnight = dayKey(new Date('2026-10-25T15:59:59.999Z'));
  const afterMidnight = dayKey(new Date('2026-10-25T16:00:00.000Z'));
  const round = {mode: 'free', date: beforeMidnight};
  assert.equal(resumeReviewRound(round, beforeMidnight), true);
  assert.equal(resumeReviewRound(round, afterMidnight), false);
});

test('day-boundary checks preserve explicit targeted sessions and do not mutate stored rounds', () => {
  for (const mode of ['mistakes', 'favorites', 'single', 'retry']) {
    const round = {mode, date: '2026-10-25', sessionId: 'original', ids: ['card'], index: 0, answers: []};
    const original = structuredClone(round);
    assert.equal(resumeReviewRound(round, today), true);
    assert.deepEqual(round, original);
  }
  const free = {mode: 'free', date: today, sessionId: 'original', ids: ['card'], index: 0, answers: []};
  const original = structuredClone(free);
  assert.equal(resumeReviewRound(free, today), true);
  assert.deepEqual(free, original);
});
