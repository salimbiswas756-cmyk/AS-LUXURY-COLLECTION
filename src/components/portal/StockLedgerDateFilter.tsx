import React from 'react';
import { Calendar } from 'lucide-react';
import { toYmd } from './DateRangePicker';

export type StockLedgerDatePreset = 'all' | 'today' | 'week' | 'month' | 'custom';

export interface StockLedgerDateFilterValue {
  preset: StockLedgerDatePreset;
  startDate: string; // YYYY-MM-DD or ''
  endDate: string;   // YYYY-MM-DD or ''
}

export function getStockLedgerPresetRange(
  preset: Exclude<StockLedgerDatePreset, 'custom'>
): { startDate: string; endDate: string } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayStr = toYmd(today);

  switch (preset) {
    case 'all':
      return { startDate: '', endDate: '' };
    case 'today':
      return { startDate: todayStr, endDate: todayStr };
    case 'week': {
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      return { startDate: toYmd(start), endDate: todayStr };
    }
    case 'month': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { startDate: toYmd(start), endDate: todayStr };
    }
  }
}

export function matchesStockLedgerDateFilter(
  isoDate: string,
  filter: StockLedgerDateFilterValue
): boolean {
  if (filter.preset === 'all' && !filter.startDate && !filter.endDate) {
    return true;
  }
  const ymd = toYmd(new Date(isoDate));
  if (filter.startDate && ymd < filter.startDate) return false;
  if (filter.endDate && ymd > filter.endDate) return false;
  return true;
}

interface StockLedgerDateFilterProps {
  value: StockLedgerDateFilterValue;
  onChange: (next: StockLedgerDateFilterValue) => void;
}

const PRESETS: { id: StockLedgerDatePreset; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'custom', label: 'Custom' },
];

export const StockLedgerDateFilter: React.FC<StockLedgerDateFilterProps> = ({
  value,
  onChange,
}) => {
  const todayStr = toYmd(new Date());

  const handlePreset = (preset: StockLedgerDatePreset) => {
    if (preset === 'custom') {
      const fallback = getStockLedgerPresetRange('week');
      onChange({
        preset: 'custom',
        startDate: value.startDate || fallback.startDate,
        endDate: value.endDate || todayStr,
      });
      return;
    }
    const range = getStockLedgerPresetRange(preset);
    onChange({
      preset,
      startDate: range.startDate,
      endDate: range.endDate,
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
        <Calendar className="w-3.5 h-3.5 text-slate-400 mx-1.5 shrink-0" />
        {PRESETS.map((p) => {
          const active = value.preset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePreset(p.id)}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#EA580C] text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700/60'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {value.preset === 'custom' && (
        <div className="inline-flex flex-wrap items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs">
          <span className="text-[11px] font-medium text-slate-400">From</span>
          <input
            type="date"
            value={value.startDate}
            max={value.endDate || undefined}
            onChange={(e) =>
              onChange({
                preset: 'custom',
                startDate: e.target.value,
                endDate: value.endDate,
              })
            }
            className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
          />
          <span className="text-slate-300 dark:text-slate-600">→</span>
          <span className="text-[11px] font-medium text-slate-400">To</span>
          <input
            type="date"
            value={value.endDate}
            min={value.startDate || undefined}
            onChange={(e) =>
              onChange({
                preset: 'custom',
                startDate: value.startDate,
                endDate: e.target.value,
              })
            }
            className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
          />
        </div>
      )}
    </div>
  );
};
