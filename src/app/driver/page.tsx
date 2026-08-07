'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { handleApiError } from '@/lib/api';
import { DriverTrip, listDriverTrips, todayDateString } from '@/lib/driverApi';
import DateStrip from '@/components/driver/DateStrip';
import TripListItem from '@/components/driver/TripListItem';

export default function DriverHomePage() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(todayDateString());
  const [trips, setTrips] = useState<DriverTrip[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTrips = useCallback(async (date: string) => {
    setLoading(true);
    try {
      const data = await listDriverTrips(date);
      setTrips(data);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrips(selectedDate);
  }, [selectedDate, fetchTrips]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex-shrink-0 border-b border-gray-200 bg-white">
        <DateStrip selectedDate={selectedDate} onSelectDate={setSelectedDate} />
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
          </div>
        ) : trips.length === 0 ? (
          <p className="mt-10 text-center text-sm text-gray-400">Tidak ada trip pada tanggal ini</p>
        ) : (
          <div className="space-y-3">
            {trips.map((trip) => (
              <TripListItem key={trip.id} trip={trip} onClick={() => router.push(`/driver/trips/${trip.id}`)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}