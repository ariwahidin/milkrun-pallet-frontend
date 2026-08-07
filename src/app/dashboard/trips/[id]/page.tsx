'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api, { handleApiError } from '@/lib/api';
import LoadingSpinner from '@/components/LoadingSpinner';
import TripForm, {
  RouteLite,
  SupplierLite,
  PalletTypeLite,
  TripFormInitialData,
} from '@/components/trips/TripForm';

export default function EditTripPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const [routes, setRoutes] = useState<RouteLite[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierLite[]>([]);
  const [palletTypes, setPalletTypes] = useState<PalletTypeLite[]>([]);
  const [trip, setTrip] = useState<TripFormInitialData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || Number.isNaN(id)) {
      router.replace('/trips');
      return;
    }
    (async () => {
      try {
        const [routesRes, suppliersRes, palletTypesRes, tripRes] = await Promise.all([
          api.get('/api/v1/routes'),
          api.get('/api/v1/suppliers?limit=100'),
          api.get('/api/v1/pallet-types'),
          api.get(`/api/v1/trips/${id}`),
        ]);
        setRoutes(routesRes.data.data || []);
        setSuppliers(suppliersRes.data.data.items || []);
        setPalletTypes(palletTypesRes.data.data || []);
        setTrip(tripRes.data.data);
      } catch (error) {
        handleApiError(error);
        router.replace('/trips');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  if (loading || !trip) return <LoadingSpinner />;

  return (
    <TripForm
      mode="edit"
      tripId={id}
      initialData={trip}
      routes={routes}
      suppliers={suppliers}
      palletTypes={palletTypes}
    />
  );
}