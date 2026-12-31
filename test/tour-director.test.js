import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createTourDirector } from "../src/scripts/tour-director.js";
import { framedViewTop } from "../src/scripts/room-section-focus.js";

const scenes = [
  { id: "a", travel: 100, hold: 50 },
  { id: "b", travel: 100, hold: 50 },
];

test("the tour advances on its own through every scene and finishes on the last", () => {
  const tour = createTourDirector({ scenes });
  tour.tick(1000);
  assert.equal(tour.state, "ready");
  tour.start();
  tour.tick(50);
  assert.equal(tour.progress, .5);
  tour.tick(60);
  assert.equal(tour.progress, 1);
  assert.equal(tour.index, 0);
  tour.tick(40);
  assert.deepEqual([tour.index, tour.progress, tour.state], [1, 0, "playing"]);
  tour.tick(150);
  assert.deepEqual([tour.index, tour.state], [1, "finished"]);
});

test("pausing freezes the scene and resuming goes on from the same instant", () => {
  const tour = createTourDirector({ scenes });
  tour.start(); tour.tick(40); tour.pause(); tour.tick(5000);
  assert.deepEqual([tour.state, tour.progress], ["paused", .4]);
  tour.resume();
  assert.deepEqual([tour.state, tour.progress], ["playing", .4]);
});

test("an interruption stops the tour, and resuming travels to the scene again", () => {
  const tour = createTourDirector({ scenes });
  tour.start(); tour.next(); tour.tick(80); tour.interrupt(); tour.tick(5000);
  assert.deepEqual([tour.state, tour.index], ["free", 1]);
  tour.resume();
  assert.deepEqual([tour.state, tour.index, tour.progress], ["playing", 1, 0]);
});

test("moving the view before the tour starts or after it ends changes nothing", () => {
  const tour = createTourDirector({ scenes });
  tour.interrupt();
  assert.equal(tour.state, "ready");
  tour.start(); tour.next(); tour.next(); tour.interrupt();
  assert.equal(tour.state, "finished");
  tour.start();
  assert.deepEqual([tour.state, tour.index], ["playing", 0]);
});

test("with reduced motion each scene is already in place and only next() advances", () => {
  const tour = createTourDirector({ scenes, manual: true });
  tour.start(); tour.tick(5000); tour.resume();
  assert.deepEqual([tour.state, tour.index, tour.progress], ["paused", 0, 1]);
  tour.next();
  assert.deepEqual([tour.state, tour.index, tour.progress], ["paused", 1, 1]);
  tour.next();
  assert.equal(tour.state, "finished");
});

test("turning on reduced motion halfway stops the movement on the current scene", () => {
  const tour = createTourDirector({ scenes });
  tour.start(); tour.tick(10); tour.setManual(true);
  assert.deepEqual([tour.state, tour.progress], ["paused", 1]);
});

test("a scene is centred when it fits above the controls and starts at its top when not", () => {
  const safe = { safeTop: 50, safeBottom: 150 };
  const onScreen = (y, viewTop, scale) => 400 + (y - viewTop - 400) * scale;
  const small = framedViewTop({ top: 1000, height: 300 }, 1.2, 800, safe);
  assert.equal(Math.round(onScreen(1000, small, 1.2)), 170);
  assert.equal(Math.round(onScreen(1300, small, 1.2)), 530);
  const tall = framedViewTop({ top: 1000, height: 3000 }, 1.2, 800, safe);
  assert.equal(Math.round(onScreen(1000, tall, 1.2)), 50);
});
