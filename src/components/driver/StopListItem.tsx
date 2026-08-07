'use client';

import React from 'react';
import { ChevronRight, CheckCircle2, Circle } from 'lucide-react';
import { DriverTripStop } from '@/lib/driverApi';

interface StopListItemProps {
  stop: DriverTripStop;
  onClick: () => void;
}

export default function StopListItem({ stop, onClick }: StopListItemProps) {
  const isDone = stop.pallet_dropped_qty > 0 || stop.pallet_picked_up_qty > 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm active:bg-gray-50"
    >
      {isDone ? (
        <CheckCircle2 className="h-6 w-6 flex-shrink-0 text-green-500" />
      ) : (
        <Circle className="h-6 w-6 flex-shrink-0 text-gray-300" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-gray-900">{stop.supplier?.name ?? `Supplier #${stop.supplier_id}`}</p>
        <p className="truncate text-sm text-gray-500">
          {stop.pallet_type?.code ?? `Pallet #${stop.pallet_type_id}`} · Plan {stop.pallet_plan_qty}
        </p>
        <p className="text-xs text-gray-400">
          IN {stop.pallet_dropped_qty} · OUT {stop.pallet_picked_up_qty} · Safety {stop.safety_stock}
        </p>
      </div>
      <ChevronRight className="h-5 w-5 flex-shrink-0 text-gray-300" />
    </button>
  );
}