// Links and controls keep their normal primary-button interaction. A right
// drag can still pan the scene from anywhere, including over a link.
export function hasRoomDragStarted(distance, { button, interactive }) {
  if (button === 0 && interactive) return false;
  return distance >= 5;
}
