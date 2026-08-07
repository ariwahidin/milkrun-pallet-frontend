'use client';

import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Filter, Download, Edit2 } from 'lucide-react';
import api, { handleApiError } from '@/lib/api';
import { DailyStock, ForecastInput, Supplier, PalletType, PaginatedResponse } from '@/lib/types';
import { useAuthStore } from '@/stores/auth';
import { formatDate } from '@/lib/utils';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

export default function DailyStockPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const [stocks, setStocks] = useState<DailyStock[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [palletTypes, setPalletTypes] = useState<PalletType[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 30;

  // Filters
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterPalletType, setFilterPalletType] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Forecast modal
  const [showForecast, setShowForecast] = useState(false);
  const [editingStock, setEditingStock] = useState<DailyStock | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ForecastInput>();

  const fetchStocks = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (filterSupplier) params.supplier_id = filterSupplier;
      if (filterPalletType) params.pallet_type_id = filterPalletType;
      if (filterFrom) params.from = filterFrom;
      if (filterTo) params.to = filterTo;
      if (filterStatus) params.status = filterStatus;

      const res = await api.get<{ data: PaginatedResponse<DailyStock> }>('/api/v1/daily-stocks', {
        params,
      });
      setStocks(res.data.data.items || []);
      setTotal(res.data.data.total);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, [page, filterSupplier, filterPalletType, filterFrom, filterTo, filterStatus]);

  const fetchMasterData = useCallback(async () => {
    try {
      const [suppliersRes, palletTypesRes] = await Promise.all([
        api.get('/api/v1/suppliers?limit=100'),
        api.get('/api/v1/pallet-types'),
      ]);
      setSuppliers(suppliersRes.data.data.items || []);
      setPalletTypes(palletTypesRes.data.data || []);
    } catch (error) {
      handleApiError(error);
    }
  }, []);

  useEffect(() => {
    fetchStocks();
  }, [fetchStocks]);

  useEffect(() => {
    fetchMasterData();
  }, [fetchMasterData]);

  const applyFilters = () => {
    setPage(1);
    fetchStocks();
  };

  const clearFilters = () => {
    setFilterSupplier('');
    setFilterPalletType('');
    setFilterFrom('');
    setFilterTo('');
    setFilterStatus('');
    setPage(1);
  };

  const openForecast = (stock: DailyStock) => {
    setEditingStock(stock);
    reset({
      supplier_id: stock.supplier_id,
      pallet_type_id: stock.pallet_type_id,
      stock_date: stock.stock_date.split('T')[0],
      forecast_qty: stock.forecast_qty,
    });
    setShowForecast(true);
  };

  const onSubmitForecast = async (data: ForecastInput) => {
    setSubmitting(true);
    try {
      await api.put('/api/v1/daily-stocks/forecast', data);
      toast.success('Forecast berhasil diupdate');
      setShowForecast(false);
      fetchStocks();
    } catch (error) {
      handleApiError(error);
    } finally {
      setSubmitting(false);
    }
  };

  const exportToCSV = () => {
    if (stocks.length === 0) {
      toast.error('Tidak ada data untuk diekspor');
      return;
    }

    const headers = [
      'Tanggal',
      'Supplier',
      'Pallet Type',
      'Opening Stock',
      'Closing Stock',
      'Forecast',
      'Safety Stock',
      'Balance',
      'Status',
      'Remarks',
    ];

    const rows = stocks.map((s) => [
      formatDate(s.stock_date),
      s.supplier?.name || '-',
      s.pallet_type?.code || '-',
      s.opening_stock,
      s.closing_stock,
      s.forecast_qty,
      s.safety_stock,
      s.balance,
      s.status,
      s.remarks || '-',
    ]);

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `daily-stock-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Data berhasil diekspor');
  };

  return (
    <div>
      <PageHeader
        title="Daily Stock"
        description="Daily pallet stock report (Excel replacement)"
        action={
          <button onClick={exportToCSV} className="btn-secondary">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        }
      />

      {/* Filters */}
      <div className="card mb-4 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
          <Filter className="h-4 w-4" />
          Filter Data
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="label text-xs">Supplier</label>
            <select
              className="input"
              value={filterSupplier}
              onChange={(e) => setFilterSupplier(e.target.value)}
            >
              <option value="">All Suppliers</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-xs">Pallet Type</label>
            <select
              className="input"
              value={filterPalletType}
              onChange={(e) => setFilterPalletType(e.target.value)}
            >
              <option value="">All Pallet Types</option>
              {palletTypes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-xs">From Date</label>
            <input
              type="date"
              className="input"
              value={filterFrom}
              onChange={(e) => setFilterFrom(e.target.value)}
            />
          </div>
          <div>
            <label className="label text-xs">To Date</label>
            <input
              type="date"
              className="input"
              value={filterTo}
              onChange={(e) => setFilterTo(e.target.value)}
            />
          </div>
          <div>
            <label className="label text-xs">Status</label>
            <select
              className="input"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="OK">OK</option>
              <option value="NG">NG</option>
            </select>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <button onClick={applyFilters} className="btn-primary">
            Apply Filters
          </button>
          <button onClick={clearFilters} className="btn-secondary">
            Reset Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : stocks.length === 0 ? (
          <EmptyState
            title="No data available"
            description="No daily stock data yet. Data will be automatically populated when trips are recorded."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-3 py-3 text-left font-medium text-gray-600">Date</th>
                  <th className="px-3 py-3 text-left font-medium text-gray-600">Supplier</th>
                  <th className="px-3 py-3 text-left font-medium text-gray-600">Pallet</th>
                  <th className="px-3 py-3 text-right font-medium text-gray-600">Opening</th>
                  <th className="px-3 py-3 text-right font-medium text-gray-600">Closing</th>
                  <th className="px-3 py-3 text-right font-medium text-gray-600">Forecast</th>
                  <th className="px-3 py-3 text-right font-medium text-gray-600">Balance</th>
                  <th className="px-3 py-3 text-center font-medium text-gray-600">Status</th>
                  {isAdmin && (
                    <th className="px-3 py-3 text-center font-medium text-gray-600">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stocks.map((stock) => (
                  <tr key={stock.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-3 text-gray-700 whitespace-nowrap">
                      {formatDate(stock.stock_date)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-gray-900">{stock.supplier?.name}</div>
                      <div className="text-xs text-gray-500">{stock.supplier?.code}</div>
                    </td>
                    <td className="px-3 py-3 font-medium text-gray-700">
                      {stock.pallet_type?.code}
                    </td>
                    <td className="px-3 py-3 text-right text-gray-700">{stock.opening_stock}</td>
                    <td className="px-3 py-3 text-right font-medium text-gray-900">
                      {stock.closing_stock}
                    </td>
                    <td className="px-3 py-3 text-right text-gray-700">{stock.forecast_qty}</td>
                    <td
                      className={`px-3 py-3 text-right font-medium ${
                        stock.balance < 0 ? 'text-red-600' : 'text-green-600'
                      }`}
                    >
                      {stock.balance}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className={stock.status === 'OK' ? 'badge-ok' : 'badge-ng'}>
                        {stock.status}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-3 py-3 text-center">
                        <button
                          onClick={() => openForecast(stock)}
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                          title="Edit Forecast"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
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

      {/* Forecast Modal */}
      <Modal
        isOpen={showForecast}
        onClose={() => setShowForecast(false)}
        title="Update Forecast"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit(onSubmitForecast)} className="space-y-4">
          <div className="rounded-lg bg-gray-50 p-3 text-sm">
            <div className="mb-1 font-medium text-gray-900">
              {editingStock?.supplier?.name}
            </div>
            <div className="text-xs text-gray-600">
              Pallet: {editingStock?.pallet_type?.code} | Date:{' '}
              {editingStock && formatDate(editingStock.stock_date)}
            </div>
          </div>

          <input type="hidden" {...register('supplier_id', { valueAsNumber: true })} />
          <input type="hidden" {...register('pallet_type_id', { valueAsNumber: true })} />
          <input type="hidden" {...register('stock_date')} />

          <div>
            <label className="label">Forecast Quantity</label>
            <input
              type="number"
              className="input"
              min="0"
              placeholder="D-1 forecast quantity"
              {...register('forecast_qty', {
                required: 'Forecast is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Minimum 0' },
              })}
            />
            {errors.forecast_qty && (
              <p className="mt-1 text-xs text-red-600">{errors.forecast_qty.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowForecast(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : 'Update Forecast'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
