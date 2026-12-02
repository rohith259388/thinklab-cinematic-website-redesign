'use client';

import React, { useSyncExternalStore } from 'react';

// Computed once per page load and reused by every 3D component: testing with
// getContext() is the only reliable way to detect WebGL support, but it's also what
// triggers the browser's own "context could not be created" console message when
// it's off — so every extra attempt was another copy of that message.
let cached: boolean | null = null;

export function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  if (cached !== null) return cached;
  try {
    const canvas = document.createElement('canvas');
    cached = !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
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
