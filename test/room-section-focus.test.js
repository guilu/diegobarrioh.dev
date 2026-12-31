import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { maxFocusedViewTop, sectionFocusWeights, sectionOverlapOpacities } from '../src/scripts/room-section-focus.js';

const viewportHeight = 800;
const sections = [
  { sectionTop: 1000, sectionHeight: 1600 },
  { sectionTop: 2600, sectionHeight: 900 },
];
// viewTop for a particular document position on the reading line
const at = (position) => sectionFocusWeights(sections, position - viewportHeight * .45, viewportHeight);

test('focus remains complete through a long section until its end', () => {
  assert.deepEqual(at(500), [0, 0]);
  assert.deepEqual(at(1100), [1, 0]);
  assert.deepEqual(at(1800), [1, 0]);
  assert.deepEqual(at(2500), [1, 0]);
  assert.deepEqual(at(2800), [0, 1]);
});
test('focus passes smoothly between sections at their shared boundary', () => {
  const [first, second] = at(2600);
  assert.equal(first, .5);
  assert.equal(second, .5);
  assert.equal(first + second, 1);
});
test('empty or invalid layouts do not create focus', () => {
  assert.deepEqual(sectionFocusWeights([], 0, 800), []);
  assert.deepEqual(sectionFocusWeights(sections, 0, 0), [0, 0]);
  assert.deepEqual(sectionFocusWeights([{ sectionTop: 0, sectionHeight: 0 }], 0, 800), [0]);
});


test('a short final section can reach full focus at the end of the tour', () => {
  const shortLast = [
    { sectionTop: 0, sectionHeight: 1800 },
    { sectionTop: 1800, sectionHeight: 200 },
  ];
  const naturalEnd = 2000 - viewportHeight;
  assert.ok(sectionFocusWeights(shortLast, naturalEnd, viewportHeight)[1] < 1);
  const end = maxFocusedViewTop(shortLast, 2000, viewportHeight);
  assert.ok(end > naturalEnd);
  assert.deepEqual(sectionFocusWeights(shortLast, end, viewportHeight), [0, 1]);
});

test('a tall final section retains its natural scroll length', () => {
  assert.equal(maxFocusedViewTop(sections, 3500, viewportHeight), 2700);
});

test('a section covered by its enlarged neighbour fades out, and only that one', () => {
  const layout = [
    { sectionTop: 0, sectionHeight: 1000, blankTop: 0, blankBottom: 0 },
    { sectionTop: 1000, sectionHeight: 1000, blankTop: 100, blankBottom: 0 },
  ];
  // Boundary 400px above the middle: the next section grows 200px upwards.
  assert.deepEqual(sectionOverlapOpacities(layout, [1, 1.5], 1000, 800), [0, 1]);
  // Boundary 400px below the middle: the current section grows downwards.
  assert.deepEqual(sectionOverlapOpacities(layout, [1.5, 1], 200, 800), [1, 0]);
});

test('sections stay visible while the blank space between them absorbs the growth', () => {
  const layout = [
    { sectionTop: 0, sectionHeight: 1000, blankTop: 0, blankBottom: 0 },
    { sectionTop: 1000, sectionHeight: 1000, blankTop: 100, blankBottom: 0 },
  ];
  assert.deepEqual(sectionOverlapOpacities(layout, [1, 1.1], 1000, 800), [1, 1]);
  assert.deepEqual(sectionOverlapOpacities(layout, [1, 1], 1000, 800), [1, 1]);
});
