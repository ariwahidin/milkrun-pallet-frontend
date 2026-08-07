'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { Plus, Calendar, Pencil, ChevronDown, ChevronUp, Trash2, Search } from 'lucide-react';
import api, { handleApiError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { formatDate } from '@/lib/utils';
import PageHeader from '@/components/PageHeader';
import ConfirmDialog from '@/components/ConfirmDialog';
import Pagination from '@/components/Pagination';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';
import SearchableSelect, { SelectOption } from '@/components/ui/SearchableSelect';

interface TripStopRow {
  id: number;
  supplier?: { name: string };
  pallet_type?: { code: string };
  pallet_plan_qty: number;
  pallet_dropped_qty: number;
  pallet_picked_up_qty: number;
  safety_stock?: number;
  remarks?: string;
}
interface TripRow {
  id: number;
  trip_number: string;
  cycle_number: number;
  trip_date: string;
  status: string;
  route?: { code: string; name: string };
  trip_stops?: TripStopRow[];
}
interface RouteOption {
  id: number;
  code: string;
  name: string;
}

const inputCls =
  'w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';
const labelCls = 'mb-1 block text-xs font-medium text-gray-500';

export default function TripsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const canManage = user?.role === 'admin' || user?.role === 'driver';

  const [trips, setTrips] = useState<TripRow[]>([]);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  const [filterRoute, setFilterRoute] = useState<number | null>(null);
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const [showDelete, setShowDelete] = useState<TripRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const fetchTrips = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, limit };
      if (filterRoute) params.route_id = filterRoute;
      if (filterFrom) params.from = filterFrom;
      if (filterTo) params.to = filterTo;
      if (search) params.search = search;

      const res = await api.get('/api/v1/trips', { params });
      setTrips(res.data.data.items || []);
      setTotal(res.data.data.total || 0);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, [page, filterRoute, filterFrom, filterTo, search]);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  useEffect(() => {
    api
      .get('/api/v1/routes')
      .then((res) => setRoutes(res.data.data || []))
      .catch(handleApiError);
  }, []);

  const routeOptions: SelectOption[] = routes.map((r) => ({ value: r.id, label: `${r.code} — ${r.name}` }));

  const applyFilters = () => {
    setPage(1);
    fetchTrips();
  };

  const handleSearch = () => {
    setPage(1);
    setSearch(searchInput);
  };

  const toggleExpand = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleDelete = async () => {
    if (!showDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/api/v1/trips/${showDelete.id}`);
      toast.success('Trip deleted successfully');
      setShowDelete(null);
      fetchTrips();
    } catch (error) {
      handleApiError(error);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Trips"
        description="Milk-run trip records and pallet movements"
        action={
          canManage && (
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard/trips/new"
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Create Trip
              </Link>
              <Link
                href="/dashboard/trips/upload"
                className="inline-flex items-center gap-1.5 rounded-md border border-blue-600 bg-white px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
              >
                Upload Excel
              </Link>
            </div>
          )
        }
      />

      {/* Search & Filter */}
      <div className="mb-4 rounded-lg border border-gray-200 bg-white p-3">
        <div className="mb-3 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              className={`${inputCls} pl-8`}
              placeholder="Search route, supplier, or pallet type..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button
            onClick={handleSearch}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            Search
          </button>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-4">
          <div>
            <label className={labelCls}>Route</label>
            <SearchableSelect
              value={filterRoute}
              onChange={(v) => setFilterRoute(v as number | null)}
              options={routeOptions}
              placeholder="All routes"
              isClearable
            />
          </div>
          <div>
            <label className={labelCls}>From Date</label>
            <input
              type="date"
              className={inputCls}
              value={filterFrom}
              onChange={(e) => setFilterFrom(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>To Date</label>
            <input
              type="date"
              className={inputCls}
              value={filterTo}
              onChange={(e) => setFilterTo(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={applyFilters}
              className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        {loading ? (
          <LoadingSpinner />
        ) : trips.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500">
                  <th className="w-8 px-3 py-2"></th>
                  <th className="px-3 py-2 text-left font-medium">Trip No.</th>
                  <th className="px-3 py-2 text-left font-medium">Route</th>
                  <th className="px-3 py-2 text-left font-medium">Date</th>
                  <th className="px-3 py-2 text-left font-medium">Cycle</th>
                  <th className="px-3 py-2 text-right font-medium">Total Dropped</th>
                  <th className="px-3 py-2 text-right font-medium">Total Picked Up</th>
                  <th className="px-3 py-2 text-left font-medium">Status</th>
                  {canManage && <th className="px-3 py-2 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {trips.map((trip) => {
                  const isOpen = expanded.has(trip.id);
                  const totalIn = trip.trip_stops?.reduce((s, x) => s + x.pallet_dropped_qty, 0) || 0;
                  const totalOut = trip.trip_stops?.reduce((s, x) => s + x.pallet_picked_up_qty, 0) || 0;

                  return (
                    <React.Fragment key={trip.id}>
                      <tr className="hover:bg-gray-50">
                        <td className="px-3 py-2">
                          <button
                            onClick={() => toggleExpand(trip.id)}
                            className="rounded p-1 text-gray-400 hover:bg-gray-100"
                            title={isOpen ? 'Collapse' : 'View stops'}
                          >
                            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                        <td className="px-3 py-2 font-medium text-gray-900">{trip.trip_number}</td>
                        <td className="px-3 py-2 text-gray-700">
                          <div className="font-medium">{trip.route?.code}</div>
                          <div className="text-xs text-gray-500">{trip.route?.name}</div>
                        </td>
                        <td className="px-3 py-2 text-gray-700">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-gray-400" />
                            {formatDate(trip.trip_date)}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-gray-700">{trip.cycle_number}</td>
                        <td className="px-3 py-2 text-right font-medium text-green-600">{totalIn}</td>
                        <td className="px-3 py-2 text-right font-medium text-red-600">{totalOut}</td>
                        <td className="px-3 py-2">
                          <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                            {trip.status}
                          </span>
                        </td>
                        {canManage && (
                          <td className="px-3 py-2">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => router.push(`/dashboard/trips/${trip.id}`)}
                                className="rounded-md p-1.5 text-gray-400 hover:bg-blue-50 hover:text-blue-600"
                                title="Edit"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {user?.role === 'admin' && (
                                <button
                                  onClick={() => setShowDelete(trip)}
                                  className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                                  title="Delete"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>

                      {isOpen && trip.trip_stops && trip.trip_stops.length > 0 && (
                        <tr className="bg-gray-50/70">
                          <td colSpan={canManage ? 9 : 8} className="px-3 py-2">
                            <div className="ml-8 overflow-x-auto rounded-md border border-gray-200 bg-white">
                              <table className="w-full text-xs">
                                <thead>
                                  <tr className="border-b border-gray-100 text-gray-500">
                                    <th className="px-3 py-1.5 text-left font-medium">Supplier</th>
                                    <th className="px-3 py-1.5 text-left font-medium">Pallet Type</th>
                                    <th className="px-3 py-1.5 text-right font-medium">Safety Stock</th>
                                    <th className="px-3 py-1.5 text-right font-medium">Planned</th>
                                    <th className="px-3 py-1.5 text-right font-medium">Dropped</th>
                                    <th className="px-3 py-1.5 text-right font-medium">Picked Up</th>
                                    <th className="px-3 py-1.5 text-left font-medium">Remarks</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {trip.trip_stops.map((stop) => (
                                    <tr key={stop.id}>
                                      <td className="px-3 py-1.5 text-gray-900">{stop.supplier?.name}</td>
                                      <td className="px-3 py-1.5 text-gray-700">{stop.pallet_type?.code}</td>
                                      <td className="px-3 py-1.5 text-right text-gray-700">{stop.safety_stock ?? 0}</td>
                                      <td className="px-3 py-1.5 text-right text-gray-700">{stop.pallet_plan_qty}</td>
                                      <td className="px-3 py-1.5 text-right font-medium text-green-600">
                                        {stop.pallet_dropped_qty}
                                      </td>
                                      <td className="px-3 py-1.5 text-right font-medium text-red-600">
                                        {stop.pallet_picked_up_qty}
                                      </td>
                                      <td className="px-3 py-1.5 text-gray-500">{stop.remarks || '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
      </div>

      <ConfirmDialog
        isOpen={!!showDelete}
        onClose={() => setShowDelete(null)}
        onConfirm={handleDelete}
        title="Delete Trip"
        message={`Are you sure you want to delete trip ${showDelete?.trip_number ?? ''}? Daily stock for ${
          showDelete?.trip_date ? formatDate(showDelete.trip_date) : 'this date'
        } will be recalculated.`}
        confirmText="Delete"
        isLoading={deleting}
      />
    </div>
  );
}