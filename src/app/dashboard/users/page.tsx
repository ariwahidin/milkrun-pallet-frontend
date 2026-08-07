'use client';

import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, Pencil, Trash2, Search, Users as UsersIcon } from 'lucide-react';
import api, { handleApiError } from '@/lib/api';
import { User, PaginatedResponse, RegisterInput } from '@/lib/types';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import Pagination from '@/components/Pagination';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

interface UserUpdateInput {
  full_name: string;
  role: 'admin' | 'driver';
  is_active: boolean;
}

interface UserFormInput {
  username?: string;
  password?: string;
  full_name: string;
  role: 'admin' | 'driver';
  is_active?: boolean;
}

type UserFormValues = UserFormInput;

export default function UsersPage() {
  const { user: currentUser } = useAuthStore();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const limit = 20;

  // Modal states
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [showDelete, setShowDelete] = useState<User | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<UserFormValues>();

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (search) params.search = search;

      const res = await api.get<{ data: PaginatedResponse<User> }>('/api/v1/users', { params });
      setUsers(res.data.data.items || []);
      setTotal(res.data.data.total);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSearch = () => {
    setPage(1);
    setSearch(searchInput);
  };

  const openCreate = () => {
    setEditing(null);
    reset({
      username: '',
      password: '',
      full_name: '',
      role: 'driver',
    });
    setShowForm(true);
  };

  const openEdit = (user: User) => {
    setEditing(user);
    reset({
      full_name: user.full_name,
      role: user.role,
      is_active: user.is_active,
    });
    setShowForm(true);
  };

  const onSubmit = async (data: any) => {
    setSubmitting(true);
    try {
      if (editing) {
        // Update existing user
        const updateData: any = {
          full_name: data.full_name,
          role: data.role,
          is_active: data.is_active,
        };
        // Only include password if it's provided
        if (data.password && data.password.trim() !== '') {
          updateData.password = data.password;
        }
        await api.put(`/api/v1/users/${editing.id}`, updateData);
        toast.success('User updated successfully');
      } else {
        // Create new user
        const createData: RegisterInput = {
          username: data.username,
          password: data.password,
          full_name: data.full_name,
          role: data.role,
        };
        await api.post('/api/v1/auth/register', createData);
        toast.success('User created successfully');
      }
      setShowForm(false);
      fetchUsers();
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
      await api.delete(`/api/v1/users/${showDelete.id}`);
      toast.success('User deactivated successfully');
      setShowDelete(null);
      fetchUsers();
    } catch (error) {
      handleApiError(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Manage system users and their roles"
        action={
          <button onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add User
          </button>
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
              placeholder="Search by username or full name..."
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
        ) : users.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Username</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Full Name</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Role</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{u.username}</td>
                    <td className="px-4 py-3 text-gray-700">{u.full_name}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        u.role === 'admin'
                          ? 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-600/20'
                          : 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={u.is_active ? 'badge-ok' : 'badge-ng'}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(u)}
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {u.id !== currentUser?.id && u.is_active && (
                          <button
                            onClick={() => setShowDelete(u)}
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600"
                            title="Deactivate"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
      </div>

      {/* Create/Edit Form Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit User' : 'Add New User'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {!editing && (
            <>
              <div>
                <label className="label">Username</label>
                <input
                  className="input"
                  placeholder="Enter username"
                  {...register('username', {
                    required: !editing ? 'Username is required' : false,
                    minLength: { value: 3, message: 'Minimum 3 characters' }
                  })}
                />
                {errors.username && <p className="mt-1 text-xs text-red-600">{errors.username.message}</p>}
              </div>
              <div>
                <label className="label">Password</label>
                <input
                  type="password"
                  className="input"
                  placeholder="Enter password"
                  {...register('password', {
                    required: !editing ? 'Password is required' : false,
                    minLength: { value: 8, message: 'Minimum 8 characters' }
                  })}
                />
                {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
              </div>
            </>
          )}
          <div>
            <label className="label">Full Name</label>
            <input
              className="input"
              placeholder="User's full name"
              {...register('full_name', { required: 'Full name is required' })}
            />
            {errors.full_name && <p className="mt-1 text-xs text-red-600">{errors.full_name.message}</p>}
          </div>
          {editing && (
            <div>
              <label className="label">New Password (Leave blank to keep current)</label>
              <input
                type="password"
                className="input"
                placeholder="Enter new password to change"
                {...register('password', {
                  minLength: { value: 8, message: 'Minimum 8 characters' }
                })}
              />
              {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
              <p className="mt-1 text-xs text-gray-500">Only fill this if you want to change the password</p>
            </div>
          )}
          <div>
            <label className="label">Role</label>
            <select
              className="input"
              {...register('role', { required: 'Role is required' })}
            >
              <option value="driver">Driver</option>
              <option value="admin">Admin</option>
            </select>
            {errors.role && <p className="mt-1 text-xs text-red-600">{errors.role.message}</p>}
          </div>
          {editing && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                {...register('is_active')}
              />
              <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                Active
              </label>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : editing ? 'Update' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!showDelete}
        onClose={() => setShowDelete(null)}
        onConfirm={handleDelete}
        title="Deactivate User"
        message={`Are you sure you want to deactivate user "${showDelete?.username}"? They will no longer be able to log in.`}
        confirmText="Deactivate"
        isLoading={submitting}
      />
    </div>
  );
}
