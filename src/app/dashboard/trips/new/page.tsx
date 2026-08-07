'use client';

import React, { useEffect, useState } from 'react';
import api, { handleApiError } from '@/lib/api';
import LoadingSpinner from '@/components/LoadingSpinner';
import TripForm, { RouteLite, SupplierLite, PalletTypeLite } from '@/components/trips/TripForm';

export default function NewTripPage() {
  const [routes, setRoutes] = useState<RouteLite[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierLite[]>([]);
  const [palletTypes, setPalletTypes] = useState<PalletTypeLite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [routesRes, suppliersRes, palletTypesRes] = await Promise.all([
          api.get('/api/v1/routes'),
          api.get('/api/v1/suppliers?limit=100'),
          api.get('/api/v1/pallet-types'),
        ]);
        setRoutes(routesRes.data.data || []);
        setSuppliers(suppliersRes.data.data.items || []);
        setPalletTypes(palletTypesRes.data.data || []);
      } catch (error) {
        handleApiError(error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner />;

  return <TripForm mode="create" routes={routes} suppliers={suppliers} palletTypes={palletTypes} />;
}