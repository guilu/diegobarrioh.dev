// A small movement while pressing a link is usually hand jitter, not a drag.
// Keep camera dragging available on controls when the movement is intentional.
export function hasRoomDragStarted(distance, { button, interactive }) {
  const threshold = button === 0 && interactive ? 12 : 5;
  return distance >= threshold;
}
