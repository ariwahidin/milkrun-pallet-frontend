'use client';

import React from 'react';
import { ChevronRight, Truck } from 'lucide-react';
import { DriverTrip } from '@/lib/driverApi';

interface TripListItemProps {
  trip: DriverTrip;
  onClick: () => void;
}

const statusStyle: Record<string, string> = {
  completed: 'bg-green-100 text-green-700',
  in_progress: 'bg-amber-100 text-amber-700',
};

export default function TripListItem({ trip, onClick }: TripListItemProps) {
  const stopCount = trip.trip_stops?.length ?? 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm active:bg-gray-50"
    >
      <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-primary-100">
        <Truck className="h-5 w-5 text-primary-600" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-semibold text-gray-900">{trip.trip_number}</p>
          <span
            className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              statusStyle[trip.status] ?? 'bg-gray-100 text-gray-600'
            }`}
          >
            {trip.status}
          </span>
        </div>
        <p className="truncate text-sm text-gray-500">
          {trip.route?.code} — {trip.route?.name} · Cycle {trip.cycle_number}
        </p>
        <p className="text-xs text-gray-400">{stopCount} stop</p>
      </div>
      <ChevronRight className="h-5 w-5 flex-shrink-0 text-gray-300" />
    </button>
  );
}