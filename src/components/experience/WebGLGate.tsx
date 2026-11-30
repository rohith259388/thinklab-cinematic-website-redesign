'use client';

import React, { useEffect, useState } from 'react';

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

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
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(hasWebGL());
  }, []);

  if (!supported) return null;
  return <SceneBoundary>{children}</SceneBoundary>;
}
