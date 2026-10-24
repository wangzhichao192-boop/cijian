import test from 'node:test';
import assert from 'node:assert/strict';
import {DAILY_REVIEW_LIMIT, dailyReviewPlan, reviewQueue, makeRound, senseKey} from '../public/core.js';

const today = '2026-10-24';
const at = (day, time = '02:00:00') => `${day}T${time}.000Z`;
function fixture(count, due = '2026-10-01') {
  const cards = Array.from({length: count}, (_, i) => {
    const wordId = `V${String(i + 1).padStart(4, '0')}`;
    return {id: `${wordId}-01`, wordId, revision: 1, group: '生活日常', answer: '有', distractors: ['无', '去', '来'], example: 'Il a un livre.'};
  });
  const words = cards.map(card => ({id: card.wordId, review: {suggestedDate: due}}));
  return {cards, words};
}
const quiz = (card, day = today, extras = {}) => ({
  id: `quiz:${card.id}:${day}`, sessionId: `session:${day}`, at: at(day),
  cardId: card.id, wordId: card.wordId, revision: card.revision || 1,
  senseId: senseKey(card), correct: true, choice: card.answer, ...extras,
});
const reading = (card, extras = {}) => ({
  id: `reading:${senseKey(card)}`, sessionId: 'reading-session', at: at(today, '03:00:00'),
  wordId: card.wordId, senseId: senseKey(card), type: 'reading-review',
  articleId: 'r008', context: card.example, meaning: card.answer, outcome: 'understood', ...extras,
});
const assignment = (card, action = 'assign', extras = {}) => ({
  ...reading(card), id: `plan:${senseKey(card)}:${action}`, type: 'reading-plan',
  outcome: undefined, action, ...extras,
});
const ids = rows => rows.map(row => row.card.id);

test('reading and choices share 100 senses, with excess candidates waiting separately', () => {
  const {cards, words} = fixture(160);
  const plan = dailyReviewPlan(cards, {words, today});
  assert.equal(DAILY_REVIEW_LIMIT, 100);
  assert.equal(plan.limit, 100);
  assert.equal(plan.completedCount, 0);
  assert.equal(plan.remainingLimit, 100);
  assert.equal(plan.items.length, 100);
  assert.equal(plan.overflow.length, 60);
  assert.equal(new Set([...plan.items, ...plan.overflow].map(row => senseKey(row.card))).size, 160);
  assert.deepEqual(ids(reviewQueue(cards, {words, today})), ids(plan.items));
});

test('finishing today shrinks the original cohort and never refills it on recalculation', () => {
  const {cards, words} = fixture(160);
  const start = dailyReviewPlan(cards, {words, today});
  const completed = start.items.slice(0, 20).map(row => quiz(row.card));
  const after = dailyReviewPlan(cards, {words, events: completed, today});
  assert.equal(after.completedCount, 20);
  assert.equal(after.remainingLimit, 80);
  assert.deepEqual(ids(after.items), ids(start.items.slice(20)));
  assert.ok(after.items.every(row => !start.overflow.some(waiting => senseKey(waiting.card) === senseKey(row.card))));
  assert.deepEqual(dailyReviewPlan(cards, {words, events: completed, today}), after);
  const allDone = start.items.map(row => quiz(row.card));
  assert.deepEqual(dailyReviewPlan(cards, {words, events: allDone, today}).items, []);
  assert.equal(dailyReviewPlan(cards, {words, events: allDone, today}).overflow.length, 60);
});

test('reading assignments reserve the same slots and cancellation only changes the delivery mode', () => {
  const {cards, words} = fixture(120);
  const start = dailyReviewPlan(cards, {words, today});
  const chosen = start.items.slice(0, 6).map(row => row.card);
  const events = chosen.map(card => assignment(card));
  const assigned = dailyReviewPlan(cards, {words, events, today});
  assert.equal(assigned.completedCount, 0);
  assert.deepEqual(ids(assigned.items), ids(start.items));
  assert.equal(reviewQueue(cards, {words, events, today}).length, 94);
  assert.equal(reviewQueue(cards, {words, events, today, includeAssigned: true}).length, 100);
  const released = [...events, ...chosen.map(card => assignment(card, 'release', {at: at(today, '04:00:00')}))];
  assert.deepEqual(ids(reviewQueue(cards, {words, events: released, today})), ids(start.items));
  const finished = [...events, reading(chosen[0], {at: at(today, '05:00:00')})];
  const after = dailyReviewPlan(cards, {words, events: finished, today});
  assert.equal(after.completedCount, 1);
  assert.equal(after.items.length, 99);
  assert.equal(after.overflow.length, 20);
  assert.ok(!ids(after.items).includes(chosen[0].id));
});

test('topic filters apply after the shared cap and cannot fetch an extra cohort', () => {
  const {cards, words} = fixture(160);
  const start = dailyReviewPlan(cards, {words, today});
  const activeIds = new Set(ids(start.items));
  const grouped = cards.map(card => ({...card, group: activeIds.has(card.id) ? '生活日常' : '出行通知'}));
  assert.equal(reviewQueue(grouped, {words, today, topic: '生活日常'}).length, 100);
  assert.deepEqual(reviewQueue(grouped, {words, today, topic: '出行通知', includeAssigned: true}), []);
  assert.deepEqual(makeRound(grouped, {mode: 'daily', words, seed: today, topic: '出行通知'}), []);
});

test('the next Shanghai date admits waiting items and expires unfinished reading reservations', () => {
  const {cards, words} = fixture(120);
  const start = dailyReviewPlan(cards, {words, today});
  const events = start.items.map(row => quiz(row.card));
  assert.equal(dailyReviewPlan(cards, {words, events, today}).items.length, 0);
  assert.deepEqual(ids(dailyReviewPlan(cards, {words, events, today: '2026-10-25'}).items), ids(start.overflow));
  const reserved = assignment(start.items[0].card);
  assert.ok(!ids(reviewQueue(cards, {words, events: [reserved], today})).includes(start.items[0].card.id));
  assert.ok(ids(reviewQueue(cards, {words, events: [reserved], today: '2026-10-25'})).includes(start.items[0].card.id));
  const midnightCompletion = quiz(start.items[0].card, today, {at: '2026-10-23T16:05:00.000Z'});
  assert.equal(dailyReviewPlan(cards, {words, events: [midnightCompletion], today}).completedCount, 1);
});

test('actual completions outside the cohort count toward the budget, including wrong answers', () => {
  const {cards, words} = fixture(130);
  const start = dailyReviewPlan(cards, {words, today});
  const outside = start.overflow.slice(0, 5).map(row => quiz(row.card, today, {correct: false, choice: '__unknown__'}));
  const after = dailyReviewPlan(cards, {words, events: outside, today});
  assert.equal(after.completedCount, 5);
  assert.equal(after.remainingLimit, 95);
  assert.equal(after.items.length, 95);
  assert.ok(after.items.every(row => ids(start.items).includes(row.card.id)));
  const many = cards.slice(0, 101).map((card, index) => index % 2 ? reading(card) : quiz(card, today, {correct: false, choice: '__unknown__'}));
  const alreadyOver = dailyReviewPlan(cards, {words, events: many, today});
  assert.equal(alreadyOver.completedCount, 101);
  assert.equal(alreadyOver.remainingLimit, 0);
  assert.deepEqual(alreadyOver.items, []);
});

test('legacy quiz aliases and repeated reading of one sense consume one slot; plans and reports consume none', () => {
  const {cards, words} = fixture(110);
  const original = {...cards[0], senseId: 'known-sense'};
  const alias = {...original, id: 'legacy-alias'};
  const allCards = [original, alias, ...cards.slice(1)];
  const legacy = quiz(alias, today, {senseId: undefined});
  const events = [legacy, quiz(original, today, {id: 'retry', at: at(today, '04:00:00')}), reading(original)];
  const after = dailyReviewPlan(allCards, {words, events, today});
  assert.equal(after.completedCount, 1);
  assert.equal(after.items.length, 99);
  assert.ok(after.items.every(row => senseKey(row.card) !== 'known-sense'));
  const bookkeeping = [assignment(original), {
    id: 'report', sessionId: 'feedback', type: 'self-reported-forgot', at: at(today),
    wordId: original.wordId, senseId: senseKey(original), context: original.example, meaning: original.answer,
  }];
  assert.equal(dailyReviewPlan(allCards, {words, events: bookkeeping, today}).completedCount, 0);
});

test('free practice handles unfinished reading slots, then due overflow, before unrelated optional practice', () => {
  const {cards, words} = fixture(110);
  const start = dailyReviewPlan(cards, {words, today});
  const remaining = start.items.slice(94).map(row => row.card);
  const overflow = start.overflow.map(row => row.card);
  const futureSameWord = {...overflow[0], id: 'future-sense', senseId: 'future-sense'};
  const futureUnseen = {...cards[0], id: 'future-unseen', wordId: 'V9999'};
  const allCards = [futureSameWord, futureUnseen, ...cards];
  const allWords = [...words, {id: futureUnseen.wordId, review: {suggestedDate: '2026-11-01'}}];
  const events = [
    quiz(futureSameWord, '2026-10-23'),
    ...start.items.slice(0, 94).map(row => quiz(row.card)),
    ...remaining.map(card => assignment(card)),
  ];
  const free = makeRound(allCards, {mode: 'free', words: allWords, events, seed: today});
  assert.deepEqual(new Set(free.slice(0, 6)), new Set(remaining.map(card => card.id)));
  assert.deepEqual(new Set(free.slice(6, 16)), new Set(overflow.map(card => card.id)));
  assert.ok(free.indexOf(futureUnseen.id) >= 16);
  assert.ok(free.includes(overflow[0].id));
  assert.ok(!free.includes(futureSameWord.id), 'same-word deduplication must happen after sense priority');
});

test('real recent difficulty takes priority over an old suggested-date pile', () => {
  const {cards, words} = fixture(130);
  const troubled = cards.at(-1);
  const events = [quiz(troubled, '2026-10-23', {correct: false, choice: '__unknown__'})];
  const plan = dailyReviewPlan(cards, {words, events, today});
  assert.equal(plan.items[0].card.id, troubled.id);
  assert.ok(!ids(plan.overflow).includes(troubled.id));
});

test('baseline cohorts are stable for the same date and sense regardless of input ordering', () => {
  const {cards, words} = fixture(140, null);
  const options = {words, today};
  const first = dailyReviewPlan(cards, options);
  assert.deepEqual(dailyReviewPlan(cards, options), first);
  assert.deepEqual(ids(dailyReviewPlan([...cards].reverse(), options).items), ids(first.items));
  assert.deepEqual(ids(dailyReviewPlan([...cards].reverse(), options).overflow), ids(first.overflow));
});
