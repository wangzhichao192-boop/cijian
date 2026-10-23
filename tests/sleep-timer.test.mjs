import test from 'node:test';
import assert from 'node:assert/strict';
import {createSleepTimer} from '../public/sleep-timer.js';

function fakeClock() {
  let time = 0;
  let nextId = 0;
  const pending = new Map();
  return {
    now: () => time,
    schedule(callback, delay) {
      const id = nextId++;
      pending.set(id, {callback, due: time + delay});
      return id;
    },
    cancel: id => pending.delete(id),
    jump(milliseconds) { time += milliseconds; },
    advance(milliseconds) {
      time += milliseconds;
      for (;;) {
        const ready = [...pending].find(([, task]) => task.due <= time);
        if (!ready) return;
        const [id, task] = ready;
        pending.delete(id);
        task.callback();
      }
    },
    get pending() { return [...pending.values()]; },
  };
}

function setup() {
  const clock = fakeClock();
  const ticks = [];
  let expirations = 0;
  const timer = createSleepTimer({
    now: clock.now,
    schedule: clock.schedule,
    cancel: clock.cancel,
    onTick: milliseconds => ticks.push(milliseconds),
    onExpire: () => { expirations += 1; },
  });
  return {clock, timer, ticks, get expirations() { return expirations; }};
}

test('ticks immediately and each second, then expires once at its wall-clock deadline', () => {
  const state = setup();
  const {clock, timer, ticks} = state;
  timer.start(0.05);
  assert.equal(timer.deadline, 3000);
  assert.equal(timer.remaining(), 3000);
  assert.deepEqual(ticks, [3000]);
  clock.advance(1000);
  clock.advance(1000);
  clock.advance(1000);
  assert.deepEqual(ticks, [3000, 2000, 1000, 0]);
  assert.equal(timer.deadline, 0);
  assert.equal(timer.remaining(), 0);
  assert.equal(state.expirations, 1);
  assert.equal(clock.pending.length, 0);
  assert.equal(timer.check(), false);
  clock.advance(60_000);
  assert.equal(state.expirations, 1);
});

test('reset cancels the previous timer and ignores even an already queued stale callback', () => {
  const state = setup();
  const {clock, timer, ticks} = state;
  timer.start(1);
  const staleCallback = clock.pending[0].callback;
  clock.jump(1000);
  timer.start(2);
  const resetDeadline = timer.deadline;
  const tickCount = ticks.length;
  staleCallback();
  assert.equal(timer.deadline, resetDeadline);
  assert.equal(state.expirations, 0);
  assert.equal(ticks.length, tickCount);
  assert.equal(clock.pending.length, 1);
  clock.advance(119_999);
  assert.equal(state.expirations, 0);
  assert.equal(timer.remaining(), 1);
  clock.advance(1);
  assert.equal(state.expirations, 1);
});

test('clear reports zero, cancels pending work and never expires', () => {
  const state = setup();
  const {clock, timer, ticks} = state;
  timer.start(1);
  const staleCallback = clock.pending[0].callback;
  timer.clear();
  assert.equal(timer.deadline, 0);
  assert.equal(timer.remaining(), 0);
  assert.equal(ticks.at(-1), 0);
  assert.equal(clock.pending.length, 0);
  staleCallback();
  clock.advance(120_000);
  assert.equal(timer.check(), false);
  assert.equal(state.expirations, 0);
});

test('check catches a background wall-clock jump without waiting for scheduled ticks', () => {
  const state = setup();
  const {clock, timer, ticks} = state;
  timer.start(5);
  const staleCallback = clock.pending[0].callback;
  clock.jump(45_000);
  assert.equal(timer.remaining(), 255_000);
  assert.equal(timer.check(), false);
  assert.equal(state.expirations, 0);
  clock.jump(3_600_000);
  assert.equal(timer.remaining(), 0);
  assert.equal(state.expirations, 0);
  assert.equal(timer.check(), true);
  assert.equal(timer.deadline, 0);
  assert.equal(ticks.at(-1), 0);
  assert.equal(state.expirations, 1);
  staleCallback();
  assert.equal(timer.check(), false);
  assert.equal(state.expirations, 1);
  assert.equal(clock.pending.length, 0);
});

test('rejects invalid minutes without disturbing an active timer and accepts 180', () => {
  const {clock, timer} = setup();
  timer.start(1);
  const originalDeadline = timer.deadline;
  for (const minutes of [0, -1, 180.01, Infinity, -Infinity, NaN, '5', null, undefined]) {
    assert.throws(() => timer.start(minutes), RangeError);
    assert.equal(timer.deadline, originalDeadline);
    assert.equal(clock.pending.length, 1);
  }
  timer.start(180);
  assert.equal(timer.remaining(), 10_800_000);
});
