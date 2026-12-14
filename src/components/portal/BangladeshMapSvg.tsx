import React, { useState } from 'react';
import { BangladeshDivision } from '../../portal/types';
import { BANGLADESH_DISTRICTS, DIVISION_BN_LABELS } from '../../portal/bdLocations';

export type MapMetric = 'Orders' | 'Customers' | 'Total COD' | 'Delivered' | 'Cancelled';

export interface DivisionMetricSummary {
  orders: number;
  customers: number;
  cod: number;
  delivered: number;
  cancelled: number;
  bestCourier: string;
}

export interface DistrictMetricSummary {
  orders: number;
  customers: number;
  cod: number;
  delivered: number;
  cancelled: number;
  bestCourier: string;
  thanaCount: number;
}

interface BangladeshMapSvgProps {
  divisionMetrics: Record<BangladeshDivision, DivisionMetricSummary>;
  districtMetrics?: Record<string, DistrictMetricSummary>;
  metric: MapMetric;
  selectedDiv: BangladeshDivision | null;
  selectedDistrict?: string | null;
  onSelectDiv: (div: BangladeshDivision | null) => void;
  onSelectDistrict?: (district: string | null, division: BangladeshDivision) => void;
  showDistrictPins?: boolean;
  zoom: number;
}

const BD_DIVISIONS_GEO: {
  division: BangladeshDivision;
  d: string;
  labelX: number;
  labelY: number;
}[] = [
  {
    division: 'Rangpur',
    d: 'M120,26 L145,32 L162,52 L186,48 L205,68 L224,96 L216,126 L212,144 L202,164 L178,158 L146,150 L114,154 L84,144 L82,118 L66,98 L78,72 L96,58 L104,36 Z',
    labelX: 146,
    labelY: 102,
  },
  {
    division: 'Rajshahi',
    d: 'M84,144 L114,154 L146,150 L178,158 L202,164 L206,192 L198,218 L192,246 L180,268 L164,282 L134,278 L114,266 L98,272 L82,256 L64,244 L54,224 L72,206 L78,184 L92,166 Z',
    labelX: 138,
    labelY: 214,
  },
  {
    division: 'Mymensingh',
    d: 'M216,126 L235,134 L265,132 L292,138 L318,146 L312,192 L306,224 L286,232 L256,220 L226,222 L198,218 L206,192 L202,164 L212,144 Z',
    labelX: 256,
    labelY: 180,
  },
  {
    division: 'Sylhet',
    d: 'M318,146 L354,140 L396,148 L436,156 L452,174 L442,198 L426,206 L424,228 L406,246 L382,248 L368,272 L350,278 L330,270 L318,252 L306,224 L312,192 Z',
    labelX: 378,
    labelY: 204,
  },
  {
    division: 'Dhaka',
    d: 'M198,218 L226,222 L256,220 L286,232 L306,224 L318,252 L330,270 L318,294 L306,324 L294,352 L282,376 L288,396 L264,388 L236,388 L214,396 L198,368 L184,336 L174,306 L164,282 L180,268 L192,246 Z',
    labelX: 245,
    labelY: 308,
  },
  {
    division: 'Khulna',
    d: 'M98,272 L114,266 L134,278 L164,282 L174,306 L184,336 L198,368 L214,396 L208,428 L202,458 L202,486 L188,504 L172,492 L158,508 L142,496 L126,508 L112,488 L108,456 L118,424 L112,392 L102,368 L94,344 L108,318 L92,294 Z',
    labelX: 152,
    labelY: 400,
  },
  {
    division: 'Barishal',
    d: 'M214,396 L236,388 L264,388 L288,396 L296,424 L292,466 L276,494 L266,480 L258,502 L238,506 L224,488 L214,500 L202,486 L202,458 L208,428 Z M299,432 L311,428 L315,468 L303,484 L297,462 Z',
    labelX: 248,
    labelY: 444,
  },
  {
    division: 'Chattogram',
    d: 'M330,270 L350,278 L342,304 L358,324 L356,354 L378,366 L396,356 L422,364 L436,392 L454,418 L448,456 L462,492 L452,524 L432,534 L428,566 L438,596 L426,602 L412,574 L402,536 L392,492 L382,454 L366,424 L348,408 L326,416 L312,402 L288,396 L282,376 L294,352 L306,324 L318,294 Z M322,424 L334,422 L338,440 L324,442 Z M344,418 L354,416 L356,430 L345,432 Z',
    labelX: 386,
    labelY: 398,
  },
];

const METRIC_PALETTES: Record<
  MapMetric,
  { zero: string; low: string; mid: string; high: string; barGradient: string; accent: string }
> = {
  Orders: {
    zero: '#E2E8F0',
    low: '#FED7AA',
    mid: '#F97316',
    high: '#9A3412',
    barGradient: 'from-[#FED7AA] via-[#F97316] to-[#9A3412]',
    accent: '#EA580C',
  },
  Customers: {
    zero: '#E2E8F0',
    low: '#BAE6FD',
    mid: '#0284C7',
    high: '#0C4A6E',
    barGradient: 'from-[#BAE6FD] via-[#0284C7] to-[#0C4A6E]',
    accent: '#0284C7',
  },
  'Total COD': {
    zero: '#E2E8F0',
    low: '#FDE68A',
    mid: '#D97706',
    high: '#78350F',
    barGradient: 'from-[#FDE68A] via-[#D97706] to-[#78350F]',
    accent: '#D97706',
  },
  Delivered: {
    zero: '#E2E8F0',
    low: '#A7F3D0',
    mid: '#059669',
    high: '#064E3B',
    barGradient: 'from-[#A7F3D0] via-[#059669] to-[#064E3B]',
    accent: '#059669',
  },
  Cancelled: {
    zero: '#E2E8F0',
    low: '#FECDD3',
    mid: '#E11D48',
    high: '#881337',
    barGradient: 'from-[#FECDD3] via-[#E11D48] to-[#881337]',
    accent: '#E11D48',
  },
};

function getMetricValue(
  m: Pick<DivisionMetricSummary, 'orders' | 'customers' | 'cod' | 'delivered' | 'cancelled'>,
  metric: MapMetric
): number {
  switch (metric) {
    case 'Orders':
      return m.orders;
    case 'Customers':
      return m.customers;
    case 'Total COD':
      return m.cod;
    case 'Delivered':
      return m.delivered;
    case 'Cancelled':
      return m.cancelled;
  }
}

function formatMetricValue(val: number, metric: MapMetric): string {
  if (metric === 'Total COD') {
    if (val >= 1000) return `৳${(val / 1000).toFixed(1)}K`;
    return `৳${val.toLocaleString()}`;
  }
  return String(val);
}

export const BangladeshMapSvg: React.FC<BangladeshMapSvgProps> = ({
  divisionMetrics,
  districtMetrics = {},
  metric,
  selectedDiv,
  selectedDistrict = null,
  onSelectDiv,
  onSelectDistrict,
  showDistrictPins = true,
  zoom,
}) => {
  const [hoveredDiv, setHoveredDiv] = useState<BangladeshDivision | null>(null);
  const [hoveredDistrict, setHoveredDistrict] = useState<string | null>(null);
  const palette = METRIC_PALETTES[metric];

  const allValues = BD_DIVISIONS_GEO.map((g) => getMetricValue(divisionMetrics[g.division], metric));
  const maxVal = Math.max(1, ...allValues);

  const activeHoverDistObj = hoveredDistrict
    ? BANGLADESH_DISTRICTS.find((d) => d.name === hoveredDistrict)
    : null;
  const activeHoverDistMetric = hoveredDistrict ? districtMetrics[hoveredDistrict] : null;
  const activeHoverInfo = hoveredDiv ? divisionMetrics[hoveredDiv] : null;

  const visibleDistricts = selectedDiv
    ? BANGLADESH_DISTRICTS.filter((d) => d.division === selectedDiv)
    : BANGLADESH_DISTRICTS;

  return (
    <div className="relative w-full flex items-center justify-center">
      {/* Top-Left Heat Legend */}
      <div className="absolute left-1 top-1 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/80 dark:border-slate-700 rounded-xl px-3 py-2 shadow-xs">
        <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100 mb-1.5">
          {metric}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold text-slate-400 tabular-nums">0</span>
          <div className={`w-20 h-2 rounded-full bg-gradient-to-r ${palette.barGradient}`} />
          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
            {formatMetricValue(maxVal, metric)}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 dark:bg-slate-700 inline-block" />
            None
          </span>
          {showDistrictPins && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F172A] border border-white inline-block" />
              জেলা ({visibleDistricts.length})
            </span>
          )}
        </div>
      </div>

      {/* Hover Floating Tooltip (District priority over Division) */}
      {activeHoverDistObj ? (
        <div className="pointer-events-none absolute left-1 bottom-1 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-orange-300 dark:border-orange-500/40 rounded-xl px-3.5 py-2.5 shadow-lg min-w-[205px]">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
              {activeHoverDistObj.name} ({activeHoverDistObj.bn})
            </span>
            <span className="text-[10px] font-semibold text-[#EA580C]">
              {activeHoverDistObj.division}
            </span>
          </div>
          <div className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
            <div className="flex justify-between gap-4">
              <span>Thanas (থানা)</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {activeHoverDistObj.thanas.length} টি
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span>Orders</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {activeHoverDistMetric?.orders ?? 0}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span>Total COD</span>
              <span className="font-bold text-slate-900 dark:text-white">
                ৳{(activeHoverDistMetric?.cod ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span>Delivery rate</span>
              <span className="font-bold text-emerald-600">
                {activeHoverDistMetric?.orders
                  ? Math.round(
                      (activeHoverDistMetric.delivered / activeHoverDistMetric.orders) * 100
                    )
                  : 0}
                %
              </span>
            </div>
          </div>
        </div>
      ) : (
        hoveredDiv &&
        activeHoverInfo && (
          <div className="pointer-events-none absolute left-1 bottom-1 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 shadow-lg min-w-[185px]">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                {hoveredDiv} ({DIVISION_BN_LABELS[hoveredDiv]})
              </span>
              <span className="text-[10px] font-semibold text-[#EA580C]">
                Click to filter
              </span>
            </div>
            <div className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
              <div className="flex justify-between gap-4">
                <span>Orders</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {activeHoverInfo.orders}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Total COD</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  ৳{activeHoverInfo.cod.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Delivery rate</span>
                <span className="font-bold text-emerald-600">
                  {activeHoverInfo.orders
                    ? Math.round((activeHoverInfo.delivered / activeHoverInfo.orders) * 100)
                    : 0}
                  %
                </span>
              </div>
            </div>
          </div>
        )
      )}

      {/* High-Detail Interlocking Bangladesh 8-Division + 64-District Map */}
      <svg
        viewBox="0 0 500 620"
        className="w-full max-w-[430px] max-h-[450px] transition-transform duration-200 select-none"
        style={{ transform: `scale(${zoom})` }}
      >
        <defs>
          <filter id="bdMapShadow" x="-8%" y="-6%" width="116%" height="114%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.10" />
          </filter>
        </defs>

        <g filter="url(#bdMapShadow)">
          {BD_DIVISIONS_GEO.map((geo) => {
            const m = divisionMetrics[geo.division];
            const val = getMetricValue(m, metric);
            const ratio = val / maxVal;
            const isSelected = selectedDiv === geo.division;
            const isHovered = hoveredDiv === geo.division;
            const dimmed = Boolean(selectedDiv && !isSelected);

            const fill =
              val === 0
                ? palette.zero
                : ratio >= 0.65
                  ? palette.high
                  : ratio >= 0.25
                    ? palette.mid
                    : palette.low;

            const darkLabel = ratio < 0.25 || val === 0;

            return (
              <g
                key={geo.division}
                onMouseEnter={() => setHoveredDiv(geo.division)}
                onMouseLeave={() => setHoveredDiv((c) => (c === geo.division ? null : c))}
                onClick={() => onSelectDiv(isSelected ? null : geo.division)}
                className="cursor-pointer transition-opacity duration-200"
                opacity={dimmed ? 0.42 : 1}
              >
                <path
                  d={geo.d}
                  fill={fill}
                  stroke={isSelected ? '#F59E0B' : isHovered ? '#1E293B' : '#FFFFFF'}
                  strokeWidth={isSelected ? 2.8 : isHovered ? 2.2 : 1.7}
                  strokeLinejoin="round"
                  className="transition-colors duration-150"
                />
                {(!showDistrictPins || !selectedDiv) && (
                  <>
                    <text
                      x={geo.labelX}
                      y={geo.labelY - 3}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill={darkLabel ? '#0F172A' : '#FFFFFF'}
                    >
                      {geo.division}
                    </text>
                    <text
                      x={geo.labelX}
                      y={geo.labelY + 11}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="800"
                      fill={darkLabel ? palette.accent : '#FEF3C7'}
                    >
                      {formatMetricValue(val, metric)}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </g>

        {/* Subtle Major River Courses (Jamuna, Padma, Meghna) */}
        <g
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.45"
          pointerEvents="none"
        >
          <path d="M214,96 Q206,160 196,225 Q188,268 178,298" />
          <path d="M104,264 Q154,288 214,326 Q254,358 292,398" />
          <path d="M312,248 Q298,314 288,396" />
        </g>

        {/* Interactive 64-District (জেলা) Pins */}
        {showDistrictPins && (
          <g>
            {visibleDistricts.map((dist) => {
              const dm = districtMetrics[dist.name];
              const dVal = dm ? getMetricValue(dm, metric) : 0;
              const isDistSelected =
                selectedDistrict?.toLowerCase() === dist.name.toLowerCase();
              const isDistHovered = hoveredDistrict === dist.name;
              const hasOrders = (dm?.orders ?? 0) > 0;
              const showLabel = Boolean(selectedDiv) || isDistSelected || isDistHovered;

              return (
                <g
                  key={`${dist.division}-${dist.name}`}
                  onMouseEnter={() => setHoveredDistrict(dist.name)}
                  onMouseLeave={() =>
                    setHoveredDistrict((prev) => (prev === dist.name ? null : prev))
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDistrict?.(isDistSelected ? null : dist.name, dist.division);
                  }}
                  className="cursor-pointer"
                >
                  {(isDistSelected || (hasOrders && !selectedDiv)) && (
                    <circle
                      cx={dist.cx}
                      cy={dist.cy}
                      r={isDistSelected ? 10 : 7.5}
                      fill={isDistSelected ? '#F97316' : '#EA580C'}
                      opacity={isDistSelected ? 0.35 : 0.22}
                    />
                  )}
                  <circle
                    cx={dist.cx}
                    cy={dist.cy}
                    r={isDistSelected ? 5.8 : isDistHovered ? 5.2 : hasOrders ? 4.4 : 2.8}
                    fill={
                      isDistSelected
                        ? '#EA580C'
                        : hasOrders
                          ? '#0F172A'
                          : '#475569'
                    }
                    stroke="#FFFFFF"
                    strokeWidth={isDistSelected || hasOrders ? 1.5 : 1}
                  />
                  {showLabel && (
                    <g pointerEvents="none">
                      <rect
                        x={dist.cx - 32}
                        y={dist.cy - 21}
                        width={64}
                        height={14}
                        rx={4}
                        fill={isDistSelected ? '#0B0B0C' : 'rgba(15,23,42,0.88)'}
                        stroke={isDistSelected ? '#F97316' : 'rgba(255,255,255,0.2)'}
                        strokeWidth={0.8}
                      />
                      <text
                        x={dist.cx}
                        y={dist.cy - 11.5}
                        textAnchor="middle"
                        fontSize="7.6"
                        fontWeight="700"
                        fill={isDistSelected ? '#FDBA74' : '#FFFFFF'}
                      >
                        {dist.bn}
                        {hasOrders && dVal > 0 ? ` (${formatMetricValue(dVal, metric)})` : ''}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* Bay of Bengal Subtle Caption */}
        <text
          x="210"
          y="565"
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          letterSpacing="3.5"
          fill="#94A3B8"
          opacity="0.7"
          pointerEvents="none"
        >
          BAY OF BENGAL
        </text>
      </svg>
    </div>
  );
};
