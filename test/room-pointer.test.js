import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { hasRoomDragStarted } from '../src/scripts/room-pointer.js';

test('a primary press on a link never starts a camera drag', () => {
  assert.equal(hasRoomDragStarted(9, { button: 0, interactive: true }), false);
  assert.equal(hasRoomDragStarted(12, { button: 0, interactive: true }), false);
  assert.equal(hasRoomDragStarted(200, { button: 0, interactive: true }), false);
});

test('dragging on the background and right-button panning remain responsive', () => {
  assert.equal(hasRoomDragStarted(4, { button: 0, interactive: false }), false);
  assert.equal(hasRoomDragStarted(5, { button: 0, interactive: false }), true);
  assert.equal(hasRoomDragStarted(5, { button: 2, interactive: true }), true);
});
