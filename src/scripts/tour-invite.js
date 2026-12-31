// Offers the guided tour to someone who has opened the page and not touched it.
// Moving the mouse only restarts the wait; scrolling, clicking or typing means
// the visitor is already busy, so the offer is withdrawn for this page view.
export function initTourInvite({ window, document }) {
  const button = document.querySelector("[data-tour-invite]");
  if (!button) return;
  const idle = Number(button.dataset.idle) || 6000;
  const options = { passive: true, capture: true };
  let timer;

  const stop = () => {
    window.clearTimeout(timer);
    button.hidden = true;
    window.removeEventListener("scroll", stop, options);
    window.removeEventListener("pointerdown", onPress, options);
    window.removeEventListener("keydown", onKey, options);
    window.removeEventListener("pointermove", wait, options);
  };
  const wait = () => {
    if (!button.hidden) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { button.hidden = false; }, idle);
  };
  // Answering the cookie banner is not browsing: keep waiting after it.
  const inBanner = (event) => Boolean(event.target?.closest?.("[data-consent-banner]"));
  const onPress = (event) => {
    if (inBanner(event)) wait();
    else if (!event.target?.closest?.("[data-tour-invite]")) stop();
  };
  // Once the offer is on screen the keyboard is a way to reach it.
  const onKey = (event) => {
    if (!button.hidden) return;
    if (inBanner(event)) wait();
    else stop();
  };

  window.addEventListener("scroll", stop, options);
  window.addEventListener("pointerdown", onPress, options);
  window.addEventListener("keydown", onKey, options);
  window.addEventListener("pointermove", wait, options);
  button.addEventListener("click", stop);
  wait();
}
