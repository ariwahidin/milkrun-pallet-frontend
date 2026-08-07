'use client';

import React, { useEffect, useRef } from 'react';

interface DateStripProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  daysBefore?: number;
  daysAfter?: number;
}

function formatDateKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function DateStrip({ selectedDate, onSelectDate, daysBefore = 7, daysAfter = 14 }: DateStripProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dates: Date[] = [];
  for (let i = -daysBefore; i <= daysAfter; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    dates.push(d);
  }

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={scrollRef}
      className="flex gap-2 overflow-x-auto px-4 py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {dates.map((d) => {
        const key = formatDateKey(d);
        const isSelected = key === selectedDate;
        const isToday = key === formatDateKey(today);

        return (
          <button
            key={key}
            ref={isSelected ? selectedRef : undefined}
            type="button"
            onClick={() => onSelectDate(key)}
            className={`flex min-w-[52px] flex-shrink-0 flex-col items-center rounded-xl px-2.5 py-2 transition-colors ${
              isSelected
                ? 'bg-primary-600 text-white'
                : isToday
                ? 'border border-primary-300 text-primary-600'
                : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <span className="text-[11px] font-medium opacity-80">{DAY_LABELS[d.getDay()]}</span>
            <span className="text-lg font-bold leading-tight">{d.getDate()}</span>
          </button>
        );
      })}
    </div>
  );
}