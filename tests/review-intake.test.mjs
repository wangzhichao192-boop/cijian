import assert from 'node:assert/strict';
import test from 'node:test';
import {dailyReviewPlan, reviewSchedule} from '../public/core.js';
import {FIRST_REVIEW_DATES} from '../public/review-intake.js';

const scheduled = Object.entries(FIRST_REVIEW_DATES).map(([id, date]) => ({
  card: {id, wordId: id.split('-')[0], firstReviewDate: date},
  date,
}));
const firstDay = scheduled.map(item => item.date).sort()[0];
const previousDay = '2026-11-23';

test('the textbook batch enters in even groups within a full daily queue', () => {
  const oldest = Array.from({length: 120}, (_, index) => ({
    id: 'old-' + index,
    wordId: 'old-' + index,
  }));
  const words = oldest.map(card => ({id: card.wordId, review: {suggestedDate: '2026-11-01'}}));
  const cards = [...oldest, ...scheduled.map(item => item.card)];
  assert.equal(dailyReviewPlan(cards, {words, today: previousDay}).items
    .filter(row => row.firstReviewDate).length, 0);
  const dates = [...new Set(scheduled.map(item => item.date))].sort();
  const plannedCounts = dates.map(today => {
    const plan = dailyReviewPlan(cards, {words, today});
    const currentBatch = plan.items.filter(row => row.firstReviewDate === today);
    assert.equal(plan.items.length, 100);
    assert.equal(currentBatch.length, scheduled.filter(item => item.date === today).length);
    assert.ok(plan.items.every(row => !row.firstReviewDate || row.firstReviewDate <= today));
    return currentBatch.length;
  });
  assert.equal(dates.length, 6);
  assert.ok(Math.max(...plannedCounts) - Math.min(...plannedCounts) <= 1);
});

test('real practice supersedes a new sense’s planned first date', () => {
  const {card} = scheduled.find(item => item.date === firstDay);
  assert.equal(reviewSchedule(card).due, firstDay);
  const attempt = {
    id: 'first-attempt',
    cardId: card.id,
    wordId: card.wordId,
    at: '2026-11-23T10:00:00+08:00',
    correct: true,
  };
  const schedule = reviewSchedule(card, {}, [attempt]);
  assert.equal(schedule.stage, 0);
  assert.equal(schedule.due, '2026-11-26');
  assert.equal(schedule.firstReviewDate, null);
});

test('separate new senses preserve the previously enrolled glossary questions', async () => {
  const {readFile} = await import('node:fs/promises');
  const base = JSON.parse(await readFile(new URL('../public/data.json', import.meta.url)));
  const catalog = JSON.parse(await readFile(new URL('../public/study-data.json', import.meta.url)));
  for (const lemma of ['envers', 'légende', 'mur']) {
    const former = catalog.cards.filter(item => item.wordId === 'gloss:' + lemma);
    assert.equal(former.length, 1, lemma);
    assert.ok(catalog.history.some(item => item.id === former[0].id && item.revision === former[0].revision));
  }
  assert.ok(base.words.some(item => item.word === 'envers'));
  assert.ok(base.words.some(item => item.word === 'une légende'));
  assert.ok(!base.words.some(item => item.word === 'un mur'));
});
