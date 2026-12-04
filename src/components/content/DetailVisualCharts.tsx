'use client';

import { useMemo, useState } from 'react';
import { BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import type { StructuredDoc } from '@/lib/cms/structure';
import { buildPageChartData, type ChartKind } from '@/lib/cms/charts';

interface DetailVisualChartsProps<B> {
  doc: StructuredDoc<B>;
  kind: ChartKind;
  title: string;
  category: string;
}

const SVG_SIZE = 180;
const CENTER = SVG_SIZE / 2;
const RADIUS = 64;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function DetailVisualCharts<B>({
  doc,
  kind,
  title,
  category,
}: DetailVisualChartsProps<B>) {
  const data = useMemo(
    () => buildPageChartData({ doc, kind, title, category }),
    [doc, kind, title, category],
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const segments = useMemo(() => {
    const rawLens = data.slices.map((s) => (s.percentage / 100) * CIRCUMFERENCE);
    return data.slices.map((slice, idx) => {
      const rawLen = rawLens[idx];
      const gap = data.slices.length > 1 ? Math.min(3.5, rawLen * 0.18) : 0;
      const visibleLen = Math.max(1.5, rawLen - gap);
      const offset = rawLens.slice(0, idx).reduce((sum, v) => sum + v, 0);
      return {
        ...slice,
        idx,
        visibleLen,
        offset,
      };
    });
  }, [data.slices]);

  if (!data.slices.length && !data.bars.length) return null;

  const activeSlice = activeIndex !== null ? data.slices[activeIndex] : null;

  return (
    <section
      className="rx-visual-card"
      aria-label="Visual overview and breakdown"
    >
      <div className="rx-visual-head">
        <div>
          <span className="rx-visual-kicker">
            <span className="rx-visual-dot" aria-hidden="true" />
            Visual Insights · Auto-Generated
          </span>
          <h2 className="rx-visual-heading">At-a-Glance Visual Breakdown</h2>
        </div>

        <div className="rx-visual-stats">
          {data.summaryStats.map((st) => (
            <div key={st.label} className="rx-visual-stat-pill">
              <strong>{st.value}</strong>
              <span>{st.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rx-visual-grid">
        {/* Left: Interactive Pie / Donut Chart */}
        <div className="rx-visual-panel">
          <div className="rx-visual-panel-title">
            <PieChartIcon size={15} className="text-[#c5b0ff]" aria-hidden="true" />
            <div>
              <h3>{data.pieTitle}</h3>
              <p>{data.pieSubtitle}</p>
            </div>
          </div>

          <div className="rx-pie-wrap">
            <div className="rx-pie-svg-box">
              <svg
                viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
                className="rx-pie-svg"
                role="img"
                aria-label={`${data.pieTitle}: ${data.slices
                  .map((s) => `${s.label} ${s.percentage}%`)
                  .join(', ')}`}
              >
                <circle
                  cx={CENTER}
                  cy={CENTER}
                  r={RADIUS}
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth={24}
                />
                <g transform={`rotate(-90 ${CENTER} ${CENTER})`}>
                  {segments.map((seg) => {
                    const isActive = activeIndex === seg.idx;
                    const dimmed = activeIndex !== null && !isActive;
                    return (
                      <circle
                        key={seg.label}
                        cx={CENTER}
                        cy={CENTER}
                        r={RADIUS}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={isActive ? 29 : 24}
                        strokeDasharray={`${seg.visibleLen} ${CIRCUMFERENCE - seg.visibleLen}`}
                        strokeDashoffset={-seg.offset}
                        strokeLinecap="butt"
                        opacity={dimmed ? 0.32 : 1}
                        className="rx-pie-segment"
                        onMouseEnter={() => setActiveIndex(seg.idx)}
                        onMouseLeave={() => setActiveIndex(null)}
                        onClick={() =>
                          setActiveIndex((prev) => (prev === seg.idx ? null : seg.idx))
                        }
                      />
                    );
                  })}
                </g>
              </svg>

              <div className="rx-pie-center" aria-live="polite">
                <strong>
                  {activeSlice ? `${activeSlice.percentage}%` : data.pieCenterValue}
                </strong>
                <span>
                  {activeSlice ? activeSlice.label : data.pieCenterLabel}
                </span>
              </div>
            </div>

            <ul className="rx-pie-legend">
              {data.slices.map((slice, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <li key={slice.label}>
                    <button
                      type="button"
                      className={`rx-pie-legend-btn${isActive ? ' is-active' : ''}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseLeave={() => setActiveIndex(null)}
                      onFocus={() => setActiveIndex(idx)}
                      onBlur={() => setActiveIndex(null)}
                      onClick={() =>
                        setActiveIndex((prev) => (prev === idx ? null : idx))
                      }
                    >
                      <span
                        className="rx-pie-swatch"
                        style={{ backgroundColor: slice.color }}
                        aria-hidden="true"
                      />
                      <span className="rx-pie-legend-text">
                        <strong>{slice.label}</strong>
                        <small>{slice.detail}</small>
                      </span>
                      <span className="rx-pie-pct">{slice.percentage}%</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Right: Visual Distribution Bar Graph */}
        <div className="rx-visual-panel">
          <div className="rx-visual-panel-title">
            <BarChart3 size={15} className="text-[#e4c390]" aria-hidden="true" />
            <div>
              <h3>{data.barTitle}</h3>
              <p>{data.barSubtitle}</p>
            </div>
          </div>

          <div className="rx-bars-list">
            {data.bars.map((bar) => (
              <div key={bar.label} className="rx-bar-row">
                <div className="rx-bar-meta">
                  <span className="rx-bar-label">{bar.label}</span>
                  <span className="rx-bar-metric">{bar.metricLabel}</span>
                </div>
                <div className="rx-bar-track" aria-hidden="true">
                  <div
                    className="rx-bar-fill"
                    style={{
                      width: `${Math.max(8, bar.percentage)}%`,
                      background: `linear-gradient(90deg, ${bar.color}dd, ${bar.color})`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
