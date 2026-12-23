// ATLAS's face, the same one as in the real ATLAS: an orb built from small cubes, with the logo's eyes
// and colours. This file decides where every cube is and how bright; atlas-face-scene.ts only draws it.
// Units: the orb is 10 across. x right, y up, z towards the viewer.

export type Mood = 'listen' | 'think' | 'speak' | 'pause';

type Rgb = readonly [number, number, number];
/** A hex colour as linear light, which is what three.js shades with. */
const linear = (hex: string): Rgb => {
  const part = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return [part(1), part(3), part(5)];
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (k: number) => Math.min(1, Math.max(0, k));
const blend = (a: Rgb, b: Rgb, k: number): Rgb => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// The logo's ice colours, left to right
const WHITE = linear('#ffffff');
const PALE = linear('#cce9ff');
const ICE = linear('#7fb2f0');
const DEEP = linear('#1c3560');
const GREY = linear('#6b7280');
const ice = (k: number): Rgb => (k < 0.4 ? blend(WHITE, PALE, k / 0.4) : blend(PALE, ICE, (k - 0.4) / 0.6));

/** The orb's radius, the distance from one cube to the next, and a cube's size: half the step is air. */
export const RADIUS = 5;
export const STEP = 0.42;
const CUBE = 0.21;

export type Cube = {
  kind: 'orb' | 'eye' | 'dust';
  x: number;
  y: number;
  z: number;
  size: number;
  color: Rgb;
  /** Distance from the middle of the picture. */
  r: number;
  /** Orb: 0 at the front, where the eyes are, 1 at the rim and behind. */
  edge: number;
  /** A random number of its own, 0 to 1, so cubes do not move in step. */
  own: number;
  /** Where it flies in from when voice mode starts. */
  from: Rgb;
  /** Orb: the direction it moves out in, its angle around the picture, and its place in the orbit. */
  out: Rgb;
  angle: number;
  orbit: number;
  /** Eye: the middle of its eye. */
  eye: number;
};

export function buildFace(random: () => number = Math.random): Cube[] {
  const cubes: Cube[] = [];
  const add = (kind: Cube['kind'], x: number, y: number, z: number, size: number, color: Rgb, more: Partial<Cube> = {}) => {
    // Fly in from a ball about the size of the picture, so none is cut off at its edge
    const a = random() * Math.PI * 2;
    const d = 2 + random() * 4.5;
    cubes.push({ kind, x, y, z, size, color, r: Math.hypot(x, y), own: random(), from: [Math.cos(a) * d, Math.sin(a) * d, (random() - 0.5) * 12], edge: 0, out: [0, 0, 0], angle: 0, orbit: 0, eye: 0, ...more });
  };
  // The orb: every cube of a grid that lies on the surface of a ball
  const n = Math.ceil(RADIUS / STEP);
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      for (let k = -n; k <= n; k++) {
        const [x, y, z] = [i * STEP, j * STEP, k * STEP];
        const d = Math.hypot(x, y, z);
        // None at the back: they would show through the gaps and fill them up again
        if (Math.abs(d - RADIUS) > STEP / 2 || z < -1) continue;
        // Deep blue around the eyes, the logo's white to ice towards the rim
        const edge = z < 0 ? 1 : clamp((Math.hypot(x, y) / RADIUS - 0.45) / 0.5);
        add('orb', x, y, z, CUBE, blend(DEEP, ice(x / (2 * RADIUS) + 0.5), edge ** 1.6), { edge, out: [x / d, y / d, z / d], angle: Math.atan2(y, x), orbit: random() });
      }
    }
  }
  for (const eye of [-1.5, 1.5]) {
    // An upright oval, in finer cubes so its edge looks round
    for (let i = -3; i <= 3; i++) {
      for (let j = -5; j <= 5; j++) if ((i / 3.4) ** 2 + (j / 5.5) ** 2 <= 1) add('eye', i * 0.18, j * 0.175, 0, 0.145, WHITE, { eye });
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = random() * Math.PI * 2;
    const d = 5.9 + random() * 0.9;
    add('dust', Math.cos(a) * d, Math.sin(a) * d, (random() - 0.5) * 5, 0.05 + random() * 0.05, ice(random()));
  }
  return cubes;
}

/** Everything that changes from one picture to the next. */
export type Pose = {
  /** The face's own clock and the time since it appeared, in seconds. */
  t: number;
  age: number;
  /** How much of each mood shows; they cross-fade. */
  w: Record<Mood, number>;
  /** Smoothed loudness, 0 to 1. */
  level: number;
  /** How open the eyes are: 1 is normal, 0 closed. */
  lid: number;
  /** Where the eyes look, -1 to 1 each way, y up. It looks around by itself; it does not follow the cursor. */
  look: { x: number; y: number };
  /** The chest, so to speak: -1 breathed out to 1 breathed in. */
  breath: number;
  /** Runs at an uneven pace, for patterns that should not visibly repeat. */
  flow: number;
  /** Where the band of light is, from -13 (before the orb) to 13 (past it). */
  shine: number;
  /** 1 while muted. */
  dim: number;
  /** The whole head: turn (radians) and height. */
  head: { x: number; y: number; z: number; up: number };
};

export type Input = { mood: Mood; muted: boolean; level: number; reduced: boolean };

/** The furthest a cube moves out while ATLAS speaks, however loud: about a seventh of the orb's width. */
export const MAX_PUSH = 0.75;

/** A value that wanders between -1 and 1 without ever repeating: smooth steps between random points. */
function wander(random: () => number): (dt: number, perSecond: number) => number {
  let [from, to, k, pace] = [0, random() * 2 - 1, 0, 1];
  return (dt, perSecond) => {
    k += dt * perSecond * pace;
    if (k >= 1) [from, to, k, pace] = [to, random() * 2 - 1, 0, 0.6 + random() * 0.9];
    return from + (to - from) * k * k * (3 - 2 * k);
  };
}

/** A value pulled to its target like a weight on a spring, so it overshoots a little and settles. */
function spring(stiff: number) {
  const s = { at: 0, speed: 0, to: 0, step(dt: number) {
    s.speed += ((s.to - s.at) * stiff - s.speed * 1.5 * Math.sqrt(stiff)) * dt;
    s.at += s.speed * dt;
    return s.at;
  } };
  return s;
}

/**
 * Moves the pose on by one picture. The orb behaves instead of swaying: it is mostly
 * still, glances somewhere at random moments with the eyes first and the head after, nods with the voice,
 * and breathes unevenly. reduced: the visitor's "reduce motion" setting.
 */
export function createMotion(random: () => number = Math.random): (dt: number, input: Input) => Pose {
  const pose: Pose = { t: 0, age: 0, w: { listen: 1, think: 0, speak: 0, pause: 0 }, level: 0, lid: 0, look: { x: 0, y: 0 }, breath: 0, flow: 0, shine: 13, dim: 0, head: { x: 0, y: 0, z: 0, up: 0 } };
  const between = (a: number, b: number) => a + random() * (b - a);
  const either = () => (random() < 0.5 ? -1 : 1);
  const [pitch, yaw, tilt] = [spring(38), spring(30), spring(16)];
  const [driftX, driftY, pace] = [wander(random), wander(random), wander(random)];
  let gaze = { x: 0, y: 0 };
  let nextGlance = 2;
  let blink = 0;
  let nextBlink = 3;
  let nextShine = 4;
  let nextNod = 0;
  let breathing = 0;
  let usual = 0; // the loudness of the last second or so, to notice a stressed word
  let last: Mood = 'listen';

  /** Choose where to look next, and for how long. */
  function glance(mood: Mood, t: number): void {
    const before = gaze;
    if (mood === 'think') {
      // Up and to a side, like someone working something out
      gaze = { x: either() * between(0.35, 1), y: between(-0.1, 0.9) };
      nextGlance = t + between(0.7, 2.2);
    } else if (random() < (mood === 'speak' ? 0.6 : 0.7)) {
      // Mostly at the visitor, never at exactly the same spot
      gaze = { x: between(-0.12, 0.12), y: between(-0.08, 0.1) };
      nextGlance = t + between(1.4, 5);
    } else {
      // A short look aside
      gaze = { x: either() * between(0.3, 0.75), y: between(-0.45, 0.35) };
      nextGlance = t + between(0.4, 1.3);
    }
    // The head tilts now and then, most while it listens
    if (random() < 0.5) tilt.to = between(-1, 1) * (mood === 'listen' ? 0.11 : 0.06);
    // People often blink while their eyes jump
    if (Math.abs(gaze.x - before.x) > 0.5 && random() < 0.5) blink = 1;
  }

  return (dt, { mood, muted, level, reduced }) => {
    const ease = (rate: number) => 1 - Math.exp(-dt * rate);
    // Reduced motion: no flying in, moving or blinking; only moods and loudness show
    pose.age = reduced ? 99 : pose.age + dt;
    const { w } = pose;
    for (const k of Object.keys(w) as Mood[]) w[k] += ((k === mood ? 1 : 0) - w[k]) * ease(4);
    // Quick to rise, slower to fall, like a level meter
    const target = muted || mood === 'pause' || mood === 'think' ? 0 : clamp(level) * (reduced ? 0.4 : 1);
    pose.level += (target - pose.level) * ease(target > pose.level ? 20 : 7);
    pose.dim += ((muted ? 1 : 0) - pose.dim) * ease(5);

    if (!reduced) {
      const t = (pose.t += dt);
      const asleep = mood === 'pause';
      if (mood !== last) {
        // React to a change at once: look up when the visitor may talk, look away to think
        last = mood;
        nextGlance = t + between(0.05, 0.3);
      }
      if (asleep) {
        gaze = { x: 0, y: 0 };
        tilt.to = 0.05;
      } else if (t > nextGlance) glance(mood, t);
      // The eyes jump there, the head comes after and only part of the way
      pose.look.x += (gaze.x - pose.look.x) * ease(22);
      pose.look.y += (gaze.y - pose.look.y) * ease(22);
      yaw.to = gaze.x * 0.2 + driftX(dt, 0.35) * 0.035 * (1 - w.pause);
      pitch.to = -gaze.y * 0.16 + driftY(dt, 0.3) * 0.03 * (1 - w.pause) + w.pause * 0.2;

      // A stressed word gives a small nod: ATLAS's own while it speaks, a quieter one while it listens
      usual += (pose.level - usual) * ease(1.5);
      if (pose.level > usual + 0.16 && t > nextNod) {
        const force = w.speak * between(0.35, 0.9) + w.listen * (random() < 0.4 ? between(0.2, 0.45) : 0);
        pitch.speed += force * (random() < 0.8 ? 1 : -0.7);
        yaw.speed += between(-0.35, 0.35) * w.speak;
        nextNod = t + between(0.25, 1.1);
      }
      pose.head.x = pitch.step(dt);
      pose.head.y = yaw.step(dt);
      pose.head.z = tilt.step(dt);

      // Breathing: slow and deep asleep, quicker while speaking, never on an exact beat
      const uneven = pace(dt, 0.5);
      pose.flow += dt * (1 + 0.45 * uneven) * (1 + pose.level * 0.6);
      breathing += dt * (1 + 0.3 * uneven) * (asleep ? 1.1 : 1.6 + w.speak * 0.7);
      pose.breath = Math.sin(breathing);
      pose.head.up = pose.breath * (0.05 + w.pause * 0.04);

      if (t > nextBlink) {
        blink = 1;
        // Now and then twice in a row
        nextBlink = t + (random() < 0.2 ? 0.28 : between(1.6, 6));
      }
      pose.shine += dt * 9;
      if (t > nextShine) {
        pose.shine = -13;
        nextShine = t + between(6, 18);
      }
    }
    blink = Math.max(0, blink - dt * 6.5);
    // The eyes open once the face is there; wider while listening, narrower while speaking or thinking
    pose.lid = (1 - Math.sin(blink * Math.PI) * 0.94) * clamp((pose.age - 1.3) * 4) * mix(1, 0.6, w.think) * mix(1, 0, w.pause) * (1 + pose.level * (0.25 * w.listen - 0.28 * w.speak));
    return pose;
  };
}

/** Write every cube's 4 x 4 matrix (16 numbers, column by column) and colour (3 numbers) for one pose. */
export function placeCubes(cubes: Cube[], pose: Pose, matrices: Float32Array, colors: Float32Array): void {
  const { t, w, level, look, flow } = pose;
  for (let i = 0; i < cubes.length; i++) {
    const c = cubes[i]!;
    let { x, y, z, size } = c;
    let tall = 1; // height against width, for closing eyes
    let light = 1;
    let turnX = 0;
    let turnY = 0;
    let tint = 0; // orb only: how far towards ice
    if (c.kind === 'orb') {
      // Ripples run in towards the eyes while listening, and out from them while speaking
      const wave = Math.max(0, Math.sin(c.r * 2 + t * (w.listen > 0.5 ? 7 : -7))) * level;
      // Speaking: spikes around the rim like a sound meter; the cubes near the eyes hardly move
      const bar = level * (0.2 + 0.8 * Math.abs(Math.sin(c.angle * 3 + flow * 2.9) + Math.sin(c.angle * 5 - flow * 4.3) * 0.6));
      const push =
        w.speak * Math.tanh(bar * (0.7 + c.own * 0.9)) * MAX_PUSH * c.edge +
        w.listen * wave * 0.4 * (0.3 + 0.7 * c.edge) +
        pose.breath * 0.06;
      x += c.out[0] * push;
      y += c.out[1] * push;
      z += c.out[2] * push;
      const scan = Math.max(0, 1 - Math.abs(c.y - Math.sin(flow * 2.2) * 4.6) * 0.9) * w.think;
      light = 0.9 + 0.12 * Math.sin(t * 0.9 + c.own * 6.3) + wave * 1.1 + scan * 1.2 + bar * 0.35 * w.speak * c.edge;
      light += Math.max(0, 1 - Math.abs(c.x + c.y - pose.shine) * 0.5) * 0.5 * (1 - w.pause);
      tint = clamp((wave * 0.7 + scan * 0.7) * (1 - c.edge));
      // Thinking: the orb draws in, and every third cube leaves it for one of two crossing orbits
      if (c.own < 0.33) {
        const orbit = clamp(w.think * 1.6 - c.own * 1.8);
        const way = i % 2 ? 1 : -1;
        const a = (c.orbit * Math.PI * 2 + t * 1.5) * way;
        const radius = 5.4 + Math.sin(c.own * 120) * 0.35;
        // One passes in front above the eyes, the other below them
        const tilt = way > 0 ? 1.1 : -0.95;
        x = mix(x, Math.cos(a) * radius, orbit);
        y = mix(y, Math.sin(a) * radius * Math.cos(tilt) + Math.sin(c.own * 300) * 0.2, orbit);
        z = mix(z, Math.sin(a) * radius * Math.sin(tilt), orbit);
        turnX = orbit * (t * 1.6 + c.own * 18);
        turnY = orbit * (t * 1.2 + c.own * 27);
        size *= mix(1, 0.45 + c.own, orbit);
        light += orbit * (0.2 + Math.max(0, Math.sin(a * 2 - t * 3)) * 0.5);
        tint = Math.max(tint, orbit * (1 - c.edge));
      } else {
        const small = 1 - 0.26 * w.think;
        x *= small;
        y *= small;
        z *= small;
        size *= small;
      }
    } else if (c.kind === 'eye') {
      const lid = Math.max(0.06, pose.lid);
      x = c.eye * (1 - 0.2 * w.think) + c.x * (1 + w.pause * 0.35 + level * 0.12 * w.speak) + look.x * 0.45;
      y = c.y * lid + look.y * 0.4 - w.pause * 0.3;
      // Just in front of the orb's surface, which draws in while thinking
      z = Math.sqrt(RADIUS ** 2 - 1.5 ** 2) * (1 - 0.26 * w.think) + 0.45;
      tall = Math.max(0.3, Math.min(1, lid * 1.1));
      light = 1.25;
    } else {
      x += Math.sin(t * 0.3 + c.own * 9) * 0.3;
      y += Math.cos(t * 0.25 + c.own * 7) * 0.3;
      turnX = turnY = t * 0.4 + c.own * 6;
      size *= 1 + level * 1.2;
      light = 0.35 + 0.3 * Math.sin(t + c.own * 6.3) + level * 0.6;
    }
    // Flying in, the middle first
    const k = clamp((pose.age - c.r * 0.07 - c.own * 0.35) / 1.15);
    if (k < 1) {
      const done = 1 - (1 - k) ** 4;
      x = mix(c.from[0], x, done);
      y = mix(c.from[1], y, done);
      z = mix(c.from[2], z, done);
      turnX += (1 - done) * 7;
      turnY += (1 - done) * 6;
      size *= clamp(k * 3);
    }
    if (c.kind !== 'dust') y -= w.pause * 0.2;

    // Rotation around x, then y, times the size of each side
    const [cosX, sinX, cosY, sinY] = [Math.cos(turnX), Math.sin(turnX), Math.cos(turnY), Math.sin(turnY)];
    const high = size * tall;
    const m = i * 16;
    matrices[m] = cosY * size;
    matrices[m + 1] = sinX * sinY * size;
    matrices[m + 2] = -cosX * sinY * size;
    matrices[m + 4] = 0;
    matrices[m + 5] = cosX * high;
    matrices[m + 6] = sinX * high;
    matrices[m + 8] = sinY * size;
    matrices[m + 9] = -sinX * cosY * size;
    matrices[m + 10] = cosX * cosY * size;
    matrices[m + 12] = x;
    matrices[m + 13] = y;
    matrices[m + 14] = z;
    matrices[m + 15] = 1;

    // Paused fades to grey, muted to dark
    const grey = w.pause * (c.kind === 'orb' ? 0.35 + 0.35 * c.edge : 0.7);
    const bright = Math.max(0, light) * (1 - w.pause * 0.35) * (1 - pose.dim * 0.7);
    for (let j = 0; j < 3; j++) colors[i * 3 + j] = mix(mix(c.color[j]!, ICE[j]!, tint), GREY[j]!, grey) * bright;
  }
}
