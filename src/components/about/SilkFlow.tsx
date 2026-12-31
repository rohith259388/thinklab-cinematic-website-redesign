'use client';

import { useEffect, useRef } from 'react';

/**
 * Violet silk, moving slowly and gathering round the pointer. It fills the hero, but only shows
 * through the headline's letters (see .abh-sheet in about-hero.css). Drawn at half size: the
 * letters keep their own sharp edges, so the cloth never looks soft.
 */
const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform vec3 at;
uniform float t;
void main() {
  vec2 p = gl_FragCoord.xy / size.y;
  vec2 d = p - at.xy;
  float near = exp(-dot(d, d) * 9.) * at.z;
  p += vec2(-d.y, d.x) * near * 1.5 - d * near * .7;
  vec2 q = p * vec2(1.5, 2.1) + vec2(t * .035, 0.);
  for (float i = 1.; i < 5.; i++) {
    q.x += .62 / i * sin(i * 1.55 * q.y + t * .22 + i * 1.7);
    q.y += .52 / i * cos(i * 1.35 * q.x - t * .17 + i * 2.3);
  }
  float fold = .5 + .5 * sin(q.x * 2.6 + q.y * 3.4);
  float sheen = pow(.5 + .5 * sin(q.x * 5.2 - q.y * 2.2 + 1.), 5.);
  vec3 c = mix(vec3(.075, .04, .23), vec3(.36, .25, .86), smoothstep(.05, .8, fold));
  c = mix(c, vec3(.70, .58, .91), sheen * smoothstep(.35, 1., fold) * .85);
  c += vec3(.16, .11, .1) * near;
  // Never lighter than the page, or it would show outside the letters.
  gl_FragColor = vec4(min(c, vec3(.9, .9, .905)), 1.);
}`;

export default function SilkFlow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.parentElement;
    const gl = canvas?.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    // Without WebGL the canvas keeps its CSS gradient.
    if (!canvas || !hero || !gl) return;

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const uSize = gl.getUniformLocation(program, 'size');
    const uAt = gl.getUniformLocation(program, 'at');
    const uT = gl.getUniformLocation(program, 't');

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const at = { x: 0.8, y: 0.5, toX: 0.8, toY: 0.5, pull: 0, want: 0 };
    let raf = 0, visible = true, last = 0, time = 8;

    const draw = () => {
      gl.uniform2f(uSize, canvas.width, canvas.height);
      gl.uniform3f(uAt, at.x, at.y, at.pull);
      gl.uniform1f(uT, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      // Real elapsed time, but never a jump after a pause.
      time += Math.min(0.05, (now - last) / 1000);
      last = now;
      at.x += (at.toX - at.x) * 0.07;
      at.y += (at.toY - at.y) * 0.07;
      at.pull += (at.want - at.pull) * 0.05;
      draw();
      raf = visible ? requestAnimationFrame(loop) : 0;
    };

    const size = new ResizeObserver(() => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth / 2));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight / 2));
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw();
    });
    size.observe(canvas);
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !still) raf = requestAnimationFrame(loop);
    });
    seen.observe(canvas);

    const move = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      at.toX = (e.clientX - box.left) / box.height;
      at.toY = 1 - (e.clientY - box.top) / box.height;
      at.want = 1;
    };
    const leave = () => { at.want = 0; };
    if (!still) {
      hero.addEventListener('pointermove', move, { passive: true });
      hero.addEventListener('pointerleave', leave);
    }

    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      size.disconnect();
      seen.disconnect();
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', leave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" />;
}
