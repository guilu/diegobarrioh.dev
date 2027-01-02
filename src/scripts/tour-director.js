// Decides which scene the guided tour is in and how far along it is. It knows
// nothing about the DOM or the camera: the 3D room feeds it time and reads back
// the scene, so there is a single owner of the movement at any moment.
//
//   ready     not started
//   playing   moving to a scene, or holding on it
//   paused    stopped, resumes from the same instant
//   free      the visitor took over; resuming travels back to the scene
//   finished  the last scene has ended
//
// `travelTime` gives the milliseconds a trip to a scene takes from where the view
// is when it starts.
//
// In manual mode (reduced motion) nothing travels or advances with time: each
// scene is shown already arrived, and only next() moves on.
export function createTourDirector({ scenes, travelTime = (scene) => scene.travel, manual = false, onChange = () => {} }) {
  let state = "ready", index = 0, elapsed = 0, travel = 0;

  function change(next) { state = next; onChange(); }
  function enter(sceneIndex) {
    index = sceneIndex;
    travel = travelTime(scenes[index]);
    elapsed = manual ? travel : 0;
    change(manual ? "paused" : "playing");
  }
  function next() {
    if (state === "ready" || state === "finished") return;
    if (index < scenes.length - 1) enter(index + 1);
    else change("finished");
  }

  return {
    get state() { return state; },
    get index() { return index; },
    get scene() { return scenes[index]; },
    get manual() { return manual; },
    /** 0 when leaving for the scene, 1 once there. */
    get progress() {
      return travel > 0 ? Math.min(1, elapsed / travel) : 1;
    },
    /** How much of the stop on the scene has gone by, 0..1. */
    get rest() {
      const { hold } = scenes[index];
      return manual || !hold ? 0 : Math.max(0, Math.min(1, (elapsed - travel) / hold));
    },
    start() { if (scenes.length) enter(0); },
    pause() { if (state === "playing") change("paused"); },
    resume() {
      if (state === "free") enter(index);
      else if (state === "paused" && !manual) change("playing");
    },
    next,
    /** Also from the end of the tour; on the first scene there is nowhere to go. */
    previous() { if (state !== "ready" && index > 0) enter(index - 1); },
    /** The visitor moved the view: stop at once and leave it to them. */
    interrupt() { if (state === "playing" || state === "paused") change("free"); },
    setManual(value) {
      if (manual === value) return;
      manual = value;
      if (state === "playing" || state === "paused") {
        if (manual) elapsed = travel;
        change("paused");
      }
    },
    tick(delta) {
      if (state !== "playing") return;
      elapsed += delta;
      if (elapsed >= travel + scenes[index].hold) next();
    },
  };
}
