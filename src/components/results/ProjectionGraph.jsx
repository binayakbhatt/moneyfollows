/**
 * Responsive, zero-dependency interactive SVG year-by-year growth projection graph.
 * Compares the selected scheme/plan against Leading Bank FD, Bank Savings, and Invested Principal.
 * Supports pointer hover and keyboard/click year selection with Indian ₹ formatting.
 */
import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { formatCompactINR, formatINR } from '@/lib/formatters';

export function ProjectionGraph({
  series = [],
  schemeName = 'Selected Scheme',
  bankFdLabel = 'Leading Bank FD',
  secondaryLabel = 'Bank Savings',
  isIllustrative = false,
}) {
  const [selectedIndex, setSelectedIndex] = useState(null);

  if (!Array.isArray(series) || series.length < 2) return null;

  const activeIdx =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < series.length
      ? selectedIndex
      : series.length - 1;
  const activePoint = series[activeIdx];

  // SVG coordinate system
  const width = 640;
  const height = 240;
  const padLeft = 64;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getPrimaryVal = (p) =>
    p.primaryBenchmarkValue !== undefined ? p.primaryBenchmarkValue : p.bankFdValue || 0;
  const getSecondaryVal = (p) =>
    p.secondaryBenchmarkValue !== undefined ? p.secondaryBenchmarkValue : p.bankSavingsValue || 0;

  const maxY = Math.max(
    ...series.map((p) =>
      Math.max(p.schemeValue || 0, getPrimaryVal(p), getSecondaryVal(p), p.invested || 0)
    ),
    1
  );
  // Add 8% headroom on Y-axis
  const yCeiling = maxY * 1.08;

  const xAt = (idx) => padLeft + (idx / (series.length - 1)) * plotW;
  const yAt = (val) => padTop + plotH - (Math.max(0, val) / yCeiling) * plotH;

  const buildPath = (key) =>
    series
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(pt[key]).toFixed(1)}`)
      .join(' ');

  const buildFnPath = (getter) =>
    series
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(getter(pt)).toFixed(1)}`)
      .join(' ');

  const schemePath = buildPath('schemeValue');
  const fdPath = buildFnPath(getPrimaryVal);
  const savingsPath = buildFnPath(getSecondaryVal);
  const investedPath = buildPath('invested');

  const areaPath = `${schemePath} L ${xAt(series.length - 1).toFixed(1)} ${(
    padTop + plotH
  ).toFixed(1)} L ${xAt(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  // 4 horizontal gridlines
  const yTicks = [0, 0.33, 0.66, 1].map((frac) => ({
    val: yCeiling * frac,
    y: yAt(yCeiling * frac),
  }));

  // Pick up to 6 evenly spaced X-axis labels
  const xStep = Math.max(1, Math.ceil((series.length - 1) / 5));
  const xTicks = series
    .map((pt, idx) => ({ pt, idx }))
    .filter(({ idx }) => idx === 0 || idx === series.length - 1 || idx % xStep === 0);

  return (
    <div className="rounded-2xl border border-[#E5DFCE] bg-white p-4 sm:p-5">
      {/* Header + Legend */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#0B3B34]" aria-hidden="true" />
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0B3B34]">
            Year-by-Year Growth Projection
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#3D5C56]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0B3B34]" aria-hidden="true" />
            <span className="max-w-[180px] truncate">{schemeName}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F2B134]" aria-hidden="true" />
            <span>{bankFdLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#94A8A2]" aria-hidden="true" />
            <span>{secondaryLabel}</span>
          </span>
        </div>
      </div>

      {/* Live Selected Year Summary Strip */}
      <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-[#FAF7EE] p-2.5 text-xs sm:grid-cols-4">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
            {activePoint.year === 0 ? 'Initial' : `End of Year ${activePoint.year}`}
          </span>
          <span className="font-extrabold tabular-nums text-[#0B3B34]">
            Invested: {formatINR(activePoint.invested)}
          </span>
        </div>
        <div>
          <span className="block truncate text-[10px] font-bold uppercase tracking-wider text-[#0B3B34]">
            {schemeName}
          </span>
          <span className="font-extrabold tabular-nums text-[#0B3B34]">
            {formatINR(activePoint.schemeValue)}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8A5A00]">
            {bankFdLabel}
          </span>
          <span className="font-extrabold tabular-nums text-[#8A5A00]">
            {formatINR(getPrimaryVal(activePoint))}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
            {secondaryLabel}
          </span>
          <span className="font-extrabold tabular-nums text-[#3D5C56]">
            {formatINR(getSecondaryVal(activePoint))}
          </span>
        </div>
      </div>

      {/* Responsive SVG Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Year-by-year growth projection comparing ${schemeName} against ${bankFdLabel} and ${secondaryLabel}`}
          className="h-auto w-full min-w-[320px] select-none"
          onMouseLeave={() => setSelectedIndex(null)}
        >
          <defs>
            <linearGradient id="mf-scheme-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0B3B34" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0B3B34" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {yTicks.map((t, i) => (
            <g key={i}>
              <line
                x1={padLeft}
                y1={t.y}
                x2={width - padRight}
                y2={t.y}
                stroke="#E5DFCE"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={t.y + 4}
                textAnchor="end"
                className="fill-[#3D5C56] text-[10px] font-semibold"
              >
                {formatCompactINR(t.val)}
              </text>
            </g>
          ))}

          {/* Area under scheme curve */}
          <path d={areaPath} fill="url(#mf-scheme-fill)" />

          {/* Invested Principal Reference Line */}
          <path
            d={investedPath}
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          {/* Bank Savings Curve */}
          <path
            d={savingsPath}
            fill="none"
            stroke="#94A8A2"
            strokeWidth="2"
            strokeDasharray="5 4"
          />

          {/* Leading Bank FD Curve */}
          <path d={fdPath} fill="none" stroke="#F2B134" strokeWidth="2.5" />

          {/* Selected Scheme Curve */}
          <path d={schemePath} fill="none" stroke="#0B3B34" strokeWidth="3" />

          {/* Active Year Vertical Guide & Dots */}
          <line
            x1={xAt(activeIdx)}
            y1={padTop}
            x2={xAt(activeIdx)}
            y2={padTop + plotH}
            stroke="#0B3B34"
            strokeOpacity="0.25"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle
            cx={xAt(activeIdx)}
            cy={yAt(getSecondaryVal(activePoint))}
            r="3.5"
            fill="#94A8A2"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <circle
            cx={xAt(activeIdx)}
            cy={yAt(getPrimaryVal(activePoint))}
            r="4"
            fill="#F2B134"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <circle
            cx={xAt(activeIdx)}
            cy={yAt(activePoint.schemeValue)}
            r="5"
            fill="#0B3B34"
            stroke="#F2B134"
            strokeWidth="2"
          />

          {/* X-Axis Labels */}
          {xTicks.map(({ pt, idx }) => (
            <text
              key={idx}
              x={xAt(idx)}
              y={height - 10}
              textAnchor="middle"
              className="fill-[#3D5C56] text-[10px] font-semibold"
            >
              {pt.label}
            </text>
          ))}

          {/* Invisible Interactive Hover/Click Columns */}
          {series.map((pt, idx) => {
            const colWidth = plotW / Math.max(1, series.length - 1);
            const x = Math.max(padLeft, xAt(idx) - colWidth / 2);
            return (
              <rect
                key={idx}
                x={x}
                y={padTop}
                width={colWidth}
                height={plotH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => setSelectedIndex(idx)}
              />
            );
          })}
        </svg>
      </div>

      <p className="mt-2 text-[11px] text-[#3D5C56]">
        Hover or tap any year on the chart to inspect projected values.{' '}
        {isIllustrative
          ? 'Insurance bonus projections are illustrative, declared annually, and not guaranteed.'
          : 'Projections assume current notified rates remain unchanged over the horizon.'}
      </p>
    </div>
  );
}
