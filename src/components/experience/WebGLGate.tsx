'use client';

import React, { useSyncExternalStore } from 'react';

// Computed once per page load and reused by every 3D component: testing with
// getContext() is the only reliable way to detect WebGL support, but it's also what
// triggers the browser's own "context could not be created" console message when
// it's off — so every extra attempt was another copy of that message.
let cached: boolean | null = null;

/** Renderers that draw on the CPU: a full-screen live scene can never be smooth on them. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i;

/**
 * WebGL that is actually hardware accelerated. Without a real GPU (software rendering,
 * blocklisted drivers, VMs) the browser reports a "major performance caveat" or a
 * software renderer, and the site keeps its static background instead.
 */
export function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  if (cached !== null) return cached;
  try {
    const canvas = document.createElement('canvas');
    const opts = { failIfMajorPerformanceCaveat: true } as WebGLContextAttributes;
    const gl = (canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts)) as WebGLRenderingContext | null;
    if (!gl) {
      cached = false;
    } else {
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
      cached = !SOFTWARE.test(renderer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    cached = false;
  }
  return cached;
}

const subscribeNoop = () => () => {};

/** Swallows a render-time failure from the 3D scene so the rest of the site keeps working. */
class SceneBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[experience] 3D scene disabled after a render error:', error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Only mounts the 3D scene when WebGL is actually available, and never lets it take the site down. */
export default function WebGLGate({ children }: { children: React.ReactNode }) {
  const supported = useSyncExternalStore(subscribeNoop, hasWebGL, () => false);

  if (!supported) return null;
  return <SceneBoundary>{children}</SceneBoundary>;
}
