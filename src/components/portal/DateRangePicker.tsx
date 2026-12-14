import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

export type DatePreset =
  | 'Today'
  | 'Yesterday'
  | 'Last 7 days'
  | 'This month'
  | 'Last month'
  | 'Last 3 months'
  | 'This year'
  | 'Lifetime'
  | 'Custom range';

export interface DateRangeValue {
  period: DatePreset;
  startDate: string; // YYYY-MM-DD or '' for Lifetime
  endDate: string;   // YYYY-MM-DD or '' for Lifetime
}

const PRESET_LIST: Exclude<DatePreset, 'Custom range'>[] = [
  'Today',
  'Yesterday',
  'Last 7 days',
  'This month',
  'Last month',
  'Last 3 months',
  'This year',
  'Lifetime',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPresetRange(preset: Exclude<DatePreset, 'Custom range'>): {
  startDate: string;
  endDate: string;
} {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayStr = toYmd(today);

  switch (preset) {
    case 'Today':
      return { startDate: todayStr, endDate: todayStr };
    case 'Yesterday': {
      const yest = new Date(today);
      yest.setDate(yest.getDate() - 1);
      const s = toYmd(yest);
      return { startDate: s, endDate: s };
    }
    case 'Last 7 days': {
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      return { startDate: toYmd(start), endDate: todayStr };
    }
    case 'This month': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { startDate: toYmd(start), endDate: todayStr };
    }
    case 'Last month': {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      return { startDate: toYmd(start), endDate: toYmd(end) };
    }
    case 'Last 3 months': {
      const start = new Date(today.getFullYear(), today.getMonth() - 2, 1);
      return { startDate: toYmd(start), endDate: todayStr };
    }
    case 'This year': {
      const start = new Date(today.getFullYear(), 0, 1);
      return { startDate: toYmd(start), endDate: todayStr };
    }
    case 'Lifetime':
      return { startDate: '', endDate: '' };
  }
}

export function formatShortRange(startDate: string, endDate: string): string {
  if (!startDate && !endDate) return 'All time';
  if (!startDate) return endDate;
  const s = new Date(`${startDate}T00:00:00`);
  const e = new Date(`${(endDate || startDate)}T00:00:00`);
  const sMonth = s.toLocaleDateString('en-US', { month: 'short' });
  const eMonth = e.toLocaleDateString('en-US', { month: 'short' });
  if (startDate === endDate || !endDate) {
    return `${sMonth} ${s.getDate()}, ${s.getFullYear()}`;
  }
  if (s.getFullYear() === e.getFullYear()) {
    return `${sMonth} ${s.getDate()} – ${eMonth} ${e.getDate()}, ${e.getFullYear()}`;
  }
  return `${sMonth} ${s.getDate()}, ${s.getFullYear()} – ${eMonth} ${e.getDate()}, ${e.getFullYear()}`;
}

function getMonthGrid(year: number, month: number): (string | null)[] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toYmd(new Date(year, month, d)));
  }
  return cells;
}

function countDaysInclusive(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 0;
  const s = new Date(`${startDate}T00:00:00`).getTime();
  const e = new Date(`${endDate}T00:00:00`).getTime();
  return Math.max(1, Math.round((e - s) / 86400000) + 1);
}

interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [draftPreset, setDraftPreset] = useState<DatePreset>(value.period);
  const [draftStart, setDraftStart] = useState<string>(value.startDate);
  const [draftEnd, setDraftEnd] = useState<string>(value.endDate);

  const todayYmd = useMemo(() => toYmd(new Date()), []);
  const [rightMonth, setRightMonth] = useState<{ year: number; month: number }>(() => {
    const base = value.endDate ? new Date(`${value.endDate}T00:00:00`) : new Date();
    return { year: base.getFullYear(), month: base.getMonth() };
  });

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setDraftPreset(value.period);
    setDraftStart(value.startDate);
    setDraftEnd(value.endDate);
    const base = value.endDate ? new Date(`${value.endDate}T00:00:00`) : new Date();
    setRightMonth({ year: base.getFullYear(), month: base.getMonth() });
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const leftMonth = useMemo(() => {
    const d = new Date(rightMonth.year, rightMonth.month - 1, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  }, [rightMonth]);

  const shiftMonth = (delta: number) => {
    setRightMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const handlePresetClick = (preset: Exclude<DatePreset, 'Custom range'>) => {
    const range = getPresetRange(preset);
    setDraftPreset(preset);
    setDraftStart(range.startDate);
    setDraftEnd(range.endDate);
    if (range.endDate) {
      const endObj = new Date(`${range.endDate}T00:00:00`);
      setRightMonth({ year: endObj.getFullYear(), month: endObj.getMonth() });
    }
    onChange({
      period: preset,
      startDate: range.startDate,
      endDate: range.endDate,
    });
    setOpen(false);
  };

  const handleDayClick = (ymd: string) => {
    setDraftPreset('Custom range');
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(ymd);
      setDraftEnd('');
      return;
    }
    if (ymd < draftStart) {
      setDraftEnd(draftStart);
      setDraftStart(ymd);
    } else {
      setDraftEnd(ymd);
    }
  };

  const handleApply = () => {
    if (draftPreset === 'Lifetime') {
      onChange({ period: 'Lifetime', startDate: '', endDate: '' });
      setOpen(false);
      return;
    }
    const start = draftStart || value.startDate;
    const end = draftEnd || start;
    onChange({
      period: draftPreset,
      startDate: start,
      endDate: end,
    });
    setOpen(false);
  };

  const dayCount =
    draftPreset === 'Lifetime'
      ? null
      : draftStart && draftEnd
      ? countDaysInclusive(draftStart, draftEnd)
      : draftStart
      ? 1
      : 0;

  const renderMonth = (year: number, month: number) => {
    const cells = getMonthGrid(year, month);
    const title = new Date(year, month, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    return (
      <div className="w-[238px] shrink-0">
        <p className="text-center text-xs font-bold text-slate-900 dark:text-white mb-3">
          {title}
        </p>
        <div className="grid grid-cols-7 text-center text-[11px] font-medium text-slate-400 mb-1.5">
          {WEEKDAYS.map((w) => (
            <span key={w} className="py-1">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-x-0 gap-y-1 text-center text-xs">
          {cells.map((ymd, idx) => {
            if (!ymd) return <div key={`empty-${idx}`} className="h-8" />;
            const dayNum = Number(ymd.slice(8, 10));
            const isStart = Boolean(draftStart && ymd === draftStart);
            const isEnd = Boolean(draftEnd && ymd === draftEnd);
            const isSingle = isStart && (!draftEnd || draftStart === draftEnd);
            const isSelectedEdge = isStart || isEnd;
            const inRange = Boolean(
              draftStart && draftEnd && ymd > draftStart && ymd < draftEnd
            );
            const isToday = ymd === todayYmd;
            const isFuture = ymd > todayYmd;
            const colIndex = idx % 7;

            return (
              <div
                key={ymd}
                className={`h-8 flex items-center justify-center relative ${
                  inRange
                    ? `bg-[#E0E7FF] dark:bg-indigo-950/60 ${
                        colIndex === 0 ? 'rounded-l-lg' : ''
                      } ${colIndex === 6 ? 'rounded-r-lg' : ''}`
                    : ''
                }`}
              >
                {isStart && !isSingle && draftEnd && colIndex < 6 && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 right-0 w-1/2 bg-[#E0E7FF] dark:bg-indigo-950/60"
                  />
                )}
                {isEnd && !isSingle && colIndex > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1/2 bg-[#E0E7FF] dark:bg-indigo-950/60"
                  />
                )}
                <button
                  type="button"
                  onClick={() => handleDayClick(ymd)}
                  className={`w-full h-8 flex flex-col items-center justify-center relative z-10 transition-colors cursor-pointer ${
                    isSelectedEdge
                      ? 'bg-[#EA580C] text-white font-bold rounded-lg shadow-xs'
                      : inRange
                      ? 'text-slate-900 dark:text-indigo-100 font-semibold hover:bg-indigo-200/70 dark:hover:bg-indigo-900/60 rounded-md'
                      : isFuture
                      ? 'text-slate-300 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg'
                      : 'text-slate-800 dark:text-slate-200 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg'
                  }`}
                >
                  <span className="leading-none tabular-nums">{dayNum}</span>
                  {isToday && (
                    <span
                      className={`w-1 h-1 rounded-full mt-0.5 ${
                        isSelectedEdge ? 'bg-amber-400' : 'bg-amber-500'
                      }`}
                    />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs transition-colors cursor-pointer"
      >
        <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        <span className="font-bold text-slate-900 dark:text-white">{value.period}</span>
        <span className="text-slate-400 font-medium">
          {value.period === 'Lifetime'
            ? 'All time'
            : formatShortRange(value.startDate, value.endDate)}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-50 w-max max-w-[calc(100vw-24px)] overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl">
          <div className="flex flex-col md:flex-row">
            {/* Left Preset Sidebar */}
            <div className="w-full md:w-[154px] shrink-0 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800 p-2.5 flex md:flex-col flex-wrap gap-1 bg-white dark:bg-slate-900">
              {PRESET_LIST.map((preset) => {
                const active = draftPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    className={`text-left px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E0E7FF] dark:bg-indigo-950/80 text-[#C2410C] dark:text-indigo-200'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            {/* Right Dual-Month Custom Range Calendar */}
            <div className="p-4 sm:p-5 flex flex-col justify-between shrink-0">
              <div>
                <div className="flex items-center justify-between mb-4 px-1">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Custom range
                  </span>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-6">
                  {renderMonth(leftMonth.year, leftMonth.month)}
                  {renderMonth(rightMonth.year, rightMonth.month)}
                </div>
              </div>

              <div className="pt-3.5 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                <span className="text-xs text-slate-500 font-medium tabular-nums">
                  {dayCount === null
                    ? 'All dates'
                    : draftStart && !draftEnd
                    ? 'Select end date'
                    : `${dayCount} ${dayCount === 1 ? 'day' : 'days'}`}
                </span>
                <button
                  type="button"
                  onClick={handleApply}
                  className="px-5 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-indigo-700 shadow-xs cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
