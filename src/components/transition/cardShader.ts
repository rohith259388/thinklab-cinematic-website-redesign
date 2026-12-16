/**
 * The project-card shader, shared by the WebGL gallery and the card ↔ hero transition so the
 * expanding card is pixel-for-pixel the card you clicked (same roll curve, fog, logo/cover fit).
 *
 * Extra uniforms over the original gallery shader:
 *   uAmt        — how much of the roll/fog applies (1 in the gallery; eases to 0 as the card opens)
 *   uIns        — artwork box insets as fractions of the card (top, right, bottom, left)
 *   uCover      — 0 = object-contain logo on white card; 1 = object-cover full-bleed artwork
 *   uScrim      — 0..1 gradient scrim fade-in for full-bleed hero legibility
 *   uScrimColor — RGB color of the hero gradient scrim
 */

export const CAM_Z = 1500; // camera distance; 1 world unit = 1 CSS px on the z = 0 plane
export const CARD_RADIUS = 24;
export const CARD_PAD = 0.18; // logo box inset on a card (the original 0.36 total padding)
/** World-y range (relative to the viewport centre, +up) over which cards fade out at the top. */
export const fadeRange = (H: number): [number, number] => [H * 0.05, H * 0.6];

/**
 * Cards travel like paper over two rollers: they unroll into view over one at the bottom of the
 * screen, lie flat in the middle, and roll away (and fade) over one at the top.
 * [top edge, top radius, bottom edge, bottom radius] in px; an edge is the distance from the
 * viewport centre where the curve starts. The bottom one is short so cards are soon readable,
 * and sized so its horizon sits at the screen edge.
 */
export const rollShape = (H: number): [number, number, number, number] => {
  // Capped on tall screens: a bigger roll would lift the first row over the heading above it.
  const entry = Math.min(H * 0.25, 202500 / H); // 225px at H = 900, smaller above
  return [H * 0.06, H * 0.55, H / 2 - entry, entry * 1.8];
};
/** How much deeper than a true circle each roller is (stronger perspective at the curve). */
const ROLL_DEPTH_TOP = 2;
const ROLL_DEPTH_BOTTOM = 1.6;

/** CARD_VERT's curve in JS: where a flat world-y lands on the rollers, and its fade amount k. */
export function rollPoint(y: number, H: number): { y: number; z: number; k: number } {
  const [topEdge, topR, botEdge, botR] = rollShape(H);
  const [f0, f1] = fadeRange(H);
  const x = Math.min(1, Math.max(0, (y - f0) / (f1 - f0)));
  const k = x * x * (3 - 2 * x);
  if (y > topEdge) {
    const a = Math.min((y - topEdge) / topR, Math.PI / 2);
    return { y: topEdge + topR * Math.sin(a), z: -ROLL_DEPTH_TOP * topR * (1 - Math.cos(a)), k };
  }
  if (y < -botEdge) {
    const a = Math.min((-y - botEdge) / botR, Math.PI / 2);
    return { y: -botEdge - botR * Math.sin(a), z: -ROLL_DEPTH_BOTTOM * botR * (1 - Math.cos(a)), k };
  }
  return { y, z: 0, k };
}

/**
 * Only explicit full-bleed campaign banners fill the entire card edge-to-edge;
 * every client mark/logo renders contained with CARD_PAD inset so it never overflows.
 */
export function isProjectCover(src?: string, slug?: string): boolean {
  return slug === 'amigo-ai' || Boolean(src && /amigo-ai-banner/i.test(src));
}

const DARK_LOGO_SLUGS = new Set([
  'forge-arc-shopify-website-development',
  'bhaskara-homes-by-pvr-group',
  'avocado-brownies',
  'urbanfit-gym',
  's-b-legal-australia',
  'sell-buy-legal',
  'sandhatri-amaraone',
]);

/** True for white/light-on-transparent marks and dark-backed badges that sit on dark card surfaces. */
export function isDarkLogoCard(slug?: string): boolean {
  return Boolean(slug && DARK_LOGO_SLUGS.has(slug));
}

export const CARD_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vK;
  varying float vShade;
  uniform float uVel;
  uniform float uTime;
  uniform float uAmt;
  uniform vec2 uFade;
  uniform vec4 uRoll;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float ripple = sin((wp.x - wp.y) * 0.02 - uTime * 2.0) * 14.0 * clamp(abs(uVel), 0.0, 1.0);
    vK = smoothstep(uFade.x, uFade.y, wp.y) * uAmt;

    // Wrap the flat card over the top and bottom rollers (keep in step with rollPoint). Past the
    // horizon the surface faces away from the camera, so back-face culling hides it.
    float aTop = clamp((wp.y - uRoll.x) / uRoll.y, 0.0, 1.5708);
    float aBot = clamp((-wp.y - uRoll.z) / uRoll.w, 0.0, 1.5708);
    float y = clamp(wp.y, -uRoll.z, uRoll.x) + uRoll.y * sin(aTop) - uRoll.w * sin(aBot);
    float z = -${ROLL_DEPTH_TOP.toFixed(1)} * uRoll.y * (1.0 - cos(aTop))
              - ${ROLL_DEPTH_BOTTOM.toFixed(1)} * uRoll.w * (1.0 - cos(aBot));
    vShade = (1.0 - cos(aBot)) * uAmt;
    wp.y = mix(wp.y, y, uAmt);
    wp.z += z * uAmt + ripple; // plus the scroll velocity ripple
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const CARD_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying float vK;
  varying float vShade;
  uniform sampler2D uTex;
  uniform vec2 uImg;
  uniform vec2 uMesh;
  uniform float uScale;
  uniform float uHasTex;
  uniform float uRadius;
  uniform float uBorder;
  uniform float uCover;
  uniform float uScrim;
  uniform vec4 uIns;
  uniform vec3 uBg;
  uniform vec3 uFog;
  uniform vec3 uScrimColor;
  void main() {
    // Rounded corners for the 3D card
    vec2 q = abs(vUv - 0.5) * uMesh - uMesh * 0.5 + uRadius;
    float dist = length(max(q, 0.0)) - uRadius;
    if (dist > 0.0) discard;

    // Subtle premium border stroke on the card edge
    float border = smoothstep(0.0, -1.2, dist) - smoothstep(-1.2, -2.4, dist);

    // Contain or cover the image inside the inset box (uv is bottom-up, insets are top/right/bottom/left)
    vec2 box = uMesh * vec2(1.0 - uIns.w - uIns.y, 1.0 - uIns.x - uIns.z);
    vec2 c = vec2((uIns.w + 1.0 - uIns.y) * 0.5, (uIns.z + 1.0 - uIns.x) * 0.5);
    float sContain = min(box.x / uImg.x, box.y / uImg.y);
    float sCover = max(box.x / uImg.x, box.y / uImg.y);
    float s = mix(sContain, sCover, uCover);
    vec2 size = uImg * s;
    vec2 p = (vUv - c) * uMesh / size / uScale + 0.5;
    vec4 t = texture2D(uTex, p);
    float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);

    // Mix card surface with texture, add subtle border accent
    vec3 col = mix(uBg, t.rgb, t.a * inside * uHasTex);
    col = mix(col, vec3(0.12, 0.13, 0.12), border * 0.06 * uBorder * (1.0 - uCover * 0.5));

    // Readability scrim matching .project-hero--cover .ph-scrim during full-viewport expansion
    float topScrim = mix(0.12, 0.45, smoothstep(0.62, 1.0, vUv.y));
    float botScrim = mix(0.92, topScrim, smoothstep(0.0, 0.52, vUv.y));
    col = mix(col, uScrimColor, uScrim * botScrim);

    // Soft shade where the card curves away at the bottom, so a white card still reads as rolled
    col *= 1.0 - 0.3 * vShade;

    // Fog fade into the paper background
    col = mix(col, uFog, vK * 0.85);

    // Smoothly dissolve alpha near the very top edge
    float alpha = 1.0 - smoothstep(0.85, 1.0, vK);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;
