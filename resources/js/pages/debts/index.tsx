import React, { useEffect, useRef, useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import {
    HandCoins,
    Plus,
    Trash2,
    Calendar,
    Pencil,
    Search,
    X,
    AlertCircle,
    Check,
} from 'lucide-react';
import {
    index as debtsIndex,
    store as storeDebt,
    update as updateDebt,
    destroy as destroyDebt,
} from '@/actions/App/Http/Controllers/DebtController';
import AppLayout from '@/layouts/AppLayout';
import { GlassCard } from '@/components/ui/GlassCard';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { RupiahInput } from '@/components/ui/RupiahInput';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { PayDebtModal } from '@/components/modals/PayDebtModal';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { formatRupiah, formatCompactRupiah } from '@/lib/formatters';
import type { AccountItem, DebtItem } from '@/types/finance';

interface DebtsIndexProps {
    debts: DebtItem[];
    accounts?: AccountItem[];
    summary: {
        totalHutang: number;
        sisaHutang: number;
        totalPiutang: number;
        sisaPiutang: number;
    };
    filters: {
        type?: string;
        status?: string;
        search?: string;
    };
}

export default function DebtsIndex({
    debts,
    accounts = [],
    summary,
    filters,
}: DebtsIndexProps) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingDebt, setEditingDebt] = useState<DebtItem | null>(null);
    const [selectedDebtForPayment, setSelectedDebtForPayment] =
        useState<DebtItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<DebtItem | null>(null);
    const [search, setSearch] = useState(filters.search || '');

    const { maskAmount } = usePrivacyMode();
    const isInitialMount = useRef(true);

    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm({
            type: 'debt' as 'debt' | 'receivable',
            person_name: '',
            amount: '' as string | number,
            paid_amount: '' as string | number,
            due_date: '',
            notes: '',
        });

    useEffect(() => {
        setSearch(filters.search || '');
    }, [filters.search]);

    const applyFilter = (overrides: Record<string, string>) => {
        const merged: Record<string, string> = {
            type: filters.type || '',
            status: filters.status || '',
            search,
            ...overrides,
        };
        const cleaned = Object.fromEntries(
            Object.entries(merged).filter(([, v]) => v !== ''),
        );
        router.get(
            debtsIndex.url({ query: cleaned }),
            {},
            { preserveState: true, replace: true },
        );
    };

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }
        if (search === (filters.search || '')) return;

        const timer = setTimeout(() => {
            applyFilter({ search });
        }, 350);

        return () => clearTimeout(timer);
    }, [search]);

    const openCreateModal = () => {
        setEditingDebt(null);
        clearErrors();
        setData({
            type: 'debt',
            person_name: '',
            amount: '',
            paid_amount: '',
            due_date: '',
            notes: '',
        });
        setIsFormOpen(true);
    };

    const openEditModal = (debt: DebtItem) => {
        setEditingDebt(debt);
        clearErrors();
        setData({
            type: debt.type,
            person_name: debt.person_name,
            amount: Math.round(debt.amount),
            paid_amount: Math.round(debt.paid_amount),
            due_date: debt.due_date || '',
            notes: debt.notes || '',
        });
        setIsFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setEditingDebt(null);
                setIsFormOpen(false);
            },
        };

        if (editingDebt) {
            put(updateDebt.url(editingDebt.id), opts);
        } else {
            post(storeDebt.url(), opts);
        }
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        router.delete(destroyDebt.url(deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        });
    };

    const netPosition = summary.sisaPiutang - summary.sisaHutang;

    const getDueBadge = (d: DebtItem) => {
        if (d.status === 'paid' || !d.due_date_formatted) return null;
        if (d.is_overdue) {
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-400">
                    <AlertCircle className="h-3 w-3" />
                    Lewat Tempo ({d.due_date_formatted})
                </span>
            );
        }
        if (
            d.days_until_due !== null &&
            d.days_until_due !== undefined &&
            d.days_until_due <= 3
        ) {
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                    <Calendar className="h-3 w-3" />
                    {d.days_until_due === 0
                        ? 'Jatuh Tempo Hari Ini'
                        : `H-${d.days_until_due} (${d.due_date_formatted})`}
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Calendar className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                {d.due_date_formatted}
            </span>
        );
    };

    return (
        <AppLayout title="Hutang & Piutang" accounts={accounts}>
            <Head title="Hutang dan Piutang - Monefy" />

            <PayDebtModal
                isOpen={!!selectedDebtForPayment}
                onClose={() => setSelectedDebtForPayment(null)}
                debt={selectedDebtForPayment}
                accounts={accounts}
            />

            <ConfirmSheet
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="Hapus Catatan?"
                description={`Yakin ingin menghapus catatan hutang/piutang untuk "${deleteTarget?.person_name}"?`}
                confirmLabel="Ya, Hapus"
            />

            {/* Header */}
            <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                        Hutang & Piutang
                    </h1>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Pantau kewajiban bayar dan tagihan masuk
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-95 sm:px-4"
                >
                    <Plus className="h-4 w-4" />
                    <span>Catat Baru</span>
                </button>
            </div>

            {/* Compact Summary Strip */}
            <div className="mb-3 grid grid-cols-2 gap-2.5 sm:gap-4">
                <div className="rounded-2xl border border-rose-200 bg-white p-3.5 shadow-2xs sm:p-4 dark:border-rose-500/30 dark:bg-dark-card dark:shadow-none">
                    <span className="block text-[11px] font-bold tracking-wider text-rose-700 uppercase dark:text-rose-400">
                        Sisa Hutang Saya
                    </span>
                    <div className="mt-0.5 truncate text-lg font-black text-rose-700 tabular-nums sm:text-2xl dark:text-rose-400">
                        {maskAmount(formatRupiah(summary.sisaHutang))}
                    </div>
                    <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        Total:{' '}
                        {maskAmount(formatCompactRupiah(summary.totalHutang))}
                    </span>
                </div>

                <div className="rounded-2xl border border-brand-200 bg-white p-3.5 shadow-2xs sm:p-4 dark:border-brand-500/30 dark:bg-dark-card dark:shadow-none">
                    <span className="block text-[11px] font-bold tracking-wider text-brand-700 uppercase dark:text-brand-400">
                        Sisa Piutang Orang
                    </span>
                    <div className="mt-0.5 truncate text-lg font-black text-brand-700 tabular-nums sm:text-2xl dark:text-brand-400">
                        {maskAmount(formatRupiah(summary.sisaPiutang))}
                    </div>
                    <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        Total:{' '}
                        {maskAmount(formatCompactRupiah(summary.totalPiutang))}
                    </span>
                </div>
            </div>

            <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-2xs dark:border-dark-border dark:bg-dark-card dark:shadow-none">
                <span className="font-medium text-slate-600 dark:text-slate-400">
                    Posisi Bersih (Piutang - Hutang):
                </span>
                <span
                    className={`font-black tabular-nums ${
                        netPosition >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                    }`}
                >
                    {maskAmount(
                        `${netPosition >= 0 ? '+' : ''}${formatRupiah(netPosition)}`,
                    )}
                </span>
            </div>

            {/* Search & Filter Controls */}
            <div className="mb-4 space-y-2.5">
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                        <input
                            type="text"
                            placeholder="Cari nama pihak atau catatan..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-9 pl-10 text-xs text-slate-900 placeholder-slate-400 shadow-2xs focus:border-brand-600 focus:outline-none sm:text-sm dark:border-dark-border dark:bg-dark-card dark:text-slate-100 dark:placeholder-slate-500 dark:shadow-none dark:focus:border-brand-500"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    applyFilter({ search: '' });
                                }}
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-200"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <select
                        value={filters.status || ''}
                        onChange={(e) =>
                            applyFilter({ status: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs focus:border-brand-600 focus:outline-none dark:border-dark-border dark:bg-dark-card dark:text-slate-200 dark:shadow-none dark:focus:border-brand-500"
                    >
                        <option value="">Semua Status</option>
                        <option value="unpaid">Belum Lunas</option>
                        <option value="partially_paid">Dicicil</option>
                        <option value="paid">Lunas</option>
                    </select>
                </div>

                {/* Segmented Type Filter */}
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-dark-elevated">
                    <button
                        type="button"
                        onClick={() => applyFilter({ type: '' })}
                        className={`rounded-lg py-2 text-xs font-bold transition-all ${
                            !filters.type
                                ? 'bg-white text-slate-900 shadow-xs dark:bg-dark-card dark:text-slate-100'
                                : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        Semua
                    </button>
                    <button
                        type="button"
                        onClick={() => applyFilter({ type: 'debt' })}
                        className={`rounded-lg py-2 text-xs font-bold transition-all ${
                            filters.type === 'debt'
                                ? 'bg-white text-rose-700 shadow-xs dark:bg-dark-card dark:text-rose-400'
                                : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        Hutang Saya
                    </button>
                    <button
                        type="button"
                        onClick={() => applyFilter({ type: 'receivable' })}
                        className={`rounded-lg py-2 text-xs font-bold transition-all ${
                            filters.type === 'receivable'
                                ? 'bg-white text-brand-700 shadow-xs dark:bg-dark-card dark:text-brand-400'
                                : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        Piutang Orang
                    </button>
                </div>
            </div>

            {/* Empty State */}
            {debts.length === 0 ? (
                <GlassCard
                    className="py-14 text-center text-slate-500 dark:text-slate-400"
                    hover={false}
                >
                    <HandCoins className="mx-auto mb-3 h-11 w-11 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        Belum ada catatan ditemukan.
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Tekan &ldquo;Catat Baru&rdquo; untuk menambahkan hutang
                        atau piutang.
                    </p>
                </GlassCard>
            ) : (
                <>
                    {/* MOBILE CARD LIST (Zero Horizontal Scroll) */}
                    <div className="space-y-3 md:hidden">
                        {debts.map((d) => {
                            const isDebt = d.type === 'debt';
                            const isPaid = d.status === 'paid';

                            return (
                                <div
                                    key={d.id}
                                    className={`space-y-3 rounded-2xl border p-4 shadow-2xs dark:shadow-none ${
                                        isPaid
                                            ? 'border-slate-200 bg-slate-50/80 opacity-85 dark:border-dark-border dark:bg-dark-card/60'
                                            : 'border-slate-200 bg-white dark:border-dark-border dark:bg-dark-card'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span
                                                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                                                        isDebt
                                                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
                                                            : 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400'
                                                    }`}
                                                >
                                                    {isDebt
                                                        ? 'Hutang'
                                                        : 'Piutang'}
                                                </span>
                                                <span
                                                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                                        d.status === 'paid'
                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                                                            : d.status ===
                                                                'partially_paid'
                                                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                                                              : 'bg-slate-100 text-slate-600 dark:bg-dark-elevated dark:text-slate-300'
                                                    }`}
                                                >
                                                    {d.status === 'paid'
                                                        ? 'Lunas'
                                                        : d.status ===
                                                            'partially_paid'
                                                          ? 'Dicicil'
                                                          : 'Belum Lunas'}
                                                </span>
                                            </div>
                                            <h3 className="mt-1.5 truncate text-sm font-extrabold text-slate-900 dark:text-slate-100">
                                                {d.person_name}
                                            </h3>
                                        </div>

                                        <div className="shrink-0 text-right">
                                            <span className="block text-[10px] font-bold text-slate-400 uppercase dark:text-slate-500">
                                                Sisa
                                            </span>
                                            <span
                                                className={`text-base font-black tabular-nums ${
                                                    isPaid
                                                        ? 'text-slate-400 line-through dark:text-slate-500'
                                                        : isDebt
                                                          ? 'text-rose-700 dark:text-rose-400'
                                                          : 'text-brand-700 dark:text-brand-400'
                                                }`}
                                            >
                                                {maskAmount(
                                                    formatRupiah(
                                                        d.remaining_amount,
                                                    ),
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="space-y-1">
                                        <div className="flex justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                            <span>
                                                Terbayar:{' '}
                                                {maskAmount(
                                                    formatCompactRupiah(
                                                        d.paid_amount,
                                                    ),
                                                )}{' '}
                                                /{' '}
                                                {maskAmount(
                                                    formatCompactRupiah(
                                                        d.amount,
                                                    ),
                                                )}
                                            </span>
                                            <span className="font-bold text-slate-700 dark:text-slate-200">
                                                {d.percentage}%
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-dark-elevated">
                                            <div
                                                style={{
                                                    width: `${Math.min(100, d.percentage)}%`,
                                                }}
                                                className={`h-full rounded-full ${
                                                    isPaid
                                                        ? 'bg-emerald-500'
                                                        : isDebt
                                                          ? 'bg-rose-500'
                                                          : 'bg-brand-600 dark:bg-brand-500'
                                                }`}
                                            />
                                        </div>
                                    </div>

                                    {(d.notes || d.due_date_formatted) && (
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                            {d.notes && (
                                                <p className="max-w-full truncate text-xs text-slate-500 dark:text-slate-400">
                                                    {d.notes}
                                                </p>
                                            )}
                                            {getDueBadge(d)}
                                        </div>
                                    )}

                                    {/* Mobile Action Row */}
                                    <div className="flex items-center gap-2 border-t border-slate-100 pt-2 dark:border-dark-border">
                                        {!isPaid && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedDebtForPayment(d)
                                                }
                                                className={`flex-1 rounded-xl px-3 py-2.5 text-xs font-bold text-white transition-all active:scale-[0.98] ${
                                                    isDebt
                                                        ? 'bg-rose-600 hover:bg-rose-700'
                                                        : 'bg-brand-600 hover:bg-brand-700'
                                                }`}
                                            >
                                                {isDebt
                                                    ? 'Bayar Cicilan'
                                                    : 'Terima Pelunasan'}
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(d)}
                                            className={`flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-200 dark:hover:bg-dark-hover ${
                                                isPaid ? 'flex-1' : ''
                                            }`}
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            <span>Edit</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteTarget(d)}
                                            aria-label="Hapus catatan"
                                            className="rounded-xl border border-slate-200 p-2.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:border-dark-border dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* DESKTOP TABLE */}
                    <GlassCard
                        className="hidden overflow-hidden p-0 md:block"
                        hover={false}
                    >
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:border-dark-border dark:bg-dark-elevated/60 dark:text-slate-400">
                                    <tr>
                                        <th className="px-5 py-3.5">
                                            Tipe & Pihak
                                        </th>
                                        <th className="px-4 py-3.5 text-right">
                                            Total
                                        </th>
                                        <th className="px-4 py-3.5 text-right">
                                            Terbayar
                                        </th>
                                        <th className="px-4 py-3.5 text-right">
                                            Sisa
                                        </th>
                                        <th className="px-4 py-3.5">
                                            Jatuh Tempo
                                        </th>
                                        <th className="px-4 py-3.5 text-center">
                                            Status
                                        </th>
                                        <th className="px-4 py-3.5 text-center">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-dark-border dark:text-slate-300">
                                    {debts.map((d) => {
                                        const isDebt = d.type === 'debt';
                                        const isPaid = d.status === 'paid';

                                        return (
                                            <tr
                                                key={d.id}
                                                className="transition-colors hover:bg-slate-50/80 dark:hover:bg-dark-elevated/40"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div
                                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                                                isDebt
                                                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
                                                                    : 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400'
                                                            }`}
                                                        >
                                                            <HandCoins className="h-4 w-4" />
                                                        </div>
                                                        <div>
                                                            <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                                                                {d.person_name}
                                                            </span>
                                                            <span
                                                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                                                                    isDebt
                                                                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
                                                                        : 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400'
                                                                }`}
                                                            >
                                                                {isDebt
                                                                    ? 'Hutang Saya'
                                                                    : 'Piutang ke Saya'}
                                                            </span>
                                                            {d.notes && (
                                                                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                                                    {d.notes}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-right font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                                    {maskAmount(
                                                        formatRupiah(d.amount),
                                                    )}
                                                </td>
                                                <td className="px-4 py-4 text-right font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                                                    {maskAmount(
                                                        formatRupiah(
                                                            d.paid_amount,
                                                        ),
                                                    )}
                                                    <span className="block text-[10px] text-slate-400 dark:text-slate-500">
                                                        {d.percentage}%
                                                    </span>
                                                </td>
                                                <td className="px-4 py-4 text-right tabular-nums">
                                                    <span
                                                        className={`font-black ${
                                                            isPaid
                                                                ? 'text-slate-400 line-through dark:text-slate-500'
                                                                : isDebt
                                                                  ? 'text-rose-700 dark:text-rose-400'
                                                                  : 'text-brand-700 dark:text-brand-400'
                                                        }`}
                                                    >
                                                        {maskAmount(
                                                            formatRupiah(
                                                                d.remaining_amount,
                                                            ),
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-4">
                                                    {getDueBadge(d) || '-'}
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                                                            d.status === 'paid'
                                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400'
                                                                : d.status ===
                                                                    'partially_paid'
                                                                  ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                                                                  : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-400'
                                                        }`}
                                                    >
                                                        {d.status === 'paid'
                                                            ? 'Lunas'
                                                            : d.status ===
                                                                'partially_paid'
                                                              ? 'Dicicil Sebagian'
                                                              : 'Belum Lunas'}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        {!isPaid && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setSelectedDebtForPayment(
                                                                        d,
                                                                    )
                                                                }
                                                                className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100 dark:border-brand-500/35 dark:bg-brand-500/15 dark:text-brand-300 dark:hover:bg-brand-500/25"
                                                            >
                                                                {isDebt
                                                                    ? 'Bayar'
                                                                    : 'Terima'}
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openEditModal(d)
                                                            }
                                                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-600 dark:text-slate-500 dark:hover:bg-brand-500/15 dark:hover:text-brand-400"
                                                            title="Edit Catatan"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setDeleteTarget(
                                                                    d,
                                                                )
                                                            }
                                                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                                            title="Hapus Catatan"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </GlassCard>
                </>
            )}

            {/* Add / Edit Debt Bottom Sheet */}
            <BottomSheetModal
                isOpen={isFormOpen}
                onClose={() => {
                    setIsFormOpen(false);
                    setEditingDebt(null);
                }}
                title={
                    editingDebt
                        ? 'Edit Catatan Pinjaman'
                        : 'Catat Hutang / Piutang'
                }
                subtitle="Kelola catatan kewajiban dan piutang pribadi"
                icon={<HandCoins className="h-5 w-5" />}
                maxWidthClass="sm:max-w-md"
            >
                <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Jenis Catatan
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setData('type', 'debt')}
                                className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                                    data.type === 'debt'
                                        ? 'border-rose-300 bg-rose-50 text-rose-700 ring-1 ring-rose-300 dark:border-rose-500/60 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/40'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-300 dark:hover:bg-dark-hover'
                                }`}
                            >
                                Hutang (Saya Pinjam)
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('type', 'receivable')}
                                className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                                    data.type === 'receivable'
                                        ? 'border-brand-300 bg-brand-50 text-brand-700 ring-1 ring-brand-300 dark:border-brand-500/60 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/40'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-300 dark:hover:bg-dark-hover'
                                }`}
                            >
                                Piutang (Orang Pinjam)
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {data.type === 'debt'
                                ? 'Nama Pemberi Pinjaman'
                                : 'Nama Peminjam'}
                        </label>
                        <input
                            type="text"
                            required
                            placeholder={
                                data.type === 'debt'
                                    ? 'Misal: Budi, Bank BCA, Cicilan Laptop'
                                    : 'Misal: Doni, Rekan Kantor'
                            }
                            value={data.person_name}
                            onChange={(e) =>
                                setData('person_name', e.target.value)
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-brand-500"
                        />
                        {errors.person_name && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                {errors.person_name}
                            </p>
                        )}
                    </div>

                    <RupiahInput
                        label="Nominal Pinjaman (Rp)"
                        required
                        value={data.amount}
                        onChange={(val) => setData('amount', val)}
                        error={errors.amount}
                    />

                    <RupiahInput
                        label="Sudah Dicicil / Dibayar (Rp)"
                        value={data.paid_amount}
                        onChange={(val) => setData('paid_amount', val || '0')}
                        error={errors.paid_amount}
                    />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Jatuh Tempo (Opsional)
                            </label>
                            <input
                                type="date"
                                value={data.due_date}
                                onChange={(e) =>
                                    setData('due_date', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Keterangan (Opsional)
                            </label>
                            <input
                                type="text"
                                placeholder="Misal: Tanpa bunga"
                                value={data.notes}
                                onChange={(e) =>
                                    setData('notes', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-brand-500"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.99]"
                    >
                        <Check className="h-4 w-4" />
                        <span>
                            {processing
                                ? 'Menyimpan...'
                                : editingDebt
                                  ? 'Simpan Perubahan'
                                  : 'Simpan Catatan'}
                        </span>
                    </button>
                </form>
            </BottomSheetModal>
        </AppLayout>
    );
}
