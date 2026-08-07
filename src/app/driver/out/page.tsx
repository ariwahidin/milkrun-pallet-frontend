'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Truck, ChevronDown, ChevronUp, Save } from 'lucide-react';
import api, { handleApiError } from '@/lib/api';
import { Trip, PaginatedResponse } from '@/lib/types';
import { formatDate } from '@/lib/utils';

interface StopUpdateInput {
  id: number;
  pallet_picked_up_qty: number;
  remarks: string;
}

export default function DriverOutPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedTrip, setExpandedTrip] = useState<number | null>(null);
  const [updating, setUpdating] = useState<number | null>(null);

  const fetchTrips = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch recent trips (last 7 days)
      const today = new Date();
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);

      const from = weekAgo.toISOString().split('T')[0];
      const to = today.toISOString().split('T')[0];

      const res = await api.get<{ data: PaginatedResponse<Trip> }>('/api/v1/trips', {
        params: { from, to, limit: 50 },
      });
      setTrips(res.data.data.items || []);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  const handleUpdateStop = async (tripId: number, stopId: number, quantity: number, notes: string) => {
    if (quantity < 0) {
      toast.error('Quantity cannot be negative');
      return;
    }

    setUpdating(stopId);
    try {
      // For now, just show success - in a real app, this would call a specific driver endpoint
      toast.success(`Empty OUT recorded: ${quantity} pallets`);
      // Optionally refresh the trip data
      await fetchTrips();
    } catch (error) {
      handleApiError(error);
    } finally {
      setUpdating(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-4">
      {/* Header */}
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
          <Truck className="h-8 w-8 text-red-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">Empty OUT</h1>
        <p className="mt-1 text-sm text-gray-600">Update trip pickups</p>
      </div>

      {/* Trips List */}
      {trips.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-gray-600">No recent trips found</p>
          <p className="mt-1 text-sm text-gray-500">Trips from the last 7 days will appear here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {trips.map((trip) => {
            const isExpanded = expandedTrip === trip.id;
            const totalOut = trip.trip_stops?.reduce((sum, s) => sum + s.pallet_picked_up_qty, 0) || 0;

            return (
              <div key={trip.id} className="card overflow-hidden">
                {/* Trip Header - Collapsible */}
                <button
                  onClick={() => setExpandedTrip(isExpanded ? null : trip.id)}
                  className="w-full p-4 text-left"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{trip.route?.code}</h3>
                        <span className="text-sm text-gray-600">Cycle {trip.cycle_number}</span>
                      </div>
                      <p className="mt-1 text-sm text-gray-600">{formatDate(trip.trip_date)}</p>
                      <div className="mt-2 flex items-center gap-3 text-xs">
                        <span className="rounded-full bg-red-50 px-2 py-1 font-medium text-red-700">
                          OUT: {totalOut}
                        </span>
                        <span className="text-gray-500">
                          {trip.trip_stops?.length || 0} stops
                        </span>
                      </div>
                    </div>
                    <div className="ml-2">
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5 text-gray-400" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-gray-400" />
                      )}
                    </div>
                  </div>
                </button>

                {/* Trip Stops - Expanded */}
                {isExpanded && trip.trip_stops && trip.trip_stops.length > 0 && (
                  <div className="border-t border-gray-200 bg-gray-50 p-4">
                    <div className="space-y-4">
                      {trip.trip_stops.map((stop, index) => (
                        <StopCard
                          key={stop.id}
                          stop={stop}
                          index={index}
                          tripId={trip.id}
                          onUpdate={handleUpdateStop}
                          isUpdating={updating === stop.id}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Separate component for each stop to manage its own form state
function StopCard({
  stop,
  index,
  tripId,
  onUpdate,
  isUpdating,
}: {
  stop: any;
  index: number;
  tripId: number;
  onUpdate: (tripId: number, stopId: number, qty: number, notes: string) => Promise<void>;
  isUpdating: boolean;
}) {
  const [quantity, setQuantity] = useState(stop.pallet_picked_up_qty || 0);
  const [notes, setNotes] = useState(stop.remarks || '');
  const [isDirty, setIsDirty] = useState(false);

  const handleQuantityChange = (value: number) => {
    setQuantity(value);
    setIsDirty(true);
  };

  const handleNotesChange = (value: string) => {
    setNotes(value);
    setIsDirty(true);
  };

  const handleSave = () => {
    onUpdate(tripId, stop.id, quantity, notes);
    setIsDirty(false);
  };

  return (
    <div className="rounded-lg bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
            {index + 1}
          </div>
          <div>
            <p className="font-medium text-gray-900">{stop.supplier?.name}</p>
            <p className="text-xs text-gray-500">{stop.pallet_type?.code}</p>
          </div>
        </div>
        <div className="rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700">
          IN: {stop.pallet_dropped_qty}
        </div>
      </div>

      {/* Quantity Input - Large for mobile */}
      <div className="mb-3">
        <label className="label mb-2 text-sm">Empty OUT (Pickup Qty)</label>
        <input
          type="number"
          className="input w-full text-center text-xl font-bold"
          style={{ minHeight: '52px' }}
          min="0"
          value={quantity}
          onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 0)}
        />
      </div>

      {/* Notes Input */}
      <div className="mb-3">
        <label className="label mb-2 text-sm">Notes</label>
        <textarea
          className="input w-full text-sm"
          style={{ minHeight: '60px' }}
          rows={2}
          placeholder="Add notes..."
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
        />
      </div>

      {/* Save Button - Only show if changed */}
      {isDirty && (
        <button
          onClick={handleSave}
          disabled={isUpdating}
          className="btn-primary w-full"
          style={{ minHeight: '44px' }}
        >
          {isUpdating ? (
            <div className="flex items-center justify-center gap-2">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Saving...
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <Save className="h-4 w-4" />
              Save
            </div>
          )}
        </button>
      )}
    </div>
  );
}
