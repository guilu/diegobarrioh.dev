// Offers the guided tour to someone who has opened the page and not touched it.
// Moving the mouse only restarts the wait; scrolling, clicking or typing means
// the visitor is already busy, so the offer is withdrawn for this page view.
export function initTourInvite({ window, document }) {
  const offer = document.querySelector("[data-tour-offer]");
  if (!offer) return;
  const idle = Number(offer.dataset.idle) || 6000;
  const options = { passive: true, capture: true };
  let timer, pressed = false;

  const stop = () => {
    window.clearTimeout(timer);
    offer.hidden = true;
    window.removeEventListener("scroll", onScroll, options);
    window.removeEventListener("pointerdown", onPress, options);
    window.removeEventListener("keydown", onKey, options);
    window.removeEventListener("pointermove", wait, options);
    window.removeEventListener("pointerup", onRelease, options);
    window.removeEventListener("pointercancel", onRelease, options);
  };
  const wait = () => {
    if (!offer.hidden) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { offer.hidden = false; }, idle);
  };
  // Answering the cookie banner is not browsing: keep waiting after it.
  const inBanner = (event) => Boolean(event.target?.closest?.("[data-consent-banner]"));
  const onPress = (event) => {
    pressed = Boolean(event.target?.closest?.("[data-tour-offer]"));
    if (inBanner(event)) wait();
    else if (!pressed) stop();
  };
  // A finger often nudges the page while tapping. Hiding the button at that
  // moment would hand the tap to whatever link is underneath.
  const onScroll = () => { if (!pressed) stop(); };
  const onRelease = () => window.setTimeout(() => { pressed = false; }, 500);
  // Once the offer is on screen the keyboard is a way to reach it.
  const onKey = (event) => {
    if (!offer.hidden) {
      if (event.key === "Escape") stop();
      return;
    }
    if (inBanner(event)) wait();
    else stop();
  };

  window.addEventListener("scroll", onScroll, options);
  window.addEventListener("pointerdown", onPress, options);
  window.addEventListener("keydown", onKey, options);
  window.addEventListener("pointermove", wait, options);
  window.addEventListener("pointerup", onRelease, options);
  window.addEventListener("pointercancel", onRelease, options);
  // The start button, "not now" or the shade around them: all close the offer.
  // On click and not before, or the page below would receive the tap.
  offer.addEventListener("click", stop);
  wait();
}
