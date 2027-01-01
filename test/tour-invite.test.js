import { strict as assert } from "node:assert";
import { test } from "node:test";
import { initTourInvite } from "../src/scripts/tour-invite.js";

function setup(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const window = new EventTarget();
  window.setTimeout = (...args) => setTimeout(...args);
  window.clearTimeout = (id) => clearTimeout(id);
  const button = Object.assign(new EventTarget(), { hidden: true, dataset: { idle: "1000" } });
  initTourInvite({ window, document: { querySelector: () => button } });
  // `inside` is the selector that the pressed element belongs to.
  const send = (type, inside) => {
    const event = new Event(type);
    Object.defineProperty(event, "target", { value: { closest: (s) => (s === inside ? {} : null) } });
    window.dispatchEvent(event);
  };
  return { button, send, pass: (ms) => t.mock.timers.tick(ms) };
}

test("the offer appears after the configured idle time", (t) => {
  const { button, pass } = setup(t);
  pass(999); assert.equal(button.hidden, true);
  pass(1); assert.equal(button.hidden, false);
});

test("scrolling, pressing or typing first withdraws the offer for good", (t) => {
  for (const type of ["scroll", "pointerdown", "keydown"]) {
    const { button, send, pass } = setup(t);
    send(type); pass(10000);
    assert.equal(button.hidden, true, type);
    t.mock.timers.reset();
  }
});

test("moving the mouse or answering the cookie banner only restarts the wait", (t) => {
  const { button, send, pass } = setup(t);
  pass(900); send("pointermove"); pass(900);
  assert.equal(button.hidden, true);
  send("pointerdown", "[data-consent-banner]"); pass(900);
  assert.equal(button.hidden, true);
  pass(100); assert.equal(button.hidden, false);
});

test("nudging the page while tapping the offer does not take it away", (t) => {
  const { button, send, pass } = setup(t);
  pass(1000);
  send("pointerdown", "[data-tour-invite]"); send("scroll"); send("pointerup");
  assert.equal(button.hidden, false);
  pass(500); send("scroll");
  assert.equal(button.hidden, true);
});

test("the keyboard can reach the offer, and scrolling away dismisses it", (t) => {
  const { button, send, pass } = setup(t);
  pass(1000); send("keydown"); assert.equal(button.hidden, false);
  send("scroll"); assert.equal(button.hidden, true);
});
