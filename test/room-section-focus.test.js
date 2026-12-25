import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { sectionFocusWeight } from '../src/scripts/room-section-focus.js';

const section = { sectionTop: 1000, sectionHeight: 900, viewportHeight: 800 };
test('a section gains focus as it enters and loses it after it leaves', () => {
  const before = sectionFocusWeight({ ...section, viewTop: 0 });
  const entering = sectionFocusWeight({ ...section, viewTop: 560 });
  const reading = sectionFocusWeight({ ...section, viewTop: 1050 });
  const after = sectionFocusWeight({ ...section, viewTop: 2200 });
  assert.equal(before, 0);
  assert.ok(entering > 0 && entering < 1);
  assert.equal(reading, 1);
  assert.equal(after, 0);
});
test('focus stays bounded for small or invalid layouts', () => {
  assert.equal(sectionFocusWeight({ ...section, viewportHeight: 0, viewTop: 1000 }), 0);
  assert.equal(sectionFocusWeight({ ...section, sectionHeight: 0, viewTop: 1000 }), 0);
  const weight = sectionFocusWeight({ sectionTop: 100, sectionHeight: 100, viewportHeight: 800, viewTop: 0 });
  assert.ok(weight >= 0 && weight <= 1);
});
