/**
 * The shape each reason's ribbon makes, in page order. Each is one unbroken run, so a ribbon can
 * flow in from the left, make it, and flow out to its line in the list. Drawn on a 400 × 400
 * sheet with the middle at 0 0.
 */
export type Spot = {
  x: number;
  y: number;
  /** Lucide icon (24 × 24) shown at the spot; without one it is a small open dot. */
  icon?: string;
  /** Filled in rather than open. */
  solid?: boolean;
  /** Size, as a share of the usual dot. */
  size?: number;
  /** A ring this large instead of a dot. */
  ring?: number;
  /** 0 to 1; left out means fully there. */
  show?: number;
};
export type Shape = {
  /**
   * Where a thread is. `s` runs 0 to 1 along the shape, `u` is the thread's fixed place across the
   * ribbon and `e` its place now as the silk turns (both -1 to 1). Writes x, y and how near it is
   * (0 at the back, 1 in front; -1 where it is not drawn) into `out`.
   */
  at: (out: Float32Array, s: number, u: number, e: number, time: number) => void;
  /** How much the ribbon turns over along the shape. */
  twist: number;
  spots?: (time: number) => Spot[];
};

const TAU = Math.PI * 2;
const SAMPLES = 900;

/**
 * A ribbon laid along a drawn path, or several in turn, `half` its width to either side. A path that
 * starts with "!" is laid the other way up, to meet one drawn in the opposite direction. `move` can
 * shift each point as time passes, knowing which path it is on.
 */
function along(d: string | string[], half: number, twist: number, move?: (out: Float32Array, run: number, time: number) => void): Shape {
  const paths = (Array.isArray(d) ? d : [d]).map((one) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', one.replace('!', ''));
    return path;
  });
  const total = paths.reduce((sum, p) => sum + p.getTotalLength(), 0);
  const runs = paths.map((path, r) => {
    const length = path.getTotalLength();
    const side = d[r].startsWith('!') ? -half : half;
    const points = Array.from({ length: SAMPLES + 1 }, (_, k) => path.getPointAtLength((length * k) / SAMPLES));
    // Each point, and the way across the ribbon there: x, y, across x, across y
    const line = new Float32Array((SAMPLES + 1) * 4);
    points.forEach((point, k) => {
      const before = points[Math.max(0, k - 3)], after = points[Math.min(SAMPLES, k + 4)];
      const dx = after.x - before.x, dy = after.y - before.y;
      const len = Math.hypot(dx, dy) || 1;
      line.set([point.x, point.y, (-dy / len) * side, (dx / len) * side], k * 4);
    });
    return { share: length / total, line };
  });
  // Between two paths the ribbon goes unseen for a moment.
  const gap = 0.014;
  const drawn = 1 - gap * (runs.length - 1);
  return {
    twist,
    at: (out, s, _u, e, time) => {
      let i = 0, from = 0;
      while (i < runs.length - 1 && s > from + runs[i].share * drawn + gap) from += runs[i++].share * drawn + gap;
      const within = (s - from) / (runs[i].share * drawn);
      const hidden = within > 1 && i < runs.length - 1;
      const { line } = runs[hidden ? i + 1 : i];
      const f = hidden ? 0 : Math.min(1, within) * SAMPLES;
      const k = Math.min(SAMPLES - 1, Math.floor(f));
      const n = k * 4, t = f - k;
      out[0] = line[n] + (line[n + 4] - line[n]) * t + line[n + 2] * e;
      out[1] = line[n + 1] + (line[n + 5] - line[n + 1]) * t + line[n + 3] * e;
      out[2] = hidden ? -1 : 1;
      move?.(out, hidden ? i + 1 : i, time);
    },
  };
}

/** Performance: columns that climb, the last one all the way up to the list. */
const columns = () => along(
  'M-214 176H-172A20 20 0 0 0 -152 156V112A36 36 0 0 1 -80 112V156A18 18 0 0 0 -44 156V34A36 36 0 0 1 28 34V156A18 18 0 0 0 64 156V-54A36 36 0 0 1 136 -54V156A18 18 0 0 0 172 156V-150',
  12, 5,
);

/** Custom strategy: a puzzle piece, cut to fit. It ends along its own top edge, so no twist. */
const puzzle = () => along(
  'M-190 -168H76Q108 -168 108 -136V-74C108 -48 126 -66 148 -66A44 44 0 1 1 148 22C126 22 108 4 108 30V92Q108 124 76 124H14C-12 124 6 142 6 164A44 44 0 1 1 -82 164C-82 142 -64 124 -90 124H-152Q-184 124 -184 92V30C-184 4 -166 22 -144 22A44 44 0 1 0 -144 -66C-166 -66 -184 -48 -184 -74V-136Q-184 -168 -152 -168H76',
  15, 0,
);

/** ROI: a funnel. Leads fall in at the top, and what comes out of it runs on to the list. */
const funnel = (): Shape => {
  const turns = 7;
  const [top, foot] = [-132, 186];
  // Each turn is as deep as the ribbon is wide, so the threads close up into one surface.
  const deep = (foot - top) / turns / 2;
  const wide = (y: number) => 19 + 184 * Math.pow(Math.min(1.1, Math.max(0, 1 - (y - top) / 226)), 1.2);
  return {
    twist: 3,
    at: (out, s, u, e) => {
      const y = top + (foot - top) * s + (u * 0.92 + e * 0.08) * deep;
      // In along the far rim, and out of the spout the same way
      const turn = Math.PI * 1.5 + s * turns * TAU;
      const r = wide(y);
      out[0] = r * Math.cos(turn);
      out[1] = y + r * 0.25 * Math.sin(turn);
      out[2] = 0.5 + 0.5 * Math.sin(turn);
    },
    spots: (time) => [-96, 44, -22, 104, 4].map((x, k) => {
      const t = (time * 0.32 + k * 0.21) % 1;
      return { x: x * (1 - t * 0.45), y: -272 + 150 * t * t + 10 * t, solid: true, show: Math.min(1, t * 5, (1 - t) * 4) };
    }),
  };
};

/** Reporting: traffic over time, every thread a reading and the top one the result. */
const report = (): Shape => {
  const peaks = [[-150, 0.4, 36], [-60, 0.68, 38], [28, 0.52, 34], [110, 1, 36]];
  const tall = (k: number, time: number) => peaks[k][1] * (1 + 0.05 * Math.sin(time * 0.9 + k * 1.9));
  const level = (x: number, time: number) => peaks.reduce((sum, [c, , w], k) => sum + tall(k, time) * Math.exp(-(((x - c) / w) ** 2)), 0);
  const point = (x: number, share: number, time: number) => [x + (1 - share) * 26, 168 - share * 318 * level(x, time)];
  return {
    twist: 0,
    at: (out, s, u, _e, time) => {
      [out[0], out[1]] = point(-244 + 430 * s, (u + 1) / 2, time);
      out[2] = 1;
    },
    spots: (time) => peaks.map(([c]) => { const [x, y] = point(c, 1, time); return { x, y }; }),
  };
};

/** Optimisation: a loop without an end. */
const endless = () => along(
  Array.from({ length: 241 }, (_, k) => {
    const t = Math.PI + 0.6155 + (k / 240) * TAU;
    const [s, c] = [Math.sin(t), Math.cos(t)];
    return `${k ? 'L' : 'M'}${((200 * c) / (1 + s * s)).toFixed(2)} ${((372 * s * c) / (1 + s * s)).toFixed(2)}`;
  }).join(''),
  32, 7,
);

/** Search, ads, social, email, content and the website: the channels, clockwise from the right (outlines from Lucide). */
const ICONS = [
  'M21 21l-4.34-4.34M19 11A8 8 0 1 1 3 11A8 8 0 1 1 19 11',
  'M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14M8 6v8',
  'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5',
  'M22 7l-8.991 5.727a2 2 0 0 1-2.009 0L2 7M4 4H20A2 2 0 0 1 22 6V18A2 2 0 0 1 20 20H4A2 2 0 0 1 2 18V6A2 2 0 0 1 4 4',
  'M13 21h8M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
  'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20',
];

/** Channels: one ribbon that makes a loop for each and ties them all together. */
const channels = (): Shape => ({
  twist: 6,
  at: (out, s, _u, e) => {
    const t = Math.PI / 2 - s * TAU;
    const a = 118 - e * 5, b = 76 + e * 13;
    out[0] = a * Math.cos(t) + b * Math.cos(5 * t);
    out[1] = a * Math.sin(t) - b * Math.sin(5 * t);
    out[2] = 1;
  },
  spots: () => ICONS.map((icon, k) => ({ x: 142 * Math.cos((k * TAU) / 6), y: 142 * Math.sin((k * TAU) / 6), icon })),
});

/** Delivery: a browser window, with the job ticked off. */
const website = (): Shape => ({
  ...along([
    'M-196 -92H196V120Q196 156 160 156H-160Q-196 156 -196 120V-92',
    'M-72 34L-22 84L80 -22',
    'M-196 -92V-124Q-196 -160 -160 -160H160Q196 -160 196 -124V-92',
  ], 10, 0),
  spots: () => [-164, -136, -108].map((x) => ({ x, y: -126, solid: true })),
});

/** A page's blocks as [left, top, right, bottom], arranged three ways: its picture, its words and its button. */
const LAYOUTS = [
  [[-192, -86, 34, 172], [58, -86, 192, 66], [58, 90, 192, 172]],
  [[-192, -86, 192, 52], [-192, 76, -12, 172], [12, 76, 192, 172]],
  [[-28, -86, 192, 78], [-192, -86, -52, 172], [-28, 102, 192, 172]],
];
/** What the blocks hold (outlines from Lucide). */
const HELD = ['M2.5 19l6-8 4.5 5.5 3-3.5 5.5 6zM18 6.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0', 'M3 6h18M3 12h18M3 18h11', 'M4 12h16M14 6l6 6-6 6'];

/** Custom work: a website whose blocks keep moving into new layouts. */
const layout = (): Shape => {
  const header = [-192, -168, 192, -110];
  const blocks = LAYOUTS[0].map((b) => [...b]);
  let at = -1;
  const arrange = (time: number) => {
    if (time === at) return;
    at = time;
    const now = time / 2.5;
    const from = LAYOUTS[Math.floor(now) % 3], to = LAYOUTS[(Math.floor(now) + 1) % 3];
    blocks.forEach((block, b) => {
      // Each layout rests, then the blocks leave for the next one, one after another
      const t = Math.min(1, Math.max(0, ((now % 1) - 0.52 - b * 0.05) / 0.38));
      const eased = t * t * t * (t * (t * 6 - 15) + 10);
      for (let k = 0; k < 4; k++) block[k] = from[b][k] + (to[b][k] - from[b][k]) * eased;
    });
  };
  // Header, words, picture, button: the first is always at the left edge and the last at the right
  const runs = [[0, 0.27], [0.28, 0.49], [0.5, 0.79], [0.8, 1]];
  const R = 24;
  return {
    twist: 0,
    at: (out, s, _u, e, time) => {
      arrange(time);
      let i = 0;
      while (i < 3 && s > runs[i][1]) i++;
      // Between two blocks it waits, unseen, where the next one begins
      const hidden = s < runs[i][0];
      const [l, t, r, b] = [header, blocks[1], blocks[0], blocks[2]][i];
      const f = Math.max(0, (s - runs[i][0]) / (runs[i][1] - runs[i][0]));
      const off = 9 * e;
      const w = (r - l) / 2 - R, h = (b - t) / 2 - R, arc = (Math.PI / 2) * R;
      // Around a rounded block, from the middle of its left side and up
      let d = f * (w * 4 + h * 4 + arc * 4 + 8);
      let x: number, y: number;
      const corner = (cx: number, cy: number, turn: number) => {
        const angle = turn + d / R;
        x = cx + (R + off) * Math.cos(angle);
        y = cy + (R + off) * Math.sin(angle);
      };
      if (d < h) { x = -w - R - off; y = -d; }
      else if ((d -= h) < arc) corner(-w, -h, Math.PI);
      else if ((d -= arc) < w * 2) { x = -w + d; y = -h - R - off; }
      else if ((d -= w * 2) < arc) corner(w, -h, -Math.PI / 2);
      else if ((d -= arc) < h * 2) { x = w + R + off; y = -h + d; }
      else if ((d -= h * 2) < arc) corner(w, h, 0);
      else if ((d -= arc) < w * 2) { x = w - d; y = h + R + off; }
      else if ((d -= w * 2) < arc) corner(-w, h, Math.PI / 2);
      else { x = -w - R - off; y = h - (d - arc); }
      // The last one the other way about, to leave on the right
      out[0] = (l + r) / 2 + (i === 3 ? -x! : x!);
      out[1] = (t + b) / 2 + y!;
      out[2] = hidden ? -1 : 1;
    },
    spots: (time) => {
      arrange(time);
      return [
        ...[-164, -138, -112].map((x) => ({ x, y: -139, solid: true })),
        ...blocks.map(([l, t, r, b], k) => ({ x: (l + r) / 2, y: (t + b) / 2, icon: HELD[k], size: [1.7, 1.25, 0.95][k] })),
      ];
    },
  };
};

/** Conversions: a pointer, and the click that follows. It leaves along its own edge. */
const pointer = (): Shape => ({
  ...along('M-104 -150Q-104 -176 -84 -160L118 6Q138 24 112 28L30 38L82 142Q90 160 74 168L44 182Q28 190 20 172L-28 70L-82 122Q-104 142 -104 114V-140Q-104 -176 -84 -160L118 6', 13, 0),
  spots: (time) => [0, 0.5].map((late) => {
    const t = (time * 0.42 + late) % 1;
    return { x: -96, y: -160, ring: 14 + 74 * t, show: Math.min(1, t * 6) * (1 - t) };
  }),
});

/** Communication: a question and its answer. */
const bubbles = (): Shape => ({
  ...along([
    'M-150 -170H54Q92 -170 92 -132V-34Q92 4 54 4H-96L-146 48Q-160 58 -160 40V4Q-190 0 -190 -34V-132Q-190 -170 -150 -170H-60',
    'M14 44H154Q192 44 192 82V116Q192 150 164 154V182Q164 198 150 188L108 154H-6Q-44 154 -44 116V82Q-44 44 -6 44H154',
  ], 12, 0),
  spots: (time) => [
    ...[-104, -49, 6].map((x, k) => ({ x, y: -84 - 11 * Math.max(0, Math.sin(time * 3.2 - k * 0.8)), solid: true, size: 1.9 })),
    ...[18, 74, 130].map((x) => ({ x, y: 99, size: 1.2 })),
  ],
});

/** Support: a headset, with someone speaking at the other end. */
const headset = (): Shape => ({
  ...along([
    'M-148 20V-22A148 148 0 0 1 148 -22V20',
    'M-148 6H-122Q-98 6 -98 30V98Q-98 122 -122 122H-142Q-184 122 -184 82V46Q-184 6 -148 6',
    'M34 176H88Q148 176 148 118',
    'M116 122H142Q184 122 184 82V46Q184 6 142 6H122Q98 6 98 30V98Q98 122 122 122H142Q184 122 184 82V58',
  ], 12, 0),
  spots: (time) => [
    { x: 14, y: 176, solid: true, size: 2.6 },
    ...[0, 0.5].map((late) => {
      const t = (time * 0.42 + late) % 1;
      return { x: 14, y: 176, ring: 18 + 46 * t, show: Math.min(1, t * 6) * (1 - t) };
    }),
  ],
});

/** Shops, property, manufacturing, food, fitness and education (outlines from Lucide). */
const TRADES = [
  'M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05',
  'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  'M12 16h.01M16 16h.01M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2zM8 16h.01',
  'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7',
  'M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829zM2.5 21.5l1.4-1.4M20.1 3.9l1.4-1.4M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829zM9.6 14.4l4.8-4.8',
  'M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0zM22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5',
];

/** Industries: a globe, wound from one ribbon, and the trades that circle it. */
const globe = (): Shape => {
  const turns = 9;
  return {
    twist: 3,
    at: (out, s, u, e) => {
      const high = Math.min(1, Math.max(-1, -1 + 2 * s + (u * 0.6 + e * 0.1) / turns));
      const r = 148 * Math.sqrt(1 - high * high);
      const turn = Math.PI * 1.5 + s * turns * TAU;
      const x = r * Math.cos(turn), y = 142 * high + r * 0.24 * Math.sin(turn);
      // Leaning on its axis, as globes do
      out[0] = x * 0.955 - y * 0.296;
      out[1] = x * 0.296 + y * 0.955;
      out[2] = 0.5 + 0.5 * Math.sin(turn);
    },
    spots: (time) => TRADES.map((icon, k) => {
      const turn = (k * TAU) / 6 + time * 0.16;
      const near = Math.sin(turn);
      const x = 208 * Math.cos(turn), y = 142 * near;
      return { x: x * 0.955 + y * 0.296, y: -x * 0.296 + y * 0.955, icon, size: 0.92 + 0.16 * near, show: 0.82 + 0.18 * near };
    }),
  };
};

/** Track record: a rosette, its two tails hanging behind it. */
const rosette = (): Shape => {
  // The scalloped edge in two halves: in over the top, and out from under the bottom
  const half = (from: number, to: number) => 'M' + Array.from({ length: 91 }, (_, k) => {
    const turn = from + (k / 90) * (to - from);
    const r = 122 + 9 * Math.cos(turn * 12);
    return `${(r * Math.cos(turn)).toFixed(1)} ${(-52 + r * Math.sin(turn)).toFixed(1)}`;
  }).join('L');
  return {
    ...along([
      half(Math.PI, TAU + 0.04),
      'M-74 66L-108 190L-62 170L-30 200L-4 92',
      'M4 92L30 200L62 170L108 190L74 66',
      'M-36 -50L-10 -22L42 -80',
      half(Math.PI + 0.04, -0.04),
    ], 11, 0),
    spots: (time) => [0, 0.5].map((late) => {
      const t = (time * 0.3 + late) % 1;
      return { x: 0, y: -52, ring: 134 + 34 * t, show: Math.min(1, t * 6) * (1 - t) * 0.7 };
    }),
  };
};

/** Tailored strategy: the client's own plan on a clipboard, written in and ticked off a line at a time. */
const plan = (): Shape => {
  const rows = [-58, 26, 110];
  const board = along([
    'M-146 10V-118Q-146 -150 -114 -150H-66',
    'M-34 -176H34Q62 -176 62 -148V-142Q62 -118 38 -118H-38Q-62 -118 -62 -142V-148Q-62 -176 -34 -176H-20',
    ...rows.map((y, k) => `M-32 ${y}H${[104, 72, 92][k]}`),
    'M66 -150H114Q146 -150 146 -118V10',
    '!M-146 4V164Q-146 196 -114 196H114Q146 196 146 164V4',
  ], 11, 0);
  // Every six seconds: three lines arrive, stay a while, and make room for the next plan
  const done = (time: number, k: number) => {
    const t = (time + 3.4) % 6.4;
    const come = Math.min(1, Math.max(0, (t - 0.5 - k * 0.75) / 0.6));
    const go = Math.min(1, Math.max(0, (t - 5.7 - k * 0.08) / 0.4));
    return (1 - (1 - come) ** 3) * (1 - go);
  };
  return {
    twist: 0,
    at: (out, s, u, e, time) => {
      board.at(out, s, u, e, time);
      if (out[0] < -34 || out[0] > 110) return;
      const k = rows.findIndex((y) => Math.abs(out[1] - y) < 13);
      if (k >= 0) out[0] = -32 + (out[0] + 32) * (0.12 + 0.88 * done(time, k));
    },
    spots: (time) => rows.flatMap((y, k) => {
      const t = done(time, k);
      return [
        { x: -84, y, ring: 25 },
        ...(t > 0.02 ? [{ x: -84, y, icon: 'M5 12.5l4.5 4.5L19 7.5', solid: true, size: 0.98 * t }] : []),
      ];
    }),
  };
};

/** Audience: three people, the one in front in focus. */
const people = (): Shape => ({
  ...along([
    'M-198 108Q-198 26 -128 16',
    'M-104 -40A42 42 0 1 1 -188 -40A42 42 0 1 1 -104 -40V-30',
    'M-110 150Q-110 58 0 58Q110 58 110 150Q110 172 88 172H-88Q-110 172 -110 150V138',
    'M60 -52A60 60 0 1 1 -60 -52A60 60 0 1 1 60 -52V-42',
    'M128 16Q198 26 198 108',
    'M188 -40A42 42 0 1 0 104 -40A42 42 0 1 0 188 -40V-50',
  ], 11, 0),
  spots: (time) => [0, 0.5].map((late) => {
    const t = (time * 0.36 + late) % 1;
    return { x: 0, y: -52, ring: 76 + 46 * t, show: Math.min(1, t * 6) * (1 - t) };
  }),
});

/** Communication: a megaphone, and the word going out. */
const megaphone = (): Shape => ({
  ...along([
    'M-172 8V-28Q-172 -72 -128 -72H-92',
    'M-172 0V16Q-172 60 -128 60H-92',
    'M-104 60C-104 116 -92 148 -70 178Q-52 200 -28 184Q-8 168 -24 142C-40 116 -44 92 -44 60',
    'M-92 60V-72C-20 -72 38 -92 88 -132Q112 -148 112 -118V106Q112 136 88 120C38 80 -20 60 -92 60',
    'M112 -38Q142 -34 142 -4',
    'M112 30Q142 26 142 -8',
  ], 11, 0),
  spots: (time) => [0, 1, 2].map((k) => {
    const t = (time * 0.5 + k / 3) % 1;
    return { x: 158 + 46 * t, y: [-74, -6, 62][k] + [-24, 0, 24][k] * t, solid: true, size: 1.7, show: Math.min(1, t * 5) * (1 - t) * 1.4 };
  }),
});

/** Guidance: a compass whose needle keeps finding the way. */
const compass = (): Shape => {
  const dial = along('M-168 0A168 168 0 1 0 168 0A168 168 0 1 0 -168 0', 13, 0);
  // The needle, a slim diamond drawn around its middle
  const tip = 120, waist = 38;
  const corners = [[0, -tip], [waist, 0], [0, tip], [-waist, 0], [0, -tip]];
  return {
    twist: 0,
    at: (out, s, u, e, time) => {
      if (s < 0.58 || s > 0.91) {
        // Once around the dial, then the needle, and out along the dial's right side
        dial.at(out, s < 0.58 ? s / 0.58 : 0.41 + Math.max(0, (s - 0.92) / 0.08) * 0.09, u, e, time);
        if (s > 0.91 && s < 0.92) out[2] = -1;
        return;
      }
      const f = Math.min(3.999, Math.max(0, (s - 0.59) / 0.32) * 4);
      const k = Math.floor(f), t = f - k;
      const wide = 1 - 0.13 * (e + 1);
      const x = (corners[k][0] + (corners[k + 1][0] - corners[k][0]) * t) * wide;
      const y = (corners[k][1] + (corners[k + 1][1] - corners[k][1]) * t) * (1 - 0.06 * (e + 1));
      const turn = 0.72 + 0.34 * Math.sin(time * 0.9) + 0.12 * Math.sin(time * 2.3);
      out[0] = x * Math.cos(turn) - y * Math.sin(turn);
      out[1] = x * Math.sin(turn) + y * Math.cos(turn);
      out[2] = s < 0.59 || s > 0.91 ? -1 : y < 0 ? 1 : 0.45;
    },
    spots: () => [{ x: 0, y: 0, size: 1.5 }, ...[[0, -138], [138, 0], [0, 138], [-138, 0]].map(([x, y]) => ({ x, y, solid: true }))],
  };
};

/** Industries: a honeycomb, a trade in every cell around the brand. */
const honeycomb = (): Shape => {
  const cells = [[-128, 0], [-64, -111], [64, -111], [0, 0], [-64, 111], [64, 111], [128, 0]];
  const hexagon = ([x, y]: number[], mirrored: boolean) => {
    const points = Array.from({ length: 6 }, (_, k) => {
      const turn = -Math.PI / 2 + (k * TAU) / 6;
      return [x + 62 * Math.cos(turn), y + 62 * Math.sin(turn)];
    });
    // Rounded at every corner, from the middle of its left side (or its right)
    const order = mirrored ? [1, 0, 5, 4, 3, 2] : [5, 0, 1, 2, 3, 4];
    const mid = (a: number[], b: number[], t: number) => `${(a[0] + (b[0] - a[0]) * t).toFixed(1)} ${(a[1] + (b[1] - a[1]) * t).toFixed(1)}`;
    const ring = order.map((k) => points[k]);
    const start = mid(ring[5], ring[0], 0.5);
    return `M${start}${ring.map((p, k) => `L${mid(p, ring[(k + 5) % 6], 0.24)}Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, ring[(k + 1) % 6], 0.24)}`).join('')}L${mid(ring[5], ring[0], 0.7)}`;
  };
  const star = 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z';
  return {
    ...along(cells.map((cell, k) => hexagon(cell, k === 6)), 7, 0),
    spots: (time) => [
      { x: 0, y: 0, icon: star, size: 1.15 + 0.08 * Math.sin(time * 2.4) },
      ...[0, 1, 2, 4, 5, 6].map((c, k) => {
        // Each cell is picked out in turn
        const lit = Math.max(0, 1 - Math.abs((((time * 0.8 - k) % 6) + 6) % 6 - 0.5) * 2);
        return { x: cells[c][0], y: cells[c][1], icon: TRADES[k], size: 1 + 0.2 * lit };
      }),
    ],
  };
};

/** Turns a point about (cx, cy), and draws it in towards there by `scale`. */
const turnAbout = (out: Float32Array, cx: number, cy: number, angle: number, scale = 1) => {
  const x = (out[0] - cx) * scale, y = (out[1] - cy) * scale;
  out[0] = cx + x * Math.cos(angle) - y * Math.sin(angle);
  out[1] = cy + x * Math.sin(angle) + y * Math.cos(angle);
};

/** Automation: two gears, each turning the other. */
const gears = (): Shape => {
  const [big, small] = [{ x: -60, y: -42, r: 106, teeth: 12 }, { x: 0, y: 0, r: 106 * (8 / 12), teeth: 8 }];
  const lean = 0.66;
  small.x = big.x + (big.r + small.r + 2) * Math.cos(lean);
  small.y = big.y + (big.r + small.r + 2) * Math.sin(lean);
  const rim = (out: Float32Array, g: typeof big, angle: number, turned: number, off: number) => {
    const r = g.r + 13 * Math.tanh(2.6 * Math.cos(g.teeth * (angle - turned))) + off;
    out[0] = g.x + r * Math.cos(angle);
    out[1] = g.y + r * Math.sin(angle);
  };
  // Along the ribbon: the big gear, its hub, the small one's hub, the small gear
  const runs = [[0.012, 0.52], [0.53, 0.62], [0.63, 0.69], [0.7, 0.988]];
  return {
    twist: 0,
    at: (out, s, _u, e, time) => {
      out[2] = 1;
      const turned = time * 0.35;
      // A tooth of one always meets a gap in the other
      const other = lean + Math.PI + (big.teeth * (lean - turned) - Math.PI) / small.teeth;
      if (s < 0.012 || s > 0.988) {
        // It joins and leaves at a place that stays still while the teeth go by
        const g = s < 0.5 ? big : small, side = s < 0.5 ? -1 : 1;
        out[0] = g.x + side * (g.r + 19 + 6 * e);
        out[1] = g.y + (s < 0.5 ? 0.006 - s : 0.994 - s) * 700;
        return;
      }
      let i = 0;
      while (i < 3 && s > runs[i][1]) i++;
      if (s < runs[i][0]) out[2] = -1;
      const f = Math.max(0, (s - runs[i][0]) / (runs[i][1] - runs[i][0])) * TAU * 1.03;
      if (i === 0) rim(out, big, Math.PI + f, turned, 9 * e);
      else if (i === 3) rim(out, small, -f, other, 9 * e);
      else {
        const g = i === 1 ? big : small, r = (i === 1 ? 46 : 26) + 6 * e;
        out[0] = g.x + r * Math.cos(f);
        out[1] = g.y + r * Math.sin(f);
      }
    },
    spots: () => [{ x: big.x, y: big.y, icon: 'M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z', size: 1.12 }, { x: small.x, y: small.y, solid: true, size: 1.5 }],
  };
};

/** Custom automation: a switch for each job, set the way this client wants them. */
const switches = (): Shape => {
  const rows = [-122, 0, 122];
  const jobs = [ICONS[3], 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2', 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7zM14 2v5h6M8 13h8M8 17h5'];
  // Which are on, one arrangement after another
  const sets = [[1, 0, 1], [1, 1, 0], [0, 1, 1], [1, 1, 1]];
  const pill = (y: number, side: number) => `M${side * 158} ${y}A46 46 0 0 ${side < 0 ? 1 : 0} ${side * 112} ${y - 46}H${-side * 112}A46 46 0 0 ${side < 0 ? 1 : 0} ${-side * 112} ${y + 46}H${side * 112}A46 46 0 0 ${side < 0 ? 1 : 0} ${side * 158} ${y}V${y - 6}`;
  return {
    ...along([pill(rows[0], -1), pill(rows[1], -1), pill(rows[2], 1)], 9, 0),
    spots: (time) => {
      const now = time / 2.2, set = Math.floor(now) % 4;
      return rows.flatMap((y, k) => {
        const t = Math.min(1, Math.max(0, ((now % 1) - 0.45 - k * 0.09) / 0.26));
        const on = sets[set][k] + (sets[(set + 1) % 4][k] - sets[set][k]) * t * t * (3 - 2 * t);
        const x = -112 + 224 * on;
        return [
          { x, y, icon: jobs[k], size: 1.04 },
          { x, y, ring: 29 },
          ...(on > 0.02 ? [{ x, y, icon: jobs[k], solid: true, size: 1.08, show: on }] : []),
        ];
      });
    },
  };
};

/** Efficiency: a stopwatch, its hand sweeping round. */
const stopwatch = (): Shape => ({
  ...along([
    'M-138 34A138 138 0 1 0 138 34A138 138 0 1 0 -138 34',
    'M-15 -112V-142',
    'M15 -112V-142',
    'M-38 -160H38',
    'M100 -82L124 -106',
    'M0 66V-58',
    'M97.6 131.6A138 138 0 0 0 138 34V24',
  ], 11, 0, (out, run, time) => {
    // Each second it hurries on, then waits a moment
    const beat = time * 0.9, t = Math.min(1, (beat % 1) / 0.55);
    if (run !== 5) return;
    out[0] *= 0.3 + (0.5 * (out[1] + 58)) / 124;
    turnAbout(out, 0, 34, ((Math.floor(beat) + t * t * (3 - 2 * t)) * TAU) / 8);
  }),
  spots: () => [
    { x: 0, y: 34, size: 2.1 },
    ...Array.from({ length: 8 }, (_, k) => ({ x: 108 * Math.cos((k * TAU) / 8), y: 34 + 108 * Math.sin((k * TAU) / 8), solid: true, size: k % 2 ? 0.6 : 1 })),
  ],
});

/** Communication: a paper plane, always on its way to you with the latest. */
const plane = (): Shape => along([
  'M-214 132C-170 196 -82 196 -66 138C-54 92 -112 78 -122 118C-134 172 -52 160 -8 20',
  'M-8 20L-122 -30Q-140 -38 -121 -45L163 -142',
  'M-8 20L160 -130',
  'M-8 20L42 132Q51 150 59 131L172 -140',
], 11, 0, (out, _run, time) => {
  // The further along the trail, the more it rides the air
  const free = Math.min(1, Math.max(0, (out[0] + 214) / 200));
  turnAbout(out, 20, 0, 0.055 * Math.sin(time * 1.5) * free);
  out[0] += 7 * Math.sin(time * 1.1) * free;
  out[1] += 13 * Math.sin(time * 1.5 + 0.9) * free;
});

/** Support: a shield, and the steady pulse of a system that is looked after. */
const shield = (): Shape => {
  const pulse = [[-104, 12], [-50, 12], [-22, -56], [22, 78], [48, 12], [104, 12]];
  const strong = (time: number) => 0.62 + 0.38 * Math.max(0, Math.sin(time * 2.6)) ** 2;
  return {
    ...along([
      'M-152 6V-96Q-152 -120 -128 -124C-84 -132 -44 -148 -16 -172Q0 -186 16 -172C44 -148 84 -132 128 -124Q152 -120 152 -96V6',
      `M${pulse.map((p) => p.join(' ')).join('L')}`,
      '!M-152 0V10C-152 104 -86 164 0 194C86 164 152 104 152 10V0',
    ], 11, 0, (out, run, time) => {
      if (run === 1) out[1] = 12 + (out[1] - 12) * strong(time);
    }),
    spots: (time) => {
      const t = (time * 0.42) % 1, x = -104 + 208 * t;
      const k = Math.min(4, pulse.findIndex((p, n) => n < 5 && x <= pulse[n + 1][0]));
      const [a, b] = [pulse[k], pulse[k + 1]];
      const y = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
      return [{ x, y: 12 + (y - 12) * strong(time), size: 1.7, show: Math.min(1, t * 8, (1 - t) * 8) }];
    },
  };
};

/** Room to grow: a plant putting out its leaves. */
const plant = (): Shape => {
  // Where each growing leaf joins the stem, and when it opens
  const leaves: Record<number, [number, number, number]> = { 3: [-1, 34, 0.4], 4: [-3, -50, 1.3], 5: [0, -86, 2.1] };
  return along([
    'M-98 98V88Q-98 76 -86 76H86Q98 76 98 88V104Q98 116 86 116H-86Q-98 116 -98 104V92',
    'M-76 116L-62 180Q-59 194 -45 194H45Q59 194 62 180L76 116',
    'M0 76C4 30 -8 -20 0 -86',
    'M-1 34C-34 -14 -92 -24 -138 -10C-120 34 -60 58 -1 34',
    'M-3 -50C-24 -92 -74 -108 -116 -98C-100 -56 -52 -34 -3 -50',
    'M0 -86C-46 -112 -42 -164 2 -196C46 -164 48 -112 0 -86',
    'M0 -4C30 -54 92 -70 142 -58',
    '!M0 -4C52 22 120 -2 142 -58',
  ], 9, 0, (out, run, time) => {
    const leaf = leaves[run];
    if (leaf) {
      const t = (time + 3.6) % 7.5;
      const open = 1 - (1 - Math.min(1, Math.max(0, (t - leaf[2]) / 0.9))) ** 3;
      turnAbout(out, leaf[0], leaf[1], 0.05 * Math.sin(time * 1.3 + run), 0.2 + 0.8 * open * (1 - Math.min(1, Math.max(0, (t - 6.8) / 0.6))));
    }
    // The whole plant leans a little in the air, from the soil up
    if (run > 1) out[0] += 7 * Math.sin(time * 0.9) * ((76 - out[1]) / 270) ** 2;
  });
};

/** Automation: a reminder bell that rings by itself. */
const bell = (): Shape => {
  // It rings for a moment, then hangs still
  const swing = (time: number) => {
    const t = time % 2.8;
    return 0.2 * Math.sin(t * 13) * Math.exp(-t * 1.9) * Math.min(1, t * 8);
  };
  return {
    ...along([
      'M-176 101Q-176 98 -170 90C-136 46 -126 22 -124 -32C-122 -104 -76 -150 0 -150C76 -150 122 -104 124 -32C126 22 136 46 170 90Q184 112 160 112H-160Q-184 112 -171 91',
      'M-22 -156V-168A22 22 0 0 1 22 -168V-156',
      'M-44 132C-38 186 38 186 44 132',
      'M150 112H160Q184 112 170 90',
    ], 11, 0, (out, run, time) => turnAbout(out, 0, -168, swing(time - (run === 2 ? 0.07 : 0)) * (run === 2 ? 1.25 : 1))),
    spots: (time) => {
      const t = time % 2.8;
      return [-1, 1].flatMap((side) => [0, 1].map((k) => {
        const f = Math.min(1, Math.max(0, (t - 0.1 - k * 0.16) / 1.1));
        return { x: side * (150 + 34 * f + k * 22), y: -112 - 26 * f + k * 44, solid: true, size: 1.5 - k * 0.4, show: Math.min(1, f * 6) * (1 - f) };
      }));
    },
  };
};

/** Structure: a customer's card, everything about them in its place. */
const contactCard = (): Shape => {
  const rows = [-52, 6, 64];
  const long = [92, 70, 84];
  const filled = (time: number, k: number) => {
    const t = (time + 3) % 6.4;
    const come = Math.min(1, Math.max(0, (t - 0.4 - k * 0.45) / 0.6));
    return (1 - (1 - come) ** 3) * (1 - Math.min(1, Math.max(0, (t - 5.7 - k * 0.08) / 0.4)));
  };
  return {
    ...along([
      'M-196 0V-104Q-196 -140 -160 -140H160Q196 -140 196 -104V0',
      'M-62 -40A38 38 0 1 1 -138 -40A38 38 0 1 1 -62 -40V-30',
      'M-156 82Q-156 24 -100 24Q-44 24 -44 82Q-44 92 -54 92H-146Q-156 92 -156 82V74',
      ...rows.map((y, k) => `M8 ${y}H${8 + long[k] + 60}`),
      '!M-196 -4V104Q-196 140 -160 140H160Q196 140 196 104V-4',
    ], 11, 0, (out, run, time) => {
      if (run > 2 && run < 6) out[0] = 8 + (out[0] - 8) * (0.12 + 0.88 * filled(time, run - 3));
    }),
    spots: () => [-60, 0, 60].map((y) => ({ x: -196, y, size: 1.5 })),
  };
};

/** Visibility: sales on the way up, and where they are right now. */
const climb = (): Shape => {
  const line = [[-140, 92], [-78, 22], [-26, 56], [44, -40], [84, -12], [165, -135]];
  return {
    ...along([
      'M-190 -170V140Q-190 176 -154 176H190',
      'M96 -144H158Q174 -144 174 -128V-66',
      // Last, so that the ribbon leaves from the arrow's tip
      `M${line.map((p) => p.join(' ')).join('L')}`,
    ], 11, 0),
    spots: (time) => {
      const t = (time * 0.3) % 1, x = -140 + 300 * t;
      const k = Math.min(4, line.findIndex((_, n) => n < 5 && x <= line[n + 1][0]));
      const [a, b] = [line[k], line[k + 1]];
      return [
        ...line.slice(0, 5).map(([px, py]) => ({ x: px, y: py, size: x > px ? 1.35 : 0.9, solid: x > px })),
        { x, y: a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]), size: 2, show: Math.min(1, t * 8, (1 - t) * 8) },
      ];
    },
  };
};

const PEOPLE = 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0a4 4 0 0 1 8 0M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75';

/** Integration: what comes in on the website lands on the phone a moment later. */
const devices = (): Shape => {
  const form = 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7zM14 2v5h6M8 13h8M8 17h5';
  const sent = [ICONS[3], form, ICONS[1]];
  const every = 1.7;
  // Up off the laptop, over, and down into the phone
  const from = [-67, -18], over = [52, -330], to = [146, 28];
  const flight = (t: number) => [0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * over[k] + t * t * to[k]);
  const ease = (t: number) => t * t * (3 - 2 * t);
  return {
    ...along([
      'M-184 72V-94Q-184 -118 -160 -118H26Q50 -118 50 -94V82',
      'M-196 90H62Q74 90 68 101Q62 114 46 114H-180Q-196 114 -202 101Q-208 90 -196 90H-180',
      'M194 30V-42Q194 -66 170 -66H122Q98 -66 98 -42V110Q98 134 122 134H170Q194 134 194 110V14',
    ], 11, 0),
    spots: (time) => {
      const now = time / every, t = Math.min(1, (now % 1) / 0.72);
      // The phone answers each arrival with a small bounce
      const since = ((now % 1) - 0.7) * every;
      const bounce = since > 0 ? Math.exp(-since * 6) * Math.sin(since * 16) : 0;
      const [x, y] = flight(ease(t));
      const flying = Math.min(1, t * 7) * Math.min(1, (1 - t) * 7);
      return [
        { x: from[0], y: from[1], icon: ICONS[5], size: 2 },
        { x: to[0], y: to[1], icon: PEOPLE, size: 1.25 + 0.34 * bounce },
        ...(since > 0 ? [{ x: to[0], y: to[1], ring: 38 + 46 * since, show: Math.max(0, 1 - since * 2.2) }] : []),
        ...[1, 2, 3, 4].map((k) => {
          const [dx, dy] = flight(ease(Math.max(0, t - k * 0.055)));
          return { x: dx, y: dy, solid: true, size: 1.5 - k * 0.24, show: flying * (1 - k * 0.2) };
        }),
        { x, y, icon: sent[Math.floor(now) % 3], solid: true, size: 0.98, show: flying },
      ];
    },
  };
};

/** Room to grow: a skyline that adds its floors one by one, lighting each as it goes. */
const skyline = (): Shape => {
  const ground = 178, floor = 48;
  // Middle, how many floors, how far apart the windows are, and when it starts to build
  const towers = [{ x: -131, floors: 3, gap: 19, late: 1.1 }, { x: 0, floors: 5, gap: 24, late: 0 }, { x: 131, floors: 2, gap: 19, late: 2.1 }];
  /** Floors standing: up from one, one at a time, and after a rest back down for the next. */
  const standing = (time: number, k: number) => {
    const { floors, late } = towers[k];
    const t = (time + 5.2) % 8;
    const steps = Math.min(floors - 1, Math.max(0, (t - 0.3 - late) / 0.62));
    const part = Math.min(1, (steps % 1) / 0.7);
    const up = Math.floor(steps) + part * part * (3 - 2 * part);
    const down = Math.min(1, Math.max(0, (t - 7) / 0.9));
    return 1 + up * (1 - down * down * (3 - 2 * down));
  };
  const top = (k: number, floors: number) => ground - floors * floor - (k === 1 ? 86 : 46);
  const walls = ({ x }: { x: number }, k: number, back = false) => {
    const w = (k === 1 ? 57 : 46) * (back ? -1 : 1), y = top(k, towers[k].floors), r = back ? -15 : 15;
    return `M${x - w} ${ground}V${y + 15}Q${x - w} ${y} ${x - w + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + 15}V${ground}`;
  };
  const owner = [0, 1, 1, -1, 2, -1];
  return {
    ...along([
      walls(towers[0], 0),
      walls(towers[1], 1),
      `M0 ${top(1, 5) - 4}V${top(1, 5) - 42}`,
      `M-17 ${ground}V148Q-17 136 -5 136H5Q17 136 17 148V${ground}`,
      walls(towers[2], 2, true),
      'M-204 188H204',
    ], 9, 0, (out, run, time) => {
      const k = owner[run];
      if (k < 0) return;
      const drop = (towers[k].floors - standing(time, k)) * floor;
      const y = top(k, towers[k].floors);
      // The roof comes down whole, and the walls close up beneath it
      out[1] += drop * (run === 2 ? 1 : Math.min(1, Math.max(0, (ground - out[1]) / (ground - y - 15))));
    }),
    spots: (time) => towers.flatMap(({ x, floors, gap }, k) => {
      const up = standing(time, k);
      return Array.from({ length: floors }, (_, n) => {
        const lit = Math.min(1, Math.max(0, (up - n - 0.55) / 0.45));
        const y = ground - (k === 1 ? 86 : 46) - n * floor + 10;
        return [-1, 1].map((side) => ({ x: x + side * gap, y, solid: (n * 2 + side + k) % 3 !== 0, size: 1.55 * lit, show: lit }));
      }).flat();
    }),
  };
};

/** Promotion: a party popper, going off again and again. */
const popper = (): Shape => {
  const every = 3;
  const since = (time: number) => (time + 1.2) % every;
  const star = 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z';
  // Each piece's way out: its angle about the popper's own, and how hard it is thrown
  const pieces = Array.from({ length: 15 }, (_, k) => ({ turn: -Math.PI / 4 + (((k * 0.7549) % 1) - 0.5) * 1.7, force: 120 + 250 * ((0.5 + k * 0.5698) % 1), late: 0.12 * ((k * 0.71) % 1) }));
  return {
    ...along([
      'M-142 172Q-168 184 -158 158L-86 -50',
      'M-86 -50A100 27 45 1 1 56 92A100 27 45 1 1 -86 -50L-82 -57',
      'M56 92L-142 172',
      'M-120 48Q-62 66 -40 131',
      'M-142 112Q-110 122 -100 155',
      'M-20 -28C6 -66 -44 -96 -12 -130S-34 -176 6 -196',
      'M18 28C54 2 62 48 100 16S146 34 190 -16',
    ], 10, 0, (out, run, time) => {
      const t = since(time);
      if (run > 4) {
        // The streamers shoot out, then sway
        const come = Math.min(1, Math.max(0, (t - 0.05) / 0.4));
        const out2 = 0.72 + 0.28 * (1 - (1 - come) ** 3) * (1 - 0.35 * Math.max(0, (t - 2.4) / 0.6));
        const [cx, cy] = run === 5 ? [-20, -28] : [18, 28];
        const far = Math.min(1, Math.hypot(out[0] - cx, out[1] - cy) / 180);
        const wave = 7 * far * Math.sin(time * 3.4 - far * 5 + run);
        out[0] = cx + (out[0] - cx) * (run === 5 ? 1 : out2) + (run === 5 ? wave : 0);
        out[1] = cy + (out[1] - cy) * (run === 5 ? out2 : 1) + (run === 5 ? 0 : wave);
      } else {
        const kick = t < 0.7 ? Math.exp(-t * 7) * Math.sin(t * 22) : 0;
        out[0] -= 11 * kick;
        out[1] += 11 * kick;
      }
    }),
    spots: (time) => {
      const t0 = since(time);
      return pieces.map(({ turn, force, late }, k) => {
        const t = Math.max(0, t0 - late);
        // Fast at first, slowed by the air, then drifting down
        const gone = force * (1 - Math.exp(-t * 2.6));
        return {
          x: 4 + gone * Math.cos(turn) + 6 * Math.sin(time * 3 + k),
          y: 2 + gone * Math.sin(turn) + 26 * t * t,
          ...(k % 5 === 0 ? { icon: star, solid: true, size: 0.62 } : { solid: k % 3 !== 0, size: 1.1 + 0.9 * ((k * 0.43) % 1) }),
          show: Math.min(1, t * 9) * Math.min(1, Math.max(0, (every - 0.15 - t0) / 0.9)),
        };
      });
    },
  };
};

/** Registrations: a ticket, torn at the door and good to go. */
const ticket = (): Shape => {
  const torn = (time: number) => {
    const t = (time + 2.6) % 5;
    const go = Math.min(1, Math.max(0, (t - 0.9) / 0.45)), back = Math.min(1, Math.max(0, (t - 4.3) / 0.5));
    return (1 - (1 - go) ** 3) * (1 - back * back * (3 - 2 * back));
  };
  const tilt = -0.13;
  return {
    ...along([
      'M-204 0V-64Q-204 -90 -178 -90H44A22 22 0 0 0 66 -68V68A22 22 0 0 0 44 90H-178Q-204 90 -204 64V-6',
      'M-164 -34H-62',
      'M-164 6H-96',
      'M-164 46H-78',
      'M200 -6V-64Q200 -90 174 -90H106A22 22 0 0 1 84 -68V68A22 22 0 0 1 106 90H174Q200 90 200 64V0',
    ], 10, 0, (out, run, time) => {
      if (run === 4) {
        const open = torn(time);
        turnAbout(out, 84, 90, 0.15 * open);
        out[0] += 13 * open;
      }
      turnAbout(out, 0, 0, tilt);
    }),
    spots: (time) => {
      const open = torn(time);
      const at = (x: number, y: number) => ({ x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt) });
      const stub = (x: number, y: number) => {
        const [dx, dy, a] = [x - 84, y - 90, 0.15 * open];
        return at(84 + dx * Math.cos(a) - dy * Math.sin(a) + 13 * open, 90 + dx * Math.sin(a) + dy * Math.cos(a));
      };
      return [
        ...[-34, 0, 34].flatMap((y, r) => [-26, 0, 26].map((x, k) => ({ ...stub(142 + x, y), solid: (r * 3 + k) % 2 === 0, size: 1.15 }))),
        { ...at(-2, 0), ring: 40 },
        ...(open > 0.02 ? [{ ...at(-2, 0), icon: 'M5 12.5l4.5 4.5L19 7.5', solid: true, size: 1.5 * Math.min(1, open), show: Math.min(1, open * 1.5) }] : []),
      ];
    },
  };
};

/** Engagement: a microphone, and a room that answers. */
const microphone = (): Shape => {
  const bars = [[-184, 38], [-142, 66], [142, 66], [184, 38]];
  return along([
    'M-96 -34V-12A96 96 0 0 0 96 -12V-34',
    'M-54 -50V-118A54 54 0 0 1 54 -118V-14A54 54 0 0 1 -54 -14V-58',
    'M-22 -98H22',
    'M-22 -58H22',
    'M0 96V158',
    'M-62 170H62',
    ...bars.map(([x, long]) => `M${x} ${-50 - long}V${-50 + long}`),
    'M0 84A96 96 0 0 0 96 -12V-34',
  ], 10, 0, (out, run, time) => {
    const bar = run - 6;
    if (bar < 0 || bar > 3) return;
    // The nearer ones hear it first
    const late = bar === 0 || bar === 3 ? 0.5 : 0;
    const loud = 0.5 + 0.3 * Math.sin(time * 5.2 - late * 2) + 0.2 * Math.sin(time * 8.3 + bar * 1.7);
    out[1] = -50 + (out[1] + 50) * (0.18 + 0.82 * loud);
  });
};

/** Coordination: a calendar, its days ticked off up to the event. */
const calendar = (): Shape => {
  const days = [-14, 48, 110].flatMap((y) => [-102, -34, 34, 102].map((x) => ({ x, y })));
  return {
    ...along([
      'M-166 20V-98Q-166 -132 -132 -132H132Q166 -132 166 -98V20',
      'M-82 -166V-104',
      'M82 -166V-104',
      'M-152 -66H152',
      '!M-166 16V132Q-166 166 -132 166H132Q166 166 166 132V14',
    ], 11, 0),
    spots: (time) => {
      const t = (time + 5) % 7.4;
      const clear = 1 - Math.min(1, Math.max(0, (t - 6.8) / 0.5));
      return days.flatMap((day, k): Spot[] => {
        const event = k === 10;
        const come = Math.min(1, Math.max(0, (t - 0.3 - k * 0.34) / 0.32)) * clear;
        if (event) {
          const pop = come + 0.22 * Math.sin(come * Math.PI);
          return [
            { ...day, ring: 25 },
            ...(come > 0.02 ? [{ ...day, icon: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z', solid: true, size: 1.02 * pop }] : []),
          ];
        }
        return [{ ...day, size: 1.5 }, ...(k < 10 && come > 0.02 ? [{ ...day, solid: true, size: 2 * come }] : [])];
      });
    },
  };
};

/** Digital experiences: the event live on a screen, with reactions coming in. */
const livestream = (): Shape => {
  const chat = 'M7.9 20A9 9 0 1 0 4 16.1L2 22ZM8 12h.01M12 12h.01M16 12h.01';
  return {
    ...along([
      'M-200 0V-106Q-200 -138 -168 -138H168Q200 -138 200 -106V0',
      'M-36 -76V14Q-36 32 -20 23L56 -22Q70 -31 56 -40L-20 -85Q-36 -94 -36 -76V-64',
      'M-156 72H156',
      'M0 126V164',
      'M-66 174H66',
      '!M-200 -4V82Q-200 114 -168 114H168Q200 114 200 82V-6',
    ], 10, 0),
    spots: (time) => {
      const played = (time * 0.11 + 0.3) % 1;
      const blink = 0.5 + 0.5 * Math.sin(time * 4);
      return [
        { x: -156 + 312 * played, y: 72, size: 2 },
        { x: -158, y: -98, solid: true, size: 1.5 },
        { x: -158, y: -98, ring: 17 + 5 * blink, show: 0.75 - 0.55 * blink },
        ...[PEOPLE, ICONS[2], chat].map((icon, k) => {
          const t = (time * 0.24 + k / 3) % 1;
          return { x: 132 + 16 * Math.sin(t * 7 + k * 2), y: 44 - 214 * t, icon, solid: k !== 1, size: 0.72 + 0.16 * t, show: Math.min(1, t * 7) * Math.min(1, (1 - t) * 3.4) };
        }),
      ];
    },
  };
};

/** Data: a chart in one broad ribbon, one share of it standing out. */
const donut = (): Shape => {
  const at = (deg: number) => `${(144 * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(144 * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
  const lean = (-34 * Math.PI) / 180;
  const out1 = (time: number) => 20 + 13 * Math.sin(time * 1.5);
  const bars = [54, 88, 124];
  return {
    ...along([
      `M${at(180)}A144 144 0 0 1 ${at(-78)}`,
      `!M${at(172)}A144 144 0 0 0 ${at(20)}`,
      ...bars.map((tall, k) => `M${-46 + k * 46} 56V${56 - tall}`),
      `!M${at(8)}A144 144 0 0 0 ${at(-68)}A144 144 0 0 1 ${at(-40)}`,
    ], 29, 0, (out, run, time) => {
      if (run === 5) {
        out[0] += out1(time) * Math.cos(lean);
        out[1] += out1(time) * Math.sin(lean);
      } else if (run > 1) {
        // The bars are narrower than the ring, and keep taking new readings
        const x = -46 + (run - 2) * 46;
        out[0] = x + (out[0] - x) * 0.36;
        out[1] = 56 + (out[1] - 56) * (0.86 + 0.14 * Math.sin(time * 1.9 + run * 2.1));
      }
    }),
    spots: (time) => {
      const far = 144 + out1(time);
      return [
        { x: far * Math.cos(lean) + 58, y: far * Math.sin(lean) - 40, icon: 'M7 17L17 7M8 7h9v9', solid: true, size: 1.15 },
        { x: -168, y: -146, size: 1.5, show: 0.55 + 0.45 * Math.sin(time * 1.7) },
        { x: 168, y: 146, solid: true, size: 1.3, show: 0.55 + 0.45 * Math.sin(time * 1.7 + 2) },
      ];
    },
  };
};

/** Direction: a signpost, its boards settling in the wind. */
const signpost = (): Shape => along([
  'M-168 22L-112 -20H104V64H-112L-168 22L-160 16',
  'M-84 22H64',
  'M-20 78V178',
  'M-86 188H46',
  'M-20 -54V-34',
  'M-20 -152V-190',
  '!M-120 -100V-66H96L152 -104L96 -142H-120V-106',
  'M-80 -104H70',
  'M96 -142L152 -104',
], 10, 0, (out, run, time) => {
  if (run === 0 || run === 1) turnAbout(out, -20, 22, 0.045 * Math.sin(time * 1.3));
  else if (run > 5) turnAbout(out, -20, -104, 0.05 * Math.sin(time * 1.3 + 1.6));
});

/** Goals: a summit with the flag on it, and the way up taken step by step. */
const summit = (): Shape => {
  const way = [[-122, 142], [-64, 130], [-2, 136], [60, 126], [86, 92], [42, 68], [0, 42], [22, 12], [30, -22]];
  return {
    ...along([
      'M-212 166L-112 20L-66 74L30 -66L190 166',
      'M-186 178H178',
      'M30 -80V-206',
      'M42 -122H156L128 -160L156 -198H42H156',
    ], 10, 0, (out, run, time) => {
      if (run === 3) out[1] += 9 * ((out[0] - 42) / 114) * Math.sin(time * 3.2 - (out[0] - 42) * 0.036);
    }),
    spots: (time) => {
      const t = (time + 2) % 6;
      const gone = 1 - Math.min(1, Math.max(0, (t - 5.4) / 0.5));
      return way.map(([x, y], k) => {
        const come = Math.min(1, Math.max(0, (t - 0.2 - k * 0.42) / 0.3));
        const top = k === way.length - 1;
        return { x, y, solid: come > 0.5 && gone > 0.5, size: (top ? 1.9 : 1.2) * (1 + 0.5 * Math.sin(come * Math.PI)) };
      });
    },
  };
};

/** Transparency: an eye, open and looking about. */
const eye = (): Shape => {
  const open = (time: number) => {
    const t = (time + 1.6) % 4.6;
    return t < 0.34 ? 1 - 0.94 * Math.sin((t / 0.34) * Math.PI) : 1;
  };
  const look = (time: number) => {
    const s = Math.sin(time * 0.9);
    return 30 * Math.sign(s) * Math.min(1, Math.abs(s) * 2.2);
  };
  return {
    ...along([
      'M-204 4C-128 -92 -64 -124 0 -124S128 -92 204 4',
      'M0 -160V-198',
      'M-88 -142L-108 -174',
      'M88 -142L108 -174',
      'M0 -66A66 66 0 1 1 -1 -66',
      '!M-204 4C-128 100 -64 132 0 132S128 100 204 4',
    ], 11, 0, (out, run, time) => {
      const o = open(time);
      if (run === 4) out[0] += look(time);
      if (run === 0 || run > 3) out[1] = 4 + (out[1] - 4) * o;
      else out[1] += 22 * (1 - o);
    }),
    spots: (time) => {
      const o = open(time);
      return [
        { x: look(time) * 1.12, y: 4, solid: true, size: 4.3, show: Math.max(0, o * 1.6 - 0.6) },
        { x: look(time) * 1.12 + 13, y: -10, size: 1, show: Math.max(0, o * 2 - 1) },
      ];
    },
  };
};

/** Implementation: a task board, a job moving across it until it is done. */
const board = (): Shape => {
  const lane = [-122, 0, 122];
  const step = (t: number, from: number) => {
    const v = Math.min(1, Math.max(0, (t - from) / 0.75));
    return v * v * (3 - 2 * v);
  };
  const clock = (time: number) => (time + 1.2) % 6.4;
  const task = (time: number) => {
    const t = clock(time);
    const moved = step(t, 0.9) + step(t, 2.5);
    const lift = Math.sin(Math.PI * step(t, 0.9)) + Math.sin(Math.PI * step(t, 2.5));
    return { x: lane[0] + 122 * moved, y: -36 - 15 * lift, tilt: 0.09 * lift, show: Math.min(1, t / 0.4) * Math.min(1, Math.max(0, (6.3 - t) / 0.5)), done: Math.min(1, Math.max(0, (t - 3.3) / 0.35)) };
  };
  const paper = (x: number, y: number) => `M${x - 44} ${y}V${y - 18}Q${x - 44} ${y - 28} ${x - 34} ${y - 28}H${x + 34}Q${x + 44} ${y - 28} ${x + 44} ${y - 18}V${y + 18}Q${x + 44} ${y + 28} ${x + 34} ${y + 28}H${x - 34}Q${x - 44} ${y + 28} ${x - 44} ${y + 18}V${y - 4}`;
  return {
    ...along([
      'M-196 20V-126Q-196 -156 -166 -156H166Q196 -156 196 -126V20',
      ...lane.map((x) => `M${x - 38} -112H${x + 38}`),
      'M-61 -122V142',
      'M61 -122V142',
      paper(lane[0], 42),
      paper(lane[1], 42),
      paper(lane[2], 42),
      paper(0, 0),
      '!M-196 16V136Q-196 166 -166 166H166Q196 166 196 136V12',
    ], 8, 0, (out, run, time) => {
      if (run !== 9) return;
      const { x, y, tilt, show } = task(time);
      turnAbout(out, 0, 0, tilt);
      out[0] += x;
      out[1] += y;
      if (out[2] > 0) out[2] = show;
    }),
    spots: (time) => {
      const { x, y, show, done } = task(time);
      return [
        { x: lane[0], y: 42, size: 1.3 },
        { x: lane[1], y: 42, size: 1.3 },
        { x: lane[2], y: 42, icon: 'M5 12.5l4.5 4.5L19 7.5', solid: true, size: 0.72 },
        done > 0.02
          ? { x, y, icon: 'M5 12.5l4.5 4.5L19 7.5', solid: true, size: 0.72 * (done + 0.3 * Math.sin(done * Math.PI)), show }
          : { x, y, solid: true, size: 1.3, show },
      ];
    },
  };
};

/** Long-term growth: a rocket on its way, leaving the small numbers behind. */
const rocket = (): Shape => {
  const lean = 0.5;
  const bob = (time: number) => 7 * Math.sin(time * 1.7);
  return {
    ...along([
      'M-106 104V138L-44 92L-106 138V92L-50 26',
      'M-46 92C-74 0 -50 -112 0 -178',
      'M-40 92H40',
      'M0 -84A28 28 0 1 1 -1 -84',
      'M-24 112Q-26 156 0 196Q26 156 24 112',
      'M46 92C74 0 50 -112 0 -178',
      '!M44 92L106 138V92L50 26L106 92',
    ], 10, 0, (out, run, time) => {
      if (run === 4) {
        const far = (out[1] - 112) / 84;
        out[1] = 112 + (out[1] - 112) * (0.82 + 0.16 * Math.sin(time * 13) + 0.1 * Math.sin(time * 21));
        out[0] += 5 * far * Math.sin(time * 11);
      }
      out[1] += bob(time);
      turnAbout(out, 0, 0, lean);
    }),
    spots: (time) => [0, 1, 2, 3, 4, 5, 6].map((k) => {
      // Sparks fall away behind it
      const t = (time * 0.75 + k / 7) % 1;
      const x = (((k * 0.618) % 1) - 0.5) * (30 + 90 * t), y = 176 + 110 * t;
      return { x: x * Math.cos(lean) - y * Math.sin(lean), y: x * Math.sin(lean) + y * Math.cos(lean), solid: k % 2 === 0, size: 1.7 - t, show: Math.min(1, t * 6) * (1 - t) };
    }),
  };
};

/** The pages that have shapes for their reasons. Made in the browser: drawn paths are measured there. */
export const REASON_SHAPES = {
  'digital-marketing': () => [columns(), puzzle(), funnel(), report(), endless(), channels()],
  'website-development': () => [website(), layout(), pointer(), bubbles(), headset(), globe()],
  'brand-strategy': () => [rosette(), plan(), people(), megaphone(), compass(), honeycomb()],
  'crm-services': () => [bell(), contactCard(), climb(), devices(), headset(), skyline()],
  'strategic-planning': () => [donut(), signpost(), summit(), eye(), board(), rocket()],
  'pr-events': () => [popper(), ticket(), microphone(), calendar(), livestream(), headset()],
  'workflow-automation': () => [gears(), switches(), stopwatch(), plane(), shield(), plant()],
};
export type ReasonSet = keyof typeof REASON_SHAPES;
