import api from '@/lib/api';

export interface DriverSupplier {
  id: number;
  name: string;
  code?: string;
}

export interface DriverPalletType {
  id: number;
  code: string;
  name?: string;
}

export interface DriverRoute {
  id: number;
  code: string;
  name: string;
}

export interface DriverTripStop {
  id: number;
  trip_id: number;
  supplier_id: number;
  pallet_type_id: number;
  pallet_plan_qty: number;
  pallet_dropped_qty: number;
  pallet_picked_up_qty: number;
  safety_stock: number;
  remarks: string;
  supplier?: DriverSupplier;
  pallet_type?: DriverPalletType;
}

export interface DriverTrip {
  id: number;
  trip_number: string;
  route_id: number;
  trip_date: string;
  cycle_number: number;
  status: string;
  route?: DriverRoute;
  trip_stops?: DriverTripStop[];
}

export type StopUpdateType = 'in' | 'out';

export interface StopUpdateResult {
  stop: DriverTripStop;
  daily_stock?: {
    actual_stock?: number;
    safety_stock?: number;
    [key: string]: unknown;
  };
}

// GET /api/v1/driver/trips?date=YYYY-MM-DD
export async function listDriverTrips(date: string): Promise<DriverTrip[]> {
  const res = await api.get('/api/v1/driver/trips', { params: { date } });
  return res.data.data as DriverTrip[];
}

// GET /api/v1/driver/trips/:id
export async function getDriverTrip(tripId: number | string): Promise<DriverTrip> {
  const res = await api.get(`/api/v1/driver/trips/${tripId}`);
  return res.data.data as DriverTrip;
}

// PATCH /api/v1/driver/trips/:tripId/stops/:stopId
export async function updateStopQuantity(
  tripId: number | string,
  stopId: number | string,
  type: StopUpdateType,
  quantity: number
): Promise<StopUpdateResult> {
  const res = await api.patch(`/api/v1/driver/trips/${tripId}/stops/${stopId}`, {
    type,
    quantity,
  });
  return res.data.data as StopUpdateResult;
}

export function todayDateString(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}