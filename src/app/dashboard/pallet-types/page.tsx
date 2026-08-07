'use client';

import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { handleApiError } from '@/lib/api';
import { PalletType, PalletTypeInput } from '@/lib/types';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

export default function PalletTypesPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const [palletTypes, setPalletTypes] = useState<PalletType[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PalletType | null>(null);
  const [showDelete, setShowDelete] = useState<PalletType | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<PalletTypeInput>();

  const fetchPalletTypes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/v1/pallet-types');
      setPalletTypes(res.data.data || []);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPalletTypes();
  }, [fetchPalletTypes]);

  const openCreate = () => {
    setEditing(null);
    reset({ code: '', name: '' });
    setShowForm(true);
  };

  const openEdit = (item: PalletType) => {
    setEditing(item);
    reset({ code: item.code, name: item.name });
    setShowForm(true);
  };

  const onSubmit = async (data: PalletTypeInput) => {
    setSubmitting(true);
    try {
      if (editing) {
        await api.put(`/api/v1/pallet-types/${editing.id}`, data);
        toast.success('Pallet type berhasil diupdate');
      } else {
        await api.post('/api/v1/pallet-types', data);
        toast.success('Pallet type berhasil ditambah');
      }
      setShowForm(false);
      fetchPalletTypes();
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
      await api.delete(`/api/v1/pallet-types/${showDelete.id}`);
      toast.success('Pallet type berhasil dinonaktifkan');
      setShowDelete(null);
      fetchPalletTypes();
    } catch (error) {
      handleApiError(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Pallet Types"
        description="Manage pallet types"
        action={
          isAdmin && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Pallet Type
            </button>
          )
        }
      />

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : palletTypes.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Code</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                  {isAdmin && (
                    <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {palletTypes.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{item.code}</td>
                    <td className="px-4 py-3 text-gray-700">{item.name || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={item.is_active ? 'badge-ok' : 'badge-ng'}>
                        {item.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(item)}
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {item.is_active && (
                            <button
                              onClick={() => setShowDelete(item)}
                              className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600"
                              title="Nonaktifkan"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit Pallet Type' : 'Tambah Pallet Type'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Code</label>
            <input
              className="input"
              placeholder="Example: 1200"
              {...register('code', { required: 'Code is required' })}
            />
            {errors.code && <p className="mt-1 text-xs text-red-600">{errors.code.message}</p>}
          </div>
          <div>
            <label className="label">Name</label>
            <input
              className="input"
              placeholder="Pallet type name (optional)"
              {...register('name')}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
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
        title="Deactivate Pallet Type"
        message={`Are you sure you want to deactivate pallet type "${showDelete?.code}"?`}
        confirmText="Deactivate"
        isLoading={submitting}
      />
    </div>
  );
}
