export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
export function formatTime(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(safe / 60)).padStart(2, "0") + ":" + String(safe % 60).padStart(2, "0");
}
export function safeZoneRadius(elapsed, duration = 180, start = 46, end = 13) {
  const progress = clamp(elapsed / duration, 0, 1);
  return start + (end - start) * progress;
}
export function distance2D(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
