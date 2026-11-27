import assert from 'node:assert/strict';
import test from 'node:test';
import { switchTrack } from './trackSwitch';

// Load timeouts must not win the race in these tests; status checks resolve at once.
const wait = (ms: number) => (ms >= 8000 ? new Promise<void>(() => {}) : Promise.resolve());

function fakeWidget(playCallsNeeded: number) {
  let plays = 0;
  return {
    plays: () => plays,
    load: async () => {},
    play: async () => {
      plays++;
    },
    getIsPaused: async () => plays < playCallsNeeded,
  };
}

test('reports playing when the track starts', async () => {
  assert.equal(await switchTrack(fakeWidget(1), '/a/', () => true, () => false, wait), 'playing');
});

test('retries once when the first play is lost', async () => {
  const widget = fakeWidget(2);
  assert.equal(await switchTrack(widget, '/a/', () => true, () => false, wait), 'playing');
  assert.equal(widget.plays(), 2);
});

test('reports blocked instead of claiming to play', async () => {
  assert.equal(await switchTrack(fakeWidget(99), '/a/', () => true, () => false, wait), 'blocked');
});

test('reports a failed load', async () => {
  const widget = { ...fakeWidget(0), load: async () => Promise.reject(new Error('nope')) };
  assert.equal(await switchTrack(widget, '/a/', () => true, () => false, wait), 'failed');
});

test('a newer click cancels the older one', async () => {
  const widget = fakeWidget(99);
  let stale = false;
  widget.load = async () => {
    stale = true;
  };
  assert.equal(await switchTrack(widget, '/a/', () => true, () => stale, wait), 'superseded');
  assert.equal(widget.plays(), 0);
});

test('pausing while the track loads keeps it stopped', async () => {
  const widget = fakeWidget(1);
  let wantsPlay = true;
  widget.load = async () => {
    wantsPlay = false;
  };
  assert.equal(await switchTrack(widget, '/a/', () => wantsPlay, () => false, wait), 'loaded');
  assert.equal(widget.plays(), 0);
});
