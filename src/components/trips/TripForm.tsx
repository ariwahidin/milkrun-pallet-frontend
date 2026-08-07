'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import api, { handleApiError } from '@/lib/api';
import SearchableSelect, { SelectOption } from '@/components/ui/SearchableSelect';

export interface RouteLite {
  id: number;
  code: string;
  name: string;
}
export interface SupplierLite {
  id: number;
  name: string;
  code?: string;
  safety_stock?: number;
}
export interface PalletTypeLite {
  id: number;
  code: string;
  name?: string;
}

export interface TripFormInitialStop {
  id?: number;
  supplier_id: number;
  pallet_type_id: number;
  pallet_plan_qty: number;
  pallet_dropped_qty: number;
  pallet_picked_up_qty: number;
  safety_stock?: number;
  remarks?: string;
}
export interface TripFormInitialData {
  id: number;
  trip_number: string;
  route_id: number;
  trip_date: string; // ISO date, e.g. 2026-08-06 or with time component
  cycle_number: number;
  trip_stops: TripFormInitialStop[];
}

interface TripFormProps {
  mode: 'create' | 'edit';
  tripId?: number;
  initialData?: TripFormInitialData;
  routes: RouteLite[];
  suppliers: SupplierLite[];
  palletTypes: PalletTypeLite[];
}

interface StopRow {
  key: string; // client-side only, for React keys / add-remove
  supplier_id: number | null;
  pallet_type_id: number | null;
  pallet_plan_qty: string;
  pallet_dropped_qty: string;
  pallet_picked_up_qty: string;
  safety_stock: string;
  remarks: string;
}

let rowKeySeq = 0;
const newRowKey = () => `row-${Date.now()}-${rowKeySeq++}`;

function emptyStopRow(): StopRow {
  return {
    key: newRowKey(),
    supplier_id: null,
    pallet_type_id: null,
    pallet_plan_qty: '',
    pallet_dropped_qty: '0',
    pallet_picked_up_qty: '0',
    safety_stock: '',
    remarks: '',
  };
}

function buildStopRowsFromInitialData(initialData?: TripFormInitialData): StopRow[] {
  if (initialData?.trip_stops?.length) {
    return initialData.trip_stops.map((s) => ({
      key: newRowKey(),
      supplier_id: s.supplier_id,
      pallet_type_id: s.pallet_type_id,
      pallet_plan_qty: String(s.pallet_plan_qty ?? ''),
      pallet_dropped_qty: String(s.pallet_dropped_qty ?? '0'),
      pallet_picked_up_qty: String(s.pallet_picked_up_qty ?? '0'),
      safety_stock: String(s.safety_stock ?? ''),
      remarks: s.remarks ?? '',
    }));
  }
  return [emptyStopRow()];
}

function toIsoDateInputValue(value: string): string {
  // Accepts either "2026-08-06" or a full ISO timestamp; returns YYYY-MM-DD for <input type="date">.
  if (!value) return '';
  return value.slice(0, 10);
}

const inputCls =
  'w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';
const labelCls = 'mb-1 block text-xs font-medium text-gray-500';

export default function TripForm({ mode, tripId, initialData, routes, suppliers, palletTypes }: TripFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [loadingRouteSuppliers, setLoadingRouteSuppliers] = useState(false);
  const isInitialMount = useRef(true);
  const skipNextRoutePopulate = useRef(true);

  const preventWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    e.preventDefault();
  };

  const [tripNumber, setTripNumber] = useState(initialData?.trip_number ?? '');
  const [routeId, setRouteId] = useState<number | null>(initialData?.route_id ?? null);
  const [tripDate, setTripDate] = useState(toIsoDateInputValue(initialData?.trip_date ?? ''));
  const [cycleNumber, setCycleNumber] = useState(String(initialData?.cycle_number ?? 1));

  const [stops, setStops] = useState<StopRow[]>(() => buildStopRowsFromInitialData(initialData));

  useEffect(() => {
    if (!initialData) {
      return;
    }

    setTripNumber(initialData.trip_number ?? '');
    setRouteId(initialData.route_id ?? null);
    setTripDate(toIsoDateInputValue(initialData.trip_date ?? ''));
    setCycleNumber(String(initialData.cycle_number ?? 1));
    setStops(buildStopRowsFromInitialData(initialData));
  }, [initialData]);

  // Auto-populate stops when route changes
  useEffect(() => {
    // Skip the very first route change when editing, because the route is restored
    // from initialData and should not overwrite saved trip stops.
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (skipNextRoutePopulate.current) {
      skipNextRoutePopulate.current = false;
      return;
    }

    if (!routeId) {
      // Reset to one empty stop if route is cleared
      setStops([emptyStopRow()]);
      return;
    }

    // Fetch route details including suppliers
    const fetchRouteSuppliers = async () => {
      setLoadingRouteSuppliers(true);
      try {
        const response = await api.get(`/api/v1/routes/${routeId}`);
        const routeData = response.data.data;

        // Check if route has route_stops
        if (routeData.route_stops && Array.isArray(routeData.route_stops) && routeData.route_stops.length > 0) {
          // Sort by sequence_order to maintain the correct stop sequence
          const sortedStops = [...routeData.route_stops].sort((a, b) => a.sequence_order - b.sequence_order);

          // Create stops for each supplier in the route
          const newStops: StopRow[] = sortedStops.map((routeStop: any) => {
            const matchedSupplier = suppliers.find((supplier) => supplier.id === routeStop.supplier?.id);
            return {
              key: newRowKey(),
              supplier_id: routeStop.supplier?.id ?? null,
              pallet_type_id: null,
              pallet_plan_qty: '',
              pallet_dropped_qty: '0',
              pallet_picked_up_qty: '0',
              safety_stock: String(matchedSupplier?.safety_stock ?? ''),
              remarks: '',
            };
          });
          setStops(newStops);
          toast.success(`${newStops.length} stops auto-populated from route`);
        } else {
          // No stops in route, reset to one empty stop
          setStops([emptyStopRow()]);
        }
      } catch (error) {
        console.error('Failed to fetch route suppliers:', error);
        // On error, just keep one empty stop
        setStops([emptyStopRow()]);
      } finally {
        setLoadingRouteSuppliers(false);
      }
    };

    fetchRouteSuppliers();
  }, [routeId]);

  const routeOptions: SelectOption[] = routes.map((r) => ({ value: r.id, label: `${r.code} — ${r.name}` }));
  const supplierOptions: SelectOption[] = suppliers.map((s) => ({
    value: s.id,
    label: s.code ? `${s.code} — ${s.name}` : s.name,
  }));
  const palletTypeOptions: SelectOption[] = palletTypes.map((p) => ({
    value: p.id,
    label: p.name ? `${p.code} — ${p.name}` : p.code,
  }));

  const updateStop = (key: string, patch: Partial<StopRow>) => {
    setStops((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  };

  const addStop = () => setStops((prev) => [...prev, emptyStopRow()]);

  const removeStop = (key: string) => {
    setStops((prev) => (prev.length > 1 ? prev.filter((s) => s.key !== key) : prev));
  };

  const validate = (): string | null => {
    if (!routeId) return 'Route is required';
    if (!tripDate) return 'Trip date is required';
    const cycle = parseInt(cycleNumber, 10);
    if (!cycle || cycle < 1) return 'Cycle must be at least 1';
    if (stops.length < 1) return 'At least 1 stop is required';

    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      const label = `Stop #${i + 1}`;
      if (!s.supplier_id) return `${label}: supplier is required`;
      if (!s.pallet_type_id) return `${label}: pallet type is required`;
      if (s.pallet_plan_qty === '' || parseInt(s.pallet_plan_qty, 10) < 0) {
        return `${label}: planned pallets is required (≥ 0)`;
      }
      if (parseInt(s.pallet_dropped_qty || '0', 10) < 0) return `${label}: dropped pallets cannot be negative`;
      if (parseInt(s.pallet_picked_up_qty || '0', 10) < 0) return `${label}: picked up pallets cannot be negative`;
      if (s.safety_stock !== '' && parseInt(s.safety_stock, 10) < 0) {
        return `${label}: safety stock cannot be negative`;
      }
      if (s.remarks.length > 255) return `${label}: remarks maximum 255 characters`;
    }
    return null;
  };

  // Soft warning only — backend does not enforce this, but it's usually a data-entry mistake.
  const overPlanWarnings = stops
    .map((s, i) => ({ i, plan: parseInt(s.pallet_plan_qty || '0', 10), dropped: parseInt(s.pallet_dropped_qty || '0', 10) }))
    .filter((s) => s.dropped > s.plan);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }

    const payload = {
      trip_number: tripNumber.trim() || undefined,
      route_id: routeId,
      trip_date: tripDate,
      cycle_number: parseInt(cycleNumber, 10),
      stops: stops.map((s) => ({
        supplier_id: s.supplier_id,
        pallet_type_id: s.pallet_type_id,
        pallet_plan_qty: parseInt(s.pallet_plan_qty, 10),
        pallet_dropped_qty: parseInt(s.pallet_dropped_qty || '0', 10),
        pallet_picked_up_qty: parseInt(s.pallet_picked_up_qty || '0', 10),
        safety_stock: parseInt(s.safety_stock || '0', 10),
        remarks: s.remarks.trim(),
      })),
    };

    setSubmitting(true);
    try {
      if (mode === 'create') {
        await api.post('/api/v1/trips', payload);
        toast.success('Trip created successfully');
      } else {
        await api.put(`/api/v1/trips/${tripId}`, payload);
        toast.success('Trip updated successfully');
      }
      router.push('/dashboard/trips');
      router.refresh();
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Trip-level fields */}
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-semibold text-gray-900">Trip Details</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={labelCls}>Trip No.</label>
            <input
              type="text"
              className={inputCls}
              placeholder="Auto-generated if empty"
              value={tripNumber}
              onChange={(e) => setTripNumber(e.target.value)}
              readOnly={mode === 'edit'}
            />
          </div>
          <div>
            <label className={labelCls}>Route *</label>
            <SearchableSelect
              value={routeId}
              onChange={(v) => setRouteId(v as number | null)}
              options={routeOptions}
              placeholder="Select route"
            />
          </div>
          <div>
            <label className={labelCls}>Trip Date *</label>
            <input
              type="date"
              className={inputCls}
              value={tripDate}
              onChange={(e) => setTripDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Cycle *</label>
            <input
              type="number"
              min={1}
              className={inputCls}
              value={cycleNumber}
              onChange={(e) => setCycleNumber(e.target.value)}
              onWheel={preventWheel}
              required
            />
          </div>
        </div>
      </div>

      {/* Stops */}
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">Stops ({stops.length})</h3>
          <button
            type="button"
            onClick={addStop}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Stop
          </button>
        </div>

        {overPlanWarnings.length > 0 && (
          <div className="mb-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Dropped pallets exceed plan at stop:{' '}
              {overPlanWarnings.map((w) => `#${w.i + 1}`).join(', ')}. You may proceed, but please verify first.
            </span>
          </div>
        )}

        <div className="overflow-x-auto rounded-md border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500">
                <th className="w-8 px-2 py-2 text-left font-medium">#</th>
                <th className="min-w-[180px] px-2 py-2 text-left font-medium">Supplier *</th>
                <th className="min-w-[160px] px-2 py-2 text-left font-medium">Pallet Type *</th>
                <th className="w-24 px-2 py-2 text-left font-medium">Safety Stock</th>
                <th className="w-24 px-2 py-2 text-left font-medium">Planned *</th>
                <th className="w-24 px-2 py-2 text-left font-medium">Dropped</th>
                <th className="w-24 px-2 py-2 text-left font-medium">Picked Up</th>
                <th className="min-w-[160px] px-2 py-2 text-left font-medium">Remarks</th>
                <th className="w-10 px-2 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stops.map((stop, index) => (
                <tr key={stop.key} className="align-top">
                  <td className="px-2 py-2 text-xs font-medium text-gray-400">{index + 1}</td>
                  <td className="px-2 py-2">
                    <SearchableSelect
                      value={stop.supplier_id}
                      onChange={(v) => {
                        const supplierId = v as number | null;
                        const matchedSupplier = suppliers.find((supplier) => supplier.id === supplierId);
                        updateStop(stop.key, {
                          supplier_id: supplierId,
                          safety_stock: String(matchedSupplier?.safety_stock ?? ''),
                        });
                      }}
                      options={supplierOptions}
                      placeholder="Select supplier"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <SearchableSelect
                      value={stop.pallet_type_id}
                      onChange={(v) => updateStop(stop.key, { pallet_type_id: v as number | null })}
                      options={palletTypeOptions}
                      placeholder="Select type"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min={0}
                      className={inputCls}
                      value={stop.safety_stock}
                      onChange={(e) => updateStop(stop.key, { safety_stock: e.target.value })}
                      onWheel={preventWheel}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min={0}
                      className={inputCls}
                      value={stop.pallet_plan_qty}
                      onChange={(e) => updateStop(stop.key, { pallet_plan_qty: e.target.value })}
                      onWheel={preventWheel}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min={0}
                      className={inputCls}
                      value={stop.pallet_dropped_qty}
                      onChange={(e) => updateStop(stop.key, { pallet_dropped_qty: e.target.value })}
                      onWheel={preventWheel}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min={0}
                      className={inputCls}
                      value={stop.pallet_picked_up_qty}
                      onChange={(e) => updateStop(stop.key, { pallet_picked_up_qty: e.target.value })}
                      onWheel={preventWheel}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      maxLength={255}
                      className={inputCls}
                      placeholder="Optional"
                      value={stop.remarks}
                      onChange={(e) => updateStop(stop.key, { remarks: e.target.value })}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeStop(stop.key)}
                      disabled={stops.length <= 1}
                      className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400"
                      title="Remove stop"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => router.push('/dashboard/trips')}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Saving...' : mode === 'create' ? 'Create Trip' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}