// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

// User & Auth types
export interface User {
  id: number;
  username: string;
  full_name: string;
  role: 'admin' | 'driver';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: User;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// Master Data types
export interface Supplier {
  id: number;
  code: string;
  name: string;
  safety_stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PalletType {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Route types
export interface RouteStop {
  id: number;
  route_id: number;
  supplier_id: number;
  sequence_order: number;
  supplier?: Supplier;
}

export interface Route {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
  route_stops?: RouteStop[];
  created_at: string;
  updated_at: string;
}

// Trip types
export interface TripStop {
  id: number;
  trip_id: number;
  supplier_id: number;
  pallet_type_id: number;
  pallet_dropped_qty: number;
  pallet_picked_up_qty: number;
  safety_stock: number;
  remarks: string;
  created_at: string;
  supplier?: Supplier;
  pallet_type?: PalletType;
}

export interface Trip {
  id: number;
  route_id: number;
  trip_date: string;
  cycle_number: number;
  transporter_id?: number;
  status: 'in_progress' | 'completed';
  created_at: string;
  updated_at: string;
  route?: Route;
  trip_stops?: TripStop[];
}

// Daily Stock types
export interface DailyStock {
  id: number;
  supplier_id: number;
  pallet_type_id: number;
  stock_date: string;
  opening_stock: number;
  closing_stock: number;
  forecast_qty: number;
  safety_stock: number;
  balance: number;
  status: 'OK' | 'NG';
  remarks: string;
  created_at: string;
  updated_at: string;
  supplier?: Supplier;
  pallet_type?: PalletType;
}

// Input types for forms
export interface LoginInput {
  username: string;
  password: string;
}

export interface RegisterInput {
  username: string;
  password: string;
  full_name: string;
  role: 'admin' | 'driver';
}

export interface SupplierInput {
  code: string;
  name: string;
  safety_stock: number;
}

export interface PalletTypeInput {
  code: string;
  name: string;
}

export interface RouteStopInput {
  supplier_id: number;
  sequence_order: number;
}

export interface RouteInput {
  code: string;
  name: string;
  stops: RouteStopInput[];
}

export interface TripStopInput {
  supplier_id: number;
  pallet_type_id: number;
  pallet_dropped_qty: number;
  pallet_picked_up_qty: number;
  safety_stock: number;
  remarks: string;
}

export interface TripInput {
  route_id: number;
  trip_date: string;
  cycle_number: number;
  stops: TripStopInput[];
}

export interface ForecastInput {
  supplier_id: number;
  pallet_type_id: number;
  stock_date: string;
  forecast_qty: number;
}
