'use client';

import { useEffect, useState, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, Pencil, Trash2, GripVertical, X } from 'lucide-react';
import api, { handleApiError } from '@/lib/api';
import { Route, RouteInput, Supplier } from '@/lib/types';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

export default function RoutesPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const [routes, setRoutes] = useState<Route[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Route | null>(null);
  const [showDelete, setShowDelete] = useState<Route | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<RouteInput>();
  const { fields, append, remove } = useFieldArray({ control, name: 'stops' });

  const fetchRoutes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/v1/routes');
      setRoutes(res.data.data || []);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSuppliers = useCallback(async () => {
    try {
      const res = await api.get('/api/v1/suppliers?limit=100');
      setSuppliers(res.data.data.items || []);
    } catch (error) {
      handleApiError(error);
    }
  }, []);

  useEffect(() => {
    fetchRoutes();
    fetchSuppliers();
  }, [fetchRoutes, fetchSuppliers]);

  const openCreate = () => {
    setEditing(null);
    reset({ code: '', name: '', stops: [{ supplier_id: 0, sequence_order: 1 }] });
    setShowForm(true);
  };

  const openEdit = (route: Route) => {
    setEditing(route);
    reset({
      code: route.code,
      name: route.name,
      stops: route.route_stops?.map((s) => ({
        supplier_id: s.supplier_id,
        sequence_order: s.sequence_order,
      })) || [],
    });
    setShowForm(true);
  };

  const onSubmit = async (data: RouteInput) => {
    setSubmitting(true);
    try {
      if (editing) {
        await api.put(`/api/v1/routes/${editing.id}/stops`, { stops: data.stops });
        toast.success('Route berhasil diupdate');
      } else {
        await api.post('/api/v1/routes', data);
        toast.success('Route berhasil ditambah');
      }
      setShowForm(false);
      fetchRoutes();
    } catch (error) {
      handleApiError(error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!showDelete) return;
    setSubmitting(true);
    try {
      await api.delete(`/api/v1/routes/${showDelete.id}`);
      toast.success('Route berhasil dinonaktifkan');
      setShowDelete(null);
      fetchRoutes();
    } catch (error) {
      handleApiError(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Routes"
        description="Manage routes and supplier visit sequences"
        action={
          isAdmin && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Route
            </button>
          )
        }
      />

      <div className="space-y-4">
        {loading ? (
          <div className="card">
            <LoadingSpinner />
          </div>
        ) : routes.length === 0 ? (
          <div className="card">
            <EmptyState />
          </div>
        ) : (
          routes.map((route) => (
            <div key={route.id} className="card p-6">
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-gray-900">{route.code}</h3>
                    <span className={route.is_active ? 'badge-ok' : 'badge-ng'}>
                      {route.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">{route.name}</p>
                </div>
                {isAdmin && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(route)}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {route.is_active && (
                      <button
                        onClick={() => setShowDelete(route)}
                        className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Stops ({route.route_stops?.length || 0})
                </p>
                <div className="flex flex-wrap gap-2">
                  {route.route_stops
                    ?.sort((a, b) => a.sequence_order - b.sequence_order)
                    .map((stop, idx) => (
                      <div
                        key={stop.id}
                        className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm"
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-xs font-medium text-white">
                          {idx + 1}
                        </span>
                        <span className="text-gray-900">{stop.supplier?.name || 'Unknown'}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit Route' : 'Tambah Route'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Kode</label>
              <input
                className="input"
                placeholder="Contoh: RA14"
                disabled={!!editing}
                {...register('code', { required: 'Kode wajib diisi' })}
              />
              {errors.code && <p className="mt-1 text-xs text-red-600">{errors.code.message}</p>}
            </div>
            <div>
              <label className="label">Nama</label>
              <input
                className="input"
                placeholder="Nama route"
                disabled={!!editing}
                {...register('name')}
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="label mb-0">Stops (Urutan Kunjungan)</label>
              <button
                type="button"
                onClick={() => append({ supplier_id: 0, sequence_order: fields.length + 1 })}
                className="btn-secondary btn-sm"
              >
                <Plus className="h-3 w-3" />
                Tambah Stop
              </button>
            </div>

            <div className="space-y-2">
              {fields.map((field, index) => (
                <div key={field.id} className="flex items-start gap-2">
                  <div className="flex h-10 w-8 flex-shrink-0 items-center justify-center">
                    <GripVertical className="h-4 w-4 text-gray-400" />
                  </div>
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary-100 text-sm font-medium text-primary-700">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <select
                      className="input"
                      {...register(`stops.${index}.supplier_id` as const, {
                        required: 'Supplier is required',
                        valueAsNumber: true,
                      })}
                    >
                      <option value={0}>Select Supplier</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <input type="hidden" {...register(`stops.${index}.sequence_order` as const, { valueAsNumber: true })} value={index + 1} />
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            {errors.stops && <p className="mt-1 text-xs text-red-600">At least 1 stop is required</p>}
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : editing ? 'Update' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!showDelete}
        onClose={() => setShowDelete(null)}
        onConfirm={handleDelete}
        title="Deactivate Route"
        message={`Are you sure you want to deactivate route "${showDelete?.code}"?`}
        confirmText="Deactivate"
        isLoading={submitting}
      />
    </div>
  );
}
