import { strict as assert } from "node:assert";
import { test } from "node:test";
import { tourCardPose } from "../src/scripts/tour-cards.js";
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
