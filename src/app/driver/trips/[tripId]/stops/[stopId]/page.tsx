'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { handleApiError } from '@/lib/api';
import { DriverTrip, DriverTripStop, getDriverTrip } from '@/lib/driverApi';
import StopActionButtons from '@/components/driver/StopActionButtons';

export default function StopDetailPage() {
  const router = useRouter();
  const params = useParams();
  const tripId = params.tripId as string;
  const stopId = params.stopId as string;

  const [trip, setTrip] = useState<DriverTrip | null>(null);
  const [stop, setStop] = useState<DriverTripStop | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getDriverTrip(tripId);
      setTrip(data);
      const found = (data.trip_stops ?? []).find((s) => String(s.id) === stopId) ?? null;
      setStop(found);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, [tripId, stopId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  if (!trip || !stop) {
    return <p className="p-4 text-center text-sm text-gray-400">Stop tidak ditemukan</p>;
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-shrink-0 border-b border-gray-200 bg-white px-4 py-3">
        <button
          type="button"
          onClick={() => router.push(`/driver/trips/${trip.id}`)}
          className="mb-2 flex items-center gap-1.5 text-sm text-gray-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </button>
        <p className="font-bold text-gray-900">{stop.supplier?.name ?? `Supplier #${stop.supplier_id}`}</p>
        <p className="text-sm text-gray-500">{stop.pallet_type?.code ?? `Pallet #${stop.pallet_type_id}`}</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-5 grid grid-cols-3 gap-2 rounded-xl border border-gray-200 bg-white p-3 text-center">
          <div>
            <p className="text-xs text-gray-400">Plan</p>
            <p className="text-lg font-bold text-gray-900">{stop.pallet_plan_qty}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Safety</p>
            <p className="text-lg font-bold text-gray-900">{stop.safety_stock}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Remarks</p>
            <p className="truncate text-sm text-gray-600">{stop.remarks || '-'}</p>
          </div>
        </div>

        <StopActionButtons tripId={trip.id} stop={stop} onUpdated={(updated) => setStop(updated)} />
      </div>
    </div>
  );
}