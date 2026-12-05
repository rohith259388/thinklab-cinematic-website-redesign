'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { preload } from 'react-dom';
import { walk, walkEnabled, onVisibility, setWalkLayout } from './director';

const loadCanvas = () => import('./WalkCanvas');
const WalkCanvas = dynamic(loadCanvas, { ssr: false });

const DESKTOP_MODEL = '/models/thinklab-man.glb';
const MOBILE_MODEL = '/models/thinklab-man-mobile.glb';

/**
 * The services page's one 3D stage: a transparent, fixed, full-screen canvas
 * above the page content (pointer-events off) where the Thinklab character
 * walks from chapter to chapter. A small invisible box follows him so he can
 * still be clicked (he waves).
 *
 * Must sit outside `.ink-surface`: its backdrop-filter would turn this fixed
 * layer into an absolutely positioned one.
 */
export default function WalkStage() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [modelUrl, setModelUrl] = useState(DESKTOP_MODEL);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!walkEnabled()) return;
    const url = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches ? MOBILE_MODEL : DESKTOP_MODEL;
    /* eslint-disable react-hooks/set-state-in-effect -- client-only decisions */
    setModelUrl(url);
    setEnabled(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // Everything the stage needs, in parallel: the character, the Draco decoder and the scene's code.
    preload(url, { as: 'fetch', crossOrigin: 'anonymous' });
    preload('/draco/draco_wasm_wrapper.js', { as: 'fetch', crossOrigin: 'anonymous' });
    preload('/draco/draco_decoder.wasm', { as: 'fetch', crossOrigin: 'anonymous' });
    void loadCanvas();
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const el = box.current!;
    const measure = () => setWalkLayout(el.clientWidth, el.clientHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const off = onVisibility(setVisible);
    return () => {
      ro.disconnect();
      off();
    };
  }, [enabled]);

  useEffect(
    () => () => {
      walk.modelReady = false;
    },
    [],
  );

  const onReady = useCallback(() => {
    walk.modelReady = true;
    setReady(true);
    window.dispatchEvent(new CustomEvent('thinklab:walker-ready'));
  }, []);

  if (!enabled) return null;

  return (
    <>
      <div ref={box} className={`walk-stage${visible && ready ? ' is-on' : ''}`} aria-hidden="true">
        <WalkCanvas active={visible} modelUrl={modelUrl} onReady={onReady} />
      </div>
      <div
        id="walk-hit"
        className="walk-hit"
        aria-hidden="true"
        onClick={() => walk.waveRequests++}
        style={{ visibility: 'hidden' }}
      />
    </>
  );
}
