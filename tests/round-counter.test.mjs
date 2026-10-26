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

test('daily counter shows completed shared work out of 100, independent of a restored round size or index', () => {
  const plan = {limit: 100, completedCount: 27};
  const oldRound = {mode: 'daily', ids: Array(1262).fill('old'), index: 27, answers: []};
  assert.equal(roundCounter(oldRound, plan), '今日已做 27 / 100');
  assert.equal(roundCounter({...oldRound, index: 0, ids: ['remaining']}, plan), '今日已做 27 / 100');
  assert.equal(roundCounter({...oldRound, index: 27, answers: Array(28).fill({correct: true})}, {limit: 100, completedCount: 28}), '今日已做 28 / 100');
  assert.equal(roundCounter(oldRound, {limit: 100, completedCount: 0}), '今日已做 0 / 100');
  assert.equal(roundCounter(oldRound, {limit: 100, completedCount: 101}), '今日已做 100 / 100');
});

test('daily counter credits reading and wrong answers once per sense without crediting a reservation or report', () => {
  const {cards, words} = fixture(130);
  const events = [
    quiz(cards[0], 0, {correct: false, choice: '__unknown__'}),
    quiz(cards[0], 1),
    {id: 'reading', sessionId: 'reading', at: `${today}T03:00:00.000Z`, type: 'reading-review', wordId: cards[1].wordId, senseId: senseKey(cards[1]), articleId: 'r008', context: cards[1].example, meaning: cards[1].answer, outcome: 'understood'},
    {id: 'plan', sessionId: 'plan', at: `${today}T04:00:00.000Z`, type: 'reading-plan', wordId: cards[2].wordId, senseId: senseKey(cards[2]), articleId: 'r008', action: 'assign', context: cards[2].example, meaning: cards[2].answer},
    {id: 'report', sessionId: 'report', at: `${today}T05:00:00.000Z`, type: 'self-reported-forgot', wordId: cards[3].wordId, senseId: senseKey(cards[3]), context: cards[3].example, meaning: cards[3].answer},
  ];
  const plan = dailyReviewPlan(cards, {words, events, today});
  assert.equal(plan.completedCount, 2);
  assert.equal(plan.remainingLimit, 98);
  assert.equal(roundCounter({mode: 'daily', ids: [], index: 0}, plan), '今日已做 2 / 100');
});

test('voluntary practice has a question number without any pool-size denominator and remains uncapped', () => {
  const {cards, words} = fixture(160);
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
