'use client';

import { useEffect, useState } from 'react';
import { Package, Box, Route as RouteIcon, Truck, ClipboardList, AlertTriangle } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import LoadingSpinner from '@/components/LoadingSpinner';

interface Stats {
  suppliers: number;
  palletTypes: number;
  routes: number;
  trips: number;
  dailyStockTotal: number;
  dailyStockNG: number;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [suppliersRes, palletTypesRes, routesRes, tripsRes, dailyStockRes, dailyStockNGRes] =
          await Promise.all([
            api.get('/api/v1/suppliers?limit=1'),
            api.get('/api/v1/pallet-types'),
            api.get('/api/v1/routes'),
            api.get('/api/v1/trips?limit=1'),
            api.get('/api/v1/daily-stocks?limit=1'),
            api.get('/api/v1/daily-stocks?status=NG&limit=1'),
          ]);

        setStats({
          suppliers: suppliersRes.data.data.total || 0,
          palletTypes: palletTypesRes.data.data?.length || 0,
          routes: routesRes.data.data?.length || 0,
          trips: tripsRes.data.data.total || 0,
          dailyStockTotal: dailyStockRes.data.data.total || 0,
          dailyStockNG: dailyStockNGRes.data.data.total || 0,
        });
      } catch {
        // Stats are non-critical
        setStats({
          suppliers: 0,
          palletTypes: 0,
          routes: 0,
          trips: 0,
          dailyStockTotal: 0,
          dailyStockNG: 0,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) return <LoadingSpinner />;

  const cards = [
    {
      name: 'Suppliers',
      value: stats?.suppliers || 0,
      icon: Package,
      color: 'bg-blue-500',
      lightColor: 'bg-blue-50',
      textColor: 'text-blue-700',
    },
    {
      name: 'Pallet Types',
      value: stats?.palletTypes || 0,
      icon: Box,
      color: 'bg-emerald-500',
      lightColor: 'bg-emerald-50',
      textColor: 'text-emerald-700',
    },
    {
      name: 'Routes',
      value: stats?.routes || 0,
      icon: RouteIcon,
      color: 'bg-violet-500',
      lightColor: 'bg-violet-50',
      textColor: 'text-violet-700',
    },
    {
      name: 'Total Trips',
      value: stats?.trips || 0,
      icon: Truck,
      color: 'bg-amber-500',
      lightColor: 'bg-amber-50',
      textColor: 'text-amber-700',
    },
    {
      name: 'Daily Stock Records',
      value: stats?.dailyStockTotal || 0,
      icon: ClipboardList,
      color: 'bg-cyan-500',
      lightColor: 'bg-cyan-50',
      textColor: 'text-cyan-700',
    },
    {
      name: 'Stock NG (Alert)',
      value: stats?.dailyStockNG || 0,
      icon: AlertTriangle,
      color: 'bg-red-500',
      lightColor: 'bg-red-50',
      textColor: 'text-red-700',
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Welcome, <span className="font-medium">{user?.full_name}</span>!
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div key={card.name} className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{card.name}</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{card.value}</p>
              </div>
              <div className={`${card.lightColor} rounded-xl p-3`}>
                <card.icon className={`h-6 w-6 ${card.textColor}`} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
