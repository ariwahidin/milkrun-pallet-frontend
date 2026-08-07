'use client';

import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import api, { handleApiError } from '@/lib/api';
import { Supplier, SupplierInput, PaginatedResponse } from '@/lib/types';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import Pagination from '@/components/Pagination';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

export default function SuppliersPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const limit = 20;

  // Modal states
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [showDelete, setShowDelete] = useState<Supplier | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<SupplierInput>();

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ data: PaginatedResponse<Supplier> }>('/api/v1/suppliers', {
        params: { page, limit, search },
      });
      setSuppliers(res.data.data.items || []);
      setTotal(res.data.data.total);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const handleSearch = () => {
    setPage(1);
    setSearch(searchInput);
  };

  const openCreate = () => {
    setEditing(null);
    reset({ code: '', name: '', safety_stock: 0 });
    setShowForm(true);
  };

  const openEdit = (supplier: Supplier) => {
    setEditing(supplier);
    reset({
      code: supplier.code,
      name: supplier.name,
      safety_stock: supplier.safety_stock,
    });
    setShowForm(true);
  };

  const onSubmit = async (data: SupplierInput) => {
    setSubmitting(true);
    try {
      if (editing) {
        await api.put(`/api/v1/suppliers/${editing.id}`, data);
        toast.success('Supplier berhasil diupdate');
      } else {
        await api.post('/api/v1/suppliers', data);
        toast.success('Supplier berhasil ditambah');
      }
      setShowForm(false);
      fetchSuppliers();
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
      await api.delete(`/api/v1/suppliers/${showDelete.id}`);
      toast.success('Supplier berhasil dinonaktifkan');
      setShowDelete(null);
      fetchSuppliers();
    } catch (error) {
      handleApiError(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Suppliers"
        description="Manage pallet suppliers"
        action={
          isAdmin && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Supplier
            </button>
          )
        }
      />

      {/* Search bar */}
      <div className="card mb-4 p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              className="input pl-10"
              placeholder="Search by name or code..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button onClick={handleSearch} className="btn-primary">
            Search
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : suppliers.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Code</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Safety Stock</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                  {isAdmin && (
                    <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {suppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{s.code}</td>
                    <td className="px-4 py-3 text-gray-700">{s.name}</td>
                    <td className="px-4 py-3 text-gray-700">{s.safety_stock}</td>
                    <td className="px-4 py-3">
                      <span className={s.is_active ? 'badge-ok' : 'badge-ng'}>
                        {s.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(s)}
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {s.is_active && (
                            <button
                              onClick={() => setShowDelete(s)}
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
        <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit Supplier' : 'Tambah Supplier'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Code</label>
            <input
              className="input"
              placeholder="Example: SUP001"
              {...register('code', { required: 'Code is required' })}
            />
            {errors.code && <p className="mt-1 text-xs text-red-600">{errors.code.message}</p>}
          </div>
          <div>
            <label className="label">Name</label>
            <input
              className="input"
              placeholder="Supplier name"
              {...register('name', { required: 'Name is required' })}
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label">Safety Stock</label>
            <input
              type="number"
              className="input"
              {...register('safety_stock', { valueAsNumber: true, min: { value: 0, message: 'Minimum 0' } })}
            />
            {errors.safety_stock && (
              <p className="mt-1 text-xs text-red-600">{errors.safety_stock.message}</p>
            )}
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
        title="Deactivate Supplier"
        message={`Are you sure you want to deactivate supplier "${showDelete?.name}"?`}
        confirmText="Deactivate"
        isLoading={submitting}
      />
    </div>
  );
}
