import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { Wallet, Plus, Pencil, Trash2, Check, ArrowLeft } from 'lucide-react';
import {
    store,
    update,
    destroy,
} from '@/actions/App/Http/Controllers/AccountController';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { RupiahInput } from '@/components/ui/RupiahInput';
import { IconHelper } from '@/components/ui/IconHelper';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { formatRupiah } from '@/lib/formatters';
import type { AccountItem } from '@/types/finance';

interface WalletManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    accounts: AccountItem[];
}

const ACCOUNT_TYPES = [
    { value: 'cash', label: 'Tunai', icon: 'Banknote', color: '#10b981' },
    { value: 'bank', label: 'Bank', icon: 'Landmark', color: '#3b82f6' },
    {
        value: 'e_wallet',
        label: 'E-Wallet',
        icon: 'Smartphone',
        color: '#06b6d4',
    },
    {
        value: 'investment',
        label: 'Investasi',
        icon: 'TrendingUp',
        color: '#8b5cf6',
    },
];

const COLOR_OPTIONS = [
    '#2596be',
    '#10b981',
    '#3b82f6',
    '#06b6d4',
    '#eab308',
    '#ec4899',
    '#f97316',
];

export function WalletManagerModal({
    isOpen,
    onClose,
    accounts,
}: WalletManagerModalProps) {
    const [mode, setMode] = useState<'list' | 'form'>('list');
    const [editingAccount, setEditingAccount] = useState<AccountItem | null>(
        null,
    );
    const [deleteTarget, setDeleteTarget] = useState<AccountItem | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm({
            name: '',
            type: 'bank',
            initial_balance: '' as string | number,
            current_balance: '' as string | number,
            color: '#3b82f6',
            icon: 'Landmark',
        });

    const totalBalance = accounts.reduce(
        (sum, acc) => sum + Number(acc.current_balance || 0),
        0,
    );

    const openCreateForm = () => {
        setEditingAccount(null);
        clearErrors();
        setData({
            name: '',
            type: 'bank',
            initial_balance: '',
            current_balance: '',
            color: '#3b82f6',
            icon: 'Landmark',
        });
        setMode('form');
    };

    const openEditForm = (acc: AccountItem) => {
        setEditingAccount(acc);
        clearErrors();
        setData({
            name: acc.name,
            type: acc.type,
            initial_balance: Math.round(Number(acc.initial_balance || 0)),
            current_balance: Math.round(Number(acc.current_balance || 0)),
            color: acc.color,
            icon: acc.icon,
        });
        setMode('form');
    };

    const handleTypeSelect = (typeVal: string) => {
        const preset = ACCOUNT_TYPES.find((t) => t.value === typeVal);
        setData((prev) => ({
            ...prev,
            type: typeVal,
            icon: preset?.icon || prev.icon,
            color: preset?.color || prev.color,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingAccount) {
            put(update.url(editingAccount.id), {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    setMode('list');
                },
            });
        } else {
            post(store.url(), {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    setMode('list');
                },
            });
        }
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        router.delete(destroy.url(deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        });
    };

    return (
        <>
            <BottomSheetModal
                isOpen={isOpen}
                onClose={() => {
                    setMode('list');
                    onClose();
                }}
                title={
                    mode === 'list'
                        ? 'Kantong & Sumber Saldo'
                        : editingAccount
                          ? 'Edit Kantong Saldo'
                          : 'Tambah Kantong Baru'
                }
                subtitle={
                    mode === 'list'
                        ? `Total: ${formatRupiah(totalBalance)}`
                        : 'Atur nama dan saldo kantong'
                }
                icon={<Wallet className="h-5 w-5" />}
            >
                {mode === 'list' ? (
                    <div className="space-y-4 p-5 sm:p-6">
                        <div className="space-y-2.5">
                            {accounts.map((acc) => (
                                <div
                                    key={acc.id}
                                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-dark-border dark:bg-dark-elevated/60"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div
                                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                                            style={{
                                                backgroundColor: `${acc.color}18`,
                                                color: acc.color,
                                            }}
                                        >
                                            <IconHelper
                                                name={acc.icon}
                                                size={18}
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                                {acc.name}
                                            </p>
                                            <p className="text-xs font-semibold text-brand-700 tabular-nums dark:text-brand-400">
                                                {formatRupiah(
                                                    acc.current_balance,
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => openEditForm(acc)}
                                            aria-label={`Edit ${acc.name}`}
                                            className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-brand-50 hover:text-brand-700 dark:text-slate-400 dark:hover:bg-brand-500/15 dark:hover:text-brand-400"
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </button>
                                        {accounts.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDeleteTarget(acc)
                                                }
                                                aria-label={`Hapus ${acc.name}`}
                                                className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={openCreateForm}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.99]"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Tambah Kantong / Rekening</span>
                        </button>
                    </div>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-4 p-5 sm:p-6"
                    >
                        <button
                            type="button"
                            onClick={() => setMode('list')}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Kembali ke daftar kantong</span>
                        </button>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Tipe Kantong
                            </label>
                            <div className="grid grid-cols-4 gap-2">
                                {ACCOUNT_TYPES.map((t) => (
                                    <button
                                        key={t.value}
                                        type="button"
                                        onClick={() =>
                                            handleTypeSelect(t.value)
                                        }
                                        className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition-all ${
                                            data.type === t.value
                                                ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-500/15 dark:text-brand-300'
                                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-300 dark:hover:bg-dark-hover'
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Nama Kantong / Rekening
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="Misal: Bank BCA, GoPay, Dompet"
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-brand-500"
                            />
                            {errors.name && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        <RupiahInput
                            label={
                                editingAccount
                                    ? 'Saldo Saat Ini (Rp)'
                                    : 'Saldo Awal (Rp)'
                            }
                            value={
                                editingAccount
                                    ? data.current_balance
                                    : data.initial_balance
                            }
                            onChange={(val) =>
                                editingAccount
                                    ? setData('current_balance', val || '0')
                                    : setData('initial_balance', val || '0')
                            }
                            error={
                                editingAccount
                                    ? errors.current_balance
                                    : errors.initial_balance
                            }
                        />

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Warna Kartu
                            </label>
                            <div className="flex gap-2">
                                {COLOR_OPTIONS.map((c) => (
                                    <button
                                        key={c}
                                        type="button"
                                        onClick={() => setData('color', c)}
                                        className={`flex h-7 w-7 items-center justify-center rounded-full transition-transform ${
                                            data.color === c
                                                ? 'scale-110 ring-2 ring-slate-400 ring-offset-2 dark:ring-offset-dark-card'
                                                : ''
                                        }`}
                                        style={{ backgroundColor: c }}
                                    >
                                        {data.color === c && (
                                            <Check className="h-3.5 w-3.5 text-white" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.99]"
                        >
                            {processing
                                ? 'Menyimpan...'
                                : editingAccount
                                  ? 'Simpan Perubahan'
                                  : 'Simpan Kantong'}
                        </button>
                    </form>
                )}
            </BottomSheetModal>

            <ConfirmSheet
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="Hapus Kantong Saldo?"
                description={`Menghapus "${deleteTarget?.name}" juga akan menghapus riwayat transaksi yang terhubung pada kantong ini.`}
                confirmLabel="Hapus Kantong"
            />
        </>
    );
}
