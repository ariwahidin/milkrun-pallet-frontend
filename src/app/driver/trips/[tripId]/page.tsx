'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { handleApiError } from '@/lib/api';
import { DriverTrip, getDriverTrip } from '@/lib/driverApi';
import StopListItem from '@/components/driver/StopListItem';

export default function TripStopsPage() {
  const router = useRouter();
  const params = useParams();
  const tripId = params.tripId as string;

  const [trip, setTrip] = useState<DriverTrip | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTrip = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getDriverTrip(tripId);
      setTrip(data);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    fetchTrip();
  }, [fetchTrip]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  if (!trip) {
    return <p className="p-4 text-center text-sm text-gray-400">Trip tidak ditemukan</p>;
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-shrink-0 border-b border-gray-200 bg-white px-4 py-3">
        <button
          type="button"
          onClick={() => router.push('/driver')}
          className="mb-2 flex items-center gap-1.5 text-sm text-gray-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </button>
        <p className="font-bold text-gray-900">{trip.trip_number}</p>
        <p className="text-sm text-gray-500">
          {trip.route?.code} — {trip.route?.name} · Cycle {trip.cycle_number}
        </p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {(trip.trip_stops ?? []).map((stop) => (
          <StopListItem
            key={stop.id}
            stop={stop}
            onClick={() => router.push(`/driver/trips/${trip.id}/stops/${stop.id}`)}
          />
        ))}
      </div>
    </div>
  );
}