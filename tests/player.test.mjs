import test from 'node:test';
import assert from 'node:assert/strict';

class Element extends EventTarget {
  constructor(tag = 'div', attributes = {}) {
    super();
    this.tagName = tag;
    this.attributes = new Map(Object.entries(attributes));
    this.dataset = {};
    for (const [name, value] of this.attributes) {
      if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value;
    }
    this.style = {};
    this.children = [];
    this.hidden = false;
    this.open = false;
    this.value = '0';
    const classes = new Set();
    this.classList = {add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c)};
  }
  append(child) { this.children.push(child); }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name); }
  hasAttribute(name) { return this.attributes.has(name); }
  closest(selector) { return selector === 'button' && this.tagName === 'button' ? this : null; }
  showModal() { this.open = true; }
  close() { this.open = false; }
  remove() {}
  set innerHTML(value) {
    this.html = value;
    this.nodes = new Map([['audio', new FakeAudio()], ['dialog', new Element('dialog')]]);
    for (const selector of ['#reader-seek', '#reader-sleep', '.player-caption', '.player-elapsed', '.player-duration', '.player-line i', '.player-sleep-status', '.player-status', '.player-title', '#player-panel-title']) {
      this.nodes.set(selector, new Element());
    }
    this.nodes.set('[data-player-loop]', new Element('button', {'data-player-loop': ''}));
    this.toggles = [new Element('button', {'data-player-toggle': ''}), new Element('button', {'data-player-toggle': ''})];
    this.rates = ['0.9', '0.8'].map(rate => new Element('button', {'data-player-rate': rate}));
  }
  querySelector(selector) { return this.nodes.get(selector); }
  querySelectorAll(selector) {
    return selector === '[data-player-toggle]' ? this.toggles : selector === '[data-player-rate]' ? this.rates : [];
  }
}

class FakeAudio extends Element {
  constructor(src) {
    super('audio');
    this.src = src;
    this.paused = true;
    this.currentTime = 0;
    this.duration = 120;
    this.playCalls = 0;
  }
  async play() {
    this.playCalls += 1;
    this.paused = false;
    this.dispatchEvent(new Event('play'));
    this.dispatchEvent(new Event('playing'));
  }
  pause() {
    if (this.paused) return;
    this.paused = true;
    this.dispatchEvent(new Event('pause'));
  }
  finish() {
    this.currentTime = this.duration;
    this.paused = true;
    this.dispatchEvent(new Event('ended'));
  }
}

let instance = 0;
async function setup(t) {
  let time = 1_000_000, nextId = 0;
  const pending = new Map(), values = new Map(), announcements = [];
  const legacyAudio = new FakeAudio();
  const document = new EventTarget();
  document.body = new Element('body');
  document.hidden = false;
  document.createElement = tag => new Element(tag);
  document.querySelectorAll = selector => selector === '[data-reader-audio]' ? [legacyAudio] : [];
  const replacements = {
    Audio: FakeAudio,
    document,
    window: new EventTarget(),
    location: {hostname: 'example.test', search: ''},
    localStorage: {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)},
    fetch: async () => ({ok: true, json: async () => ({recordings: {'Le texte.': {src: 'audio/test.mp3'}, 'La suite.': {src: 'audio/next.mp3'}}})}),
    setTimeout: (callback, delay) => { const id = nextId++; pending.set(id, {callback, due: time + delay}); return id; },
    clearTimeout: id => pending.delete(id),
    cancelAnimationFrame: () => {},
  };
  const originals = new Map(Object.keys(replacements).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const originalNow = Date.now;
  for (const [key, value] of Object.entries(replacements)) Object.defineProperty(globalThis, key, {configurable: true, writable: true, value});
  Date.now = () => time;
  t.after(() => {
    Date.now = originalNow;
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const audio = await import(`../public/audio-v2.js?player-test=${++instance}`);
  await audio.loadRecordings();
  const player = audio.createReaderPlayer(message => announcements.push(message));
  player.show({id: 'test-article', title: 'Test', paragraphs: ['Le texte.']});
  const container = document.body.children[0];
  const select = container.querySelector('#reader-sleep');
  return {
    ...audio, player, container, select, document, legacyAudio, announcements, pending, values,
    reader: container.querySelector('audio'),
    jump(milliseconds) { time += milliseconds; },
    setSleep(minutes) { select.value = String(minutes); select.dispatchEvent(new Event('change')); },
    click(button) {
      const event = new Event('click');
      Object.defineProperty(event, 'target', {value: button});
      container.dispatchEvent(event);
    },
  };
}

const flushPlayback = async () => { await Promise.resolve(); await Promise.resolve(); };

test('a choice plays its response then the next prompt, and leaving cancels the rest', async t => {
  const state = await setup(t);
  await state.playRecordings(['Le texte.', 'La suite.', 'Le texte.']);
  const inline = () => state.document.body.children.filter(e => e.id === 'inline-recording');
  assert.equal(inline().length, 1);
  const first = inline()[0];
  assert.equal(first.paused, false);
  first.finish();
  await flushPlayback();
  assert.equal(inline().length, 2);
  assert.equal(inline()[1].src, 'audio/next.mp3');
  assert.equal(inline()[1].paused, false);
  state.stopAudio();
  inline()[1].finish();
  await flushPlayback();
  assert.equal(inline().length, 2, 'late ended events cannot restart a cancelled conversation');
});

test('reader loop control persists its setting and replays on ended only while enabled', async t => {
  const state = await setup(t);
  const {player, reader, container} = state;
  await player.play();
  assert.equal(reader.src, 'audio/test.mp3');
  const loopButton = container.querySelector('[data-player-loop]');
  state.click(loopButton);
  assert.equal(loopButton.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(JSON.parse(state.values.get('cijian.reader.settings.v1')), {loop: true});
  reader.finish();
  await flushPlayback();
  assert.equal(reader.playCalls, 2);
  assert.equal(reader.currentTime, 0);
  assert.equal(reader.paused, false);
  state.click(loopButton);
  reader.finish();
  await flushPlayback();
  assert.equal(reader.playCalls, 2);
  assert.equal(reader.paused, true);
});

test('expired timer stops all audio, blocks help/automatic resume and permits a fresh manual play', async t => {
  const state = await setup(t);
  const {player, reader, container, legacyAudio} = state;
  await player.play();
  state.setSleep(5);
  state.pauseForHelp();
  assert.equal(reader.paused, true);
  await legacyAudio.play();
  state.jump(6 * 60_000);
  state.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(legacyAudio.paused, true, 'expiry uses stopAudio, including other reader audio');
  assert.equal(state.select.value, '0');
  assert.equal(state.pending.size, 0);
  assert.equal(container.querySelector('.player-sleep-status').textContent, '定时已结束');
  assert.ok(state.announcements.includes('定时已结束，播放已暂停。'));
  state.leaveHelp();
  await player.play({automatic: true});
  await flushPlayback();
  assert.equal(reader.playCalls, 1);
  assert.equal(reader.paused, true);
  state.click(container.querySelectorAll('[data-player-toggle]')[0]);
  await flushPlayback();
  assert.equal(reader.playCalls, 2);
  assert.equal(reader.paused, false);
  state.pauseForHelp();
  state.leaveHelp();
  await flushPlayback();
  assert.equal(reader.paused, false, 'help resume works again after a fresh manual play');
});

test('cancel leaves playback running and hide clears the timer, stops playback and closes the panel', async t => {
  const state = await setup(t);
  const {player, reader, container} = state;
  await player.play();
  state.setSleep(5);
  const cancelledCallback = [...state.pending.values()][0].callback;
  state.setSleep(0);
  assert.equal(state.pending.size, 0);
  assert.equal(container.querySelector('.player-sleep-status').textContent, '未设置定时');
  assert.ok(state.announcements.includes('已取消定时停止。'));
  state.jump(10 * 60_000);
  cancelledCallback();
  assert.equal(reader.paused, false);
  state.setSleep(15);
  const hiddenCallback = [...state.pending.values()][0].callback;
  const panel = container.querySelector('dialog');
  panel.showModal();
  player.hide();
  assert.equal(state.pending.size, 0);
  assert.equal(state.select.value, '0');
  assert.equal(reader.paused, true);
  assert.equal(container.hidden, true);
  assert.equal(panel.open, false);
  assert.equal(state.document.body.classList.contains('has-reader-player'), false);
  const playCalls = reader.playCalls;
  state.jump(20 * 60_000);
  hiddenCallback();
  await player.play();
  assert.equal(reader.playCalls, playCalls);
  assert.equal(state.announcements.filter(message => message === '定时已结束，播放已暂停。').length, 0);
});
