'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import { ArrowDownCircle, ArrowUpCircle, Lock, X } from 'lucide-react';
import { DriverTripStop, StopUpdateType, updateStopQuantity } from '@/lib/driverApi';
import { handleApiError } from '@/lib/api';

interface StopActionButtonsProps {
    tripId: number;
    stop: DriverTripStop;
    onUpdated: (updatedStop: DriverTripStop) => void;
}

export default function StopActionButtons({ tripId, stop, onUpdated }: StopActionButtonsProps) {
    const [activeType, setActiveType] = useState<StopUpdateType | null>(null);
    const [qtyInput, setQtyInput] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Alur wajib: OUT (pallet_picked_up_qty) harus diisi dulu, baru IN (pallet_dropped_qty) kebuka.
    const outFilled = stop.pallet_picked_up_qty > 0;
    const remainingPallet = stop.pallet_plan_qty - stop.pallet_picked_up_qty;
    const inFilled = stop.pallet_dropped_qty > 0;
    const remainingIn = stop.safety_stock - remainingPallet - stop.pallet_dropped_qty;

    const openInput = (type: StopUpdateType) => {
        if (type === 'in' && !outFilled) {
            toast.error('Isi OUT terlebih dahulu sebelum isi IN');
            return;
        }
        setActiveType(type);
        setQtyInput(String(type === 'in' ? stop.pallet_dropped_qty : stop.pallet_picked_up_qty) || '');
    };

    const closeInput = () => {
        setActiveType(null);
        setQtyInput('');
    };

    const submit = async () => {
        if (!activeType) return;
        const qty = parseInt(qtyInput, 10);
        if (Number.isNaN(qty) || qty < 0) {
            toast.error('Qty tidak valid');
            return;
        }

        setSubmitting(true);
        try {
            const result = await updateStopQuantity(tripId, stop.id, activeType, qty);
            onUpdated(result.stop);
            toast.success(activeType === 'in' ? 'Pallet IN tersimpan' : 'Pallet OUT tersimpan');

            const ds = result.daily_stock;
            if (activeType === 'in' && ds && typeof ds.actual_stock === 'number' && typeof ds.safety_stock === 'number') {
                if (ds.actual_stock < ds.safety_stock) {
                    toast.error(
                        `Stock di supplier (${ds.actual_stock}) di bawah safety stock (${ds.safety_stock})!`,
                        { duration: 6000 }
                    );
                }
            }
            closeInput();
        } catch (error) {
            handleApiError(error);
        } finally {
            setSubmitting(false);
        }
    };

    const modal = activeType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-base font-bold text-gray-900">
                        Input Qty {activeType === 'in' ? 'IN' : 'OUT'}
                    </h3>
                    <button type="button" onClick={closeInput} className="text-gray-400">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <input
                    type="number"
                    min={0}
                    autoFocus
                    inputMode="numeric"
                    className="w-full rounded-xl border border-gray-300 py-4 text-center text-3xl font-bold focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    value={qtyInput}
                    onChange={(e) => setQtyInput(e.target.value)}
                    placeholder="0"
                />
                <button
                    type="button"
                    onClick={submit}
                    disabled={submitting}
                    className="mt-4 w-full rounded-xl bg-primary-600 py-3.5 text-base font-semibold text-white disabled:opacity-60"
                >
                    {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
            </div>
        </div>
    );

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
                <button
                    type="button"
                    onClick={() => openInput('in')}
                    disabled={!outFilled}
                    className={`flex flex-col items-center gap-2 rounded-2xl border-2 py-6 transition-colors ${outFilled
                        ? 'border-green-200 bg-green-50 text-green-700 active:bg-green-100'
                        : 'cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400'
                        }`}
                >
                    {outFilled ? <ArrowDownCircle className="h-9 w-9" /> : <Lock className="h-9 w-9" />}
                    <span className="text-base font-bold">IN</span>
                    <span className="text-xs opacity-80">
                        {outFilled ? `Saat ini: ${stop.pallet_dropped_qty}` : 'Isi OUT dulu'}
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => openInput('out')}
                    className="flex flex-col items-center gap-2 rounded-2xl border-2 border-blue-200 bg-blue-50 py-6 text-blue-700 active:bg-blue-100"
                >
                    <ArrowUpCircle className="h-9 w-9" />
                    <span className="text-base font-bold">OUT</span>
                    <span className="text-xs text-blue-600">Saat ini: {stop.pallet_picked_up_qty}</span>
                </button>
            </div>

            {outFilled && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-center">
                    <span className="text-xs text-amber-700">Sisa Pallet (Plan − Out): </span>
                    <span className="text-sm font-bold text-amber-800">{remainingPallet}</span>
                </div>
            )}

            {inFilled && (
                <div
                    className={`rounded-xl border px-4 py-2.5 text-center ${remainingIn > 0
                            ? 'border-red-200 bg-red-50'
                            : 'border-green-200 bg-green-50'
                        }`}
                >
                    {remainingIn > 0 ? (
                        <>
                            <span className="text-xs text-red-700">Kurang IN (Safety − Sisa Pallet − In): </span>
                            <span className="text-sm font-bold text-red-800">{remainingIn}</span>
                        </>
                    ) : (
                        <>
                            <span className="text-xs text-green-700">Target Tercapai, Lebih: </span>
                            <span className="text-sm font-bold text-green-800">{Math.abs(remainingIn)}</span>
                        </>
                    )}
                </div>
            )}

            {typeof document !== 'undefined' && modal ? createPortal(modal, document.body) : null}
        </div>
    );
}