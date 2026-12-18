import test from "node:test";
import assert from "node:assert/strict";
import { ease, pointerOffset, scrollProgress } from "../src/scripts/hero-depth.js";

test("scroll progress runs from 0 at the top to 1 once the hero is gone", () => {
  assert.equal(scrollProgress({ top: 0, height: 800 }), 0);
  assert.equal(scrollProgress({ top: -400, height: 800 }), 0.5);
  assert.equal(scrollProgress({ top: -2000, height: 800 }), 1);
  // Overscroll above the page (iOS bounce) never pushes the layers the other way.
  assert.equal(scrollProgress({ top: 60, height: 800 }), 0);
  assert.equal(scrollProgress({ top: 0, height: 0 }), 0);
});

test("pointer offset is -1..1 around the centre of the viewport", () => {
  assert.deepEqual(pointerOffset({ x: 500, y: 400, width: 1000, height: 800 }), { x: 0, y: 0 });
  assert.deepEqual(pointerOffset({ x: 0, y: 800, width: 1000, height: 800 }), { x: -1, y: 1 });
  assert.deepEqual(pointerOffset({ x: 1200, y: -10, width: 1000, height: 800 }), { x: 1, y: -1 });
});

test("easing moves towards the target and then settles on it exactly", () => {
  const step = ease(0, 1);
  assert.ok(step > 0 && step < 1);
  let value = 0;
  for (let i = 0; i < 200; i += 1) value = ease(value, 1);
  assert.equal(value, 1);
});
