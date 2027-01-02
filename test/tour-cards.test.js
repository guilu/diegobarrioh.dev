import { strict as assert } from "node:assert";
import { test } from "node:test";
import { brake, corridorPose, tourCardPose } from "../src/scripts/tour-cards.js";
import { TOUR_CHAPTERS, TOUR_SCENES } from "../src/scripts/tour-scenes.js";

const home = { x: 100, y: -300, z: 0, scale: .5 };
const front = { x: 0, y: 20, z: 400, scale: .8, width: 400 };
const camera = 1000;

test("a card starts on its place in the page, unseen, and stops in front of the camera", () => {
  const start = tourCardPose({ inward: 0, outward: 0 }, home, front, camera);
  assert.deepEqual(start, { x: 100, y: -300, z: 0, scale: .5, opacity: 0 });
  const there = tourCardPose({ inward: 1, outward: 0 }, home, front, camera);
  assert.deepEqual(there, { x: 0, y: 20, z: 400, scale: .8, opacity: 1 });
});

test("a card leaves towards the camera and is gone before reaching it", () => {
  const leaving = tourCardPose({ inward: 1, outward: .6 }, home, front, camera);
  assert.equal(leaving.opacity, 0);
  assert.ok(leaving.z > front.z && leaving.z < camera);
});

test("the tour keeps page order: each chapter is visited once", () => {
  const order = TOUR_SCENES.map(({ chapter }) => chapter).filter((chapter, i, all) => chapter !== all[i - 1]);
  assert.deepEqual(order, TOUR_CHAPTERS);
});

test("in the corridor, each card waits smaller and with its top edge in sight", () => {
  const view = { top: 200, peek: 50, sway: 20 };
  const edge = (ahead) => { const { y, scale } = corridorPose(ahead, 1, 400, view); return y + 400 * scale / 2; };
  assert.deepEqual(corridorPose(0, 1, 400, view), { scale: 1, x: 0, y: 0, ink: 1, opacity: 1 });
  for (const ahead of [1, 2, 3]) {
    assert.ok(edge(ahead) - edge(ahead - 1) > 25);
    assert.ok(corridorPose(ahead, 1, 400, view).scale < corridorPose(ahead - 1, 1, 400, view).scale);
  }
  assert.equal(corridorPose(4, 1, 400, view).opacity, 0);
});

test("trips set off quickly and brake softly", () => {
  assert.equal(brake(0), 0);
  assert.equal(brake(1), 1);
  assert.ok(brake(.5) > .7);
  assert.ok(1 - brake(.9) < .01);
});
