/**
 * How a selection moves when it is made of water.
 *
 * The edge that faces the target runs straight there, the one behind follows
 * later and wobbles once, so the drop stretches on its way and gathers itself
 * on arrival. Everything is sampled into transform keyframes: those run on the
 * compositor and stay smooth while the app is busy rendering the new tab.
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const FRAMES = 28;
/** A drop can only stretch so far before it has to let go. */
const MAX_STRETCH = 2.5;
const LEAD = 13;
const LAG = 6.7;
const DAMPING = 0.82;

const front = (t: number) => 1 - Math.exp(-LEAD * t) * (1 + LEAD * t);
const tail = (t: number) => {
  const wd = LAG * Math.sqrt(1 - DAMPING * DAMPING);
  return 1 - Math.exp(-DAMPING * LAG * t) * (Math.cos(wd * t) + ((DAMPING * LAG) / wd) * Math.sin(wd * t));
};

/** Start and size along one axis at time t, and how far the drop is stretched there. */
function along(from: number, fromSize: number, to: number, toSize: number, t: number) {
  const forward = to > from;
  const startAt = forward ? tail(t) : front(t);
  const endAt = forward ? front(t) : tail(t);
  let start = from + (to - from) * startAt;
  let end = from + fromSize + (to + toSize - from - fromSize) * endAt;

  const natural = fromSize + (toSize - fromSize) * front(t);
  const longest = natural * MAX_STRETCH;
  if (end - start > longest) {
    if (forward) start = end - longest;
    else end = start + longest;
  }
  const size = Math.max(end - start, natural * 0.7);
  return { start, size, stretch: size / natural };
}

/** Water keeps its volume: what it gains in length it loses in width. */
const squeeze = (stretch: number) => 1 - Math.min(Math.max(stretch - 1, 0) * 0.09, 0.14);

/**
 * Keyframes for an element that rests at `to` and looks as if it had been at
 * `from`. `at` turns a position into a transform; the origin is the top left.
 */
export function pour(from: Box, to: Box, at: (x: number, y: number) => string): Keyframe[] {
  return Array.from({ length: FRAMES + 1 }, (_, i) => {
    if (i === FRAMES) return { transform: `${at(to.x, to.y)} scale(1, 1)` };
    const t = i / FRAMES;
    const across = along(from.x, from.w, to.x, to.w, t);
    const down = along(from.y, from.h, to.y, to.h, t);
    const w = across.size * squeeze(down.stretch);
    const h = down.size * squeeze(across.stretch);
    const x = across.start + (across.size - w) / 2;
    const y = down.start + (down.size - h) / 2;
    return { transform: `${at(x, y)} scale(${(w / to.w).toFixed(4)}, ${(h / to.h).toFixed(4)})` };
  });
}

/** Longer ways take a little longer, never long enough to wait for. */
export function pourDuration(from: Box, to: Box): number {
  return 460 + Math.min(Math.hypot(to.x - from.x, to.y - from.y) * 0.3, 160);
}

/**
 * Jelly: let go of, a surface swings from how far it was pressed in back to its
 * shape, narrow while it is tall and wide while it is flat. The swing is a few
 * pixels whatever the size, so a wide row does not wobble more than a button.
 */
export function jelly(width: number, height: number, pressed: number): Keyframe[] {
  const x = Math.min(0.05, 4.5 / width);
  const y = Math.min(0.1, 4 / height);
  return Array.from({ length: 29 }, (_, i) => {
    const t = i / 28;
    if (i === 28) return { scale: "1 1" };
    const fade = Math.exp(-4.8 * t);
    const back = (pressed - 1) * Math.cos(12.5 * t);
    const swing = Math.sin(12.5 * t);
    return { scale: `${(1 + fade * (back - x * swing)).toFixed(4)} ${(1 + fade * (back + y * swing)).toFixed(4)}` };
  });
}
