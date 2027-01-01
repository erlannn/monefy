import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    ArrowUpRight,
    ArrowDownRight,
    ArrowLeftRight,
    Search,
    Trash2,
    Plus,
    CreditCard,
    SlidersHorizontal,
    Pencil,
    X,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import {
    index as transactionsIndex,
    destroy as destroyTransaction,
} from '@/actions/App/Http/Controllers/TransactionController';
import AppLayout from '@/layouts/AppLayout';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconHelper } from '@/components/ui/IconHelper';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { QuickTransactionModal } from '@/components/modals/QuickTransactionModal';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import {
    formatRupiah,
    formatCompactRupiah,
    formatDateIndo,
    formatDateGroupLabel,
} from '@/lib/formatters';
import type {
    AccountItem,
    CategoryItem,
    TransactionItem,
} from '@/types/finance';

interface TransactionsIndexProps {
    transactions: {
        data: TransactionItem[];
        current_page: number;
        last_page: number;
        total: number;
        prev_page_url?: string | null;
        next_page_url?: string | null;
    };
    accounts: AccountItem[];
    categories: CategoryItem[];
    summary?: {
        income: number;
        expense: number;
        net: number;
    };
    filters: {
        type?: string;
        account_id?: string;
        category_id?: string;
        start_date?: string;
        end_date?: string;
        search?: string;
    };
}

export default function TransactionsIndex({
    transactions,
    accounts,
    categories,
    summary,
    filters,
}: TransactionsIndexProps) {
    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
    const [editingTx, setEditingTx] = useState<TransactionItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<TransactionItem | null>(
        null,
    );
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    const [search, setSearch] = useState(filters.search || '');
    const [accountId, setAccountId] = useState(filters.account_id || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [startDate, setStartDate] = useState(filters.start_date || '');
    const [endDate, setEndDate] = useState(filters.end_date || '');

    const { maskAmount } = usePrivacyMode();
    const isInitialMount = useRef(true);

    useEffect(() => {
        setSearch(filters.search || '');
        setAccountId(filters.account_id || '');
        setCategoryId(filters.category_id || '');
        setStartDate(filters.start_date || '');
        setEndDate(filters.end_date || '');
    }, [filters]);

    const navigateWithFilters = (overrides: Record<string, string>) => {
        const merged: Record<string, string> = {
            type: filters.type || '',
            account_id: accountId,
            category_id: categoryId,
            start_date: startDate,
            end_date: endDate,
            search,
            ...overrides,
        };

        const cleaned = Object.fromEntries(
            Object.entries(merged).filter(([, v]) => v !== ''),
        );

        router.get(
            transactionsIndex.url({ query: cleaned }),
            {},
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    // Debounced live search
    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }
        if (search === (filters.search || '')) return;

        const timer = setTimeout(() => {
            navigateWithFilters({ search });
        }, 350);

        return () => clearTimeout(timer);
    }, [search]);

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;
        router.delete(destroyTransaction.url(deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        });
    };

    const activeAdvancedCount = [
        accountId,
        categoryId,
        startDate,
        endDate,
    ].filter(Boolean).length;

    const resetAllFilters = () => {
        setSearch('');
        setAccountId('');
        setCategoryId('');
        setStartDate('');
        setEndDate('');
        setIsFilterOpen(false);
        router.get(
            transactionsIndex.url(),
            {},
            { preserveState: true, replace: true },
        );
    };

    // Group transactions by date for mobile feed
    const groupedByDate = useMemo(() => {
        const groups: Array<{
            date: string;
            label: string;
            items: TransactionItem[];
            net: number;
        }> = [];
        const map = new Map<
            string,
            {
                date: string;
                label: string;
                items: TransactionItem[];
                net: number;
            }
        >();

        for (const tx of transactions.data) {
            const key = tx.transaction_date.slice(0, 10);
            let group = map.get(key);
            if (!group) {
                group = {
                    date: key,
                    label: formatDateGroupLabel(key),
                    items: [],
                    net: 0,
                };
                map.set(key, group);
                groups.push(group);
            }
            group.items.push(tx);
            if (tx.type === 'income') group.net += Number(tx.amount);
            if (tx.type === 'expense') group.net -= Number(tx.amount);
        }

        return groups;
    }, [transactions.data]);

    const typeChips = [
        { value: '', label: 'Semua' },
        { value: 'expense', label: 'Keluar' },
        { value: 'income', label: 'Masuk' },
        { value: 'transfer', label: 'Transfer' },
    ];

    return (
        <AppLayout
            title="Riwayat Transaksi"
            accounts={accounts}
            categories={categories}
        >
            <Head title="Riwayat Transaksi - Monefy" />

            <QuickTransactionModal
                isOpen={isQuickAddOpen || !!editingTx}
                onClose={() => {
                    setIsQuickAddOpen(false);
                    setEditingTx(null);
                }}
                accounts={accounts}
                categories={categories}
                editingTransaction={editingTx}
            />

            <ConfirmSheet
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
                title="Hapus Transaksi?"
                description="Transaksi akan dihapus dan saldo kantong terkait akan dikembalikan ke posisi sebelumnya."
                confirmLabel="Ya, Hapus"
            />

            {/* Advanced Filter Sheet */}
            <BottomSheetModal
                isOpen={isFilterOpen}
                onClose={() => setIsFilterOpen(false)}
                title="Filter Lanjutan"
                subtitle="Saring berdasarkan kantong, kategori, atau tanggal"
                icon={<SlidersHorizontal className="h-5 w-5" />}
                maxWidthClass="sm:max-w-md"
            >
                <div className="space-y-4 p-5 sm:p-6">
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Kantong / Rekening
                        </label>
                        <select
                            value={accountId}
                            onChange={(e) => setAccountId(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                        >
                            <option value="">Semua Kantong</option>
                            {accounts.map((acc) => (
                                <option key={acc.id} value={acc.id}>
                                    {acc.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Kategori
                        </label>
                        <select
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                        >
                            <option value="">Semua Kategori</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name} (
                                    {cat.type === 'income' ? 'Masuk' : 'Keluar'}
                                    )
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Dari Tanggal
                            </label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-800 focus:border-brand-600 focus:outline-none sm:text-sm dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Sampai Tanggal
                            </label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-800 focus:border-brand-600 focus:outline-none sm:text-sm dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={resetAllFilters}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:text-sm dark:border-dark-border dark:bg-dark-elevated dark:text-slate-200 dark:hover:bg-dark-hover"
                        >
                            Reset Filter
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setIsFilterOpen(false);
                                navigateWithFilters({
                                    account_id: accountId,
                                    category_id: categoryId,
                                    start_date: startDate,
                                    end_date: endDate,
                                });
                            }}
                            className="rounded-xl bg-brand-600 px-4 py-3 text-xs font-bold text-white hover:bg-brand-700 sm:text-sm"
                        >
                            Terapkan
                        </button>
                    </div>
                </div>
            </BottomSheetModal>

            {/* Header */}
            <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                        Transaksi
                    </h1>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {transactions.total} catatan ditemukan
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setIsQuickAddOpen(true)}
                    className="hidden items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 sm:inline-flex"
                >
                    <Plus className="h-4 w-4" />
                    <span>Catat Transaksi</span>
                </button>
            </div>

            {/* Compact Cashflow Summary Strip */}
            {summary && (
                <div className="mb-4 grid grid-cols-3 gap-2 sm:gap-3">
                    <div className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-2xs dark:border-emerald-500/30 dark:bg-dark-card dark:shadow-none">
                        <span className="block text-[10px] font-bold text-emerald-700 uppercase sm:text-xs dark:text-emerald-400">
                            Masuk
                        </span>
                        <span className="mt-0.5 block truncate text-xs font-black text-emerald-700 tabular-nums sm:text-base dark:text-emerald-400">
                            {maskAmount(formatCompactRupiah(summary.income))}
                        </span>
                    </div>
                    <div className="rounded-2xl border border-rose-200 bg-white p-3 shadow-2xs dark:border-rose-500/30 dark:bg-dark-card dark:shadow-none">
                        <span className="block text-[10px] font-bold text-rose-700 uppercase sm:text-xs dark:text-rose-400">
                            Keluar
                        </span>
                        <span className="mt-0.5 block truncate text-xs font-black text-rose-700 tabular-nums sm:text-base dark:text-rose-400">
                            {maskAmount(formatCompactRupiah(summary.expense))}
                        </span>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs dark:border-dark-border dark:bg-dark-card dark:shadow-none">
                        <span className="block text-[10px] font-bold text-slate-500 uppercase sm:text-xs dark:text-slate-400">
                            Selisih
                        </span>
                        <span
                            className={`mt-0.5 block truncate text-xs font-black tabular-nums sm:text-base ${
                                summary.net >= 0
                                    ? 'text-brand-700 dark:text-brand-400'
                                    : 'text-rose-700 dark:text-rose-400'
                            }`}
                        >
                            {maskAmount(
                                `${summary.net >= 0 ? '+' : ''}${formatCompactRupiah(summary.net)}`,
                            )}
                        </span>
                    </div>
                </div>
            )}

            {/* Search & Quick Filter Bar */}
            <div className="mb-4 space-y-3">
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                        <input
                            type="text"
                            placeholder="Cari catatan, kategori, kantong..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-9 pl-10 text-xs text-slate-900 placeholder-slate-400 shadow-2xs focus:border-brand-600 focus:outline-none sm:text-sm dark:border-dark-border dark:bg-dark-card dark:text-slate-100 dark:placeholder-slate-500 dark:shadow-none dark:focus:border-brand-500"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    navigateWithFilters({ search: '' });
                                }}
                                aria-label="Hapus pencarian"
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-200"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsFilterOpen(true)}
                        className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                            activeAdvancedCount > 0
                                ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/15 dark:text-brand-300'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-dark-border dark:bg-dark-card dark:text-slate-200 dark:hover:bg-dark-elevated'
                        }`}
                    >
                        <SlidersHorizontal className="h-4 w-4" />
                        <span className="hidden sm:inline">Filter</span>
                        {activeAdvancedCount > 0 && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[10px] text-white">
                                {activeAdvancedCount}
                            </span>
                        )}
                    </button>
                </div>

                {/* Type Filter Chips */}
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                    {typeChips.map((chip) => {
                        const active = (filters.type || '') === chip.value;
                        return (
                            <button
                                key={chip.value}
                                type="button"
                                onClick={() =>
                                    navigateWithFilters({ type: chip.value })
                                }
                                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                                    active
                                        ? 'border-slate-900 bg-slate-900 text-white dark:border-brand-500 dark:bg-brand-600 dark:text-white'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-dark-border dark:bg-dark-card dark:text-slate-300 dark:hover:bg-dark-elevated'
                                }`}
                            >
                                {chip.label}
                            </button>
                        );
                    })}
                    {(activeAdvancedCount > 0 ||
                        filters.search ||
                        filters.type) && (
                        <button
                            type="button"
                            onClick={resetAllFilters}
                            className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-400"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Empty State */}
            {transactions.data.length === 0 ? (
                <GlassCard
                    className="py-14 text-center text-slate-400 dark:text-slate-500"
                    hover={false}
                >
                    <CreditCard className="mx-auto mb-3 h-11 w-11 text-slate-400 opacity-30 dark:text-slate-500" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        Tidak ada transaksi ditemukan
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Ubah filter pencarian atau tekan tombol + untuk mencatat
                        transaksi baru.
                    </p>
                </GlassCard>
            ) : (
                <>
                    {/* MOBILE CARD LIST (Grouped by Date, Zero Horizontal Scroll!) */}
                    <div className="space-y-4 md:hidden">
                        {groupedByDate.map((group) => (
                            <div key={group.date} className="space-y-2">
                                <div className="flex items-center justify-between px-1">
                                    <span className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                                        {group.label}
                                    </span>
                                    {group.net !== 0 && (
                                        <span
                                            className={`text-[11px] font-bold tabular-nums ${
                                                group.net > 0
                                                    ? 'text-emerald-700 dark:text-emerald-400'
                                                    : 'text-rose-700 dark:text-rose-400'
                                            }`}
                                        >
                                            {maskAmount(
                                                `${group.net > 0 ? '+' : ''}${formatCompactRupiah(group.net)}`,
                                            )}
                                        </span>
                                    )}
                                </div>

                                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:divide-dark-border dark:border-dark-border dark:bg-dark-card dark:shadow-none">
                                    {group.items.map((tx) => {
                                        const isIncome = tx.type === 'income';
                                        const isTransfer =
                                            tx.type === 'transfer';
                                        const destName =
                                            tx.toAccount?.name ||
                                            tx.to_account?.name;

                                        return (
                                            <div
                                                key={tx.id}
                                                className="flex items-center justify-between gap-2.5 p-3.5"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setEditingTx(tx)
                                                    }
                                                    className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-75"
                                                >
                                                    <div
                                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                                            isIncome
                                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                                                                : isTransfer
                                                                  ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400'
                                                                  : 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
                                                        }`}
                                                    >
                                                        {tx.category ? (
                                                            <IconHelper
                                                                name={
                                                                    tx.category
                                                                        .icon
                                                                }
                                                                size={18}
                                                            />
                                                        ) : isIncome ? (
                                                            <ArrowUpRight className="h-4 w-4" />
                                                        ) : isTransfer ? (
                                                            <ArrowLeftRight className="h-4 w-4" />
                                                        ) : (
                                                            <ArrowDownRight className="h-4 w-4" />
                                                        )}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                                                            {tx.notes ||
                                                                (isTransfer
                                                                    ? 'Transfer Kantong'
                                                                    : tx
                                                                          .category
                                                                          ?.name ||
                                                                      'Transaksi')}
                                                        </p>
                                                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                                                            {tx.category?.name
                                                                ? `${tx.category.name} • `
                                                                : ''}
                                                            {isTransfer
                                                                ? `${tx.account?.name} → ${destName}`
                                                                : tx.account
                                                                      ?.name}
                                                        </p>
                                                    </div>
                                                </button>

                                                <div className="flex shrink-0 items-center gap-1">
                                                    <span
                                                        className={`text-xs font-black tabular-nums ${
                                                            isIncome
                                                                ? 'text-emerald-700 dark:text-emerald-400'
                                                                : isTransfer
                                                                  ? 'text-brand-700 dark:text-brand-400'
                                                                  : 'text-rose-700 dark:text-rose-400'
                                                        }`}
                                                    >
                                                        {maskAmount(
                                                            `${isIncome ? '+' : isTransfer ? '' : '-'}${formatRupiah(tx.amount)}`,
                                                        )}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setDeleteTarget(tx)
                                                        }
                                                        aria-label="Hapus transaksi"
                                                        className="-mr-1 rounded-lg p-2 text-slate-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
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
                                            Tipe & Catatan
                                        </th>
                                        <th className="px-4 py-3.5">
                                            Kategori
                                        </th>
                                        <th className="px-4 py-3.5">Kantong</th>
                                        <th className="px-4 py-3.5">Tanggal</th>
                                        <th className="px-4 py-3.5 text-right">
                                            Nominal
                                        </th>
                                        <th className="px-4 py-3.5 text-center">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-dark-border dark:text-slate-300">
                                    {transactions.data.map((tx) => {
                                        const isIncome = tx.type === 'income';
                                        const isTransfer =
                                            tx.type === 'transfer';
                                        const destName =
                                            tx.toAccount?.name ||
                                            tx.to_account?.name;

                                        return (
                                            <tr
                                                key={tx.id}
                                                className="transition-colors hover:bg-slate-50 dark:hover:bg-dark-elevated/40"
                                            >
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-3">
                                                        <div
                                                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                                                isIncome
                                                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                                                                    : isTransfer
                                                                      ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400'
                                                                      : 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
                                                            }`}
                                                        >
                                                            {isIncome ? (
                                                                <ArrowUpRight className="h-4 w-4" />
                                                            ) : isTransfer ? (
                                                                <ArrowLeftRight className="h-4 w-4" />
                                                            ) : (
                                                                <ArrowDownRight className="h-4 w-4" />
                                                            )}
                                                        </div>
                                                        <div>
                                                            <span className="block font-bold text-slate-900 dark:text-slate-100">
                                                                {tx.notes ||
                                                                    (isTransfer
                                                                        ? 'Transfer Dana'
                                                                        : tx
                                                                              .category
                                                                              ?.name ||
                                                                          'Tanpa Catatan')}
                                                            </span>
                                                            <span className="font-mono text-[10px] tracking-wider text-slate-400 uppercase dark:text-slate-500">
                                                                {tx.type}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    {tx.category ? (
                                                        <span
                                                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                                                            style={{
                                                                backgroundColor: `${tx.category.color}15`,
                                                                color: tx
                                                                    .category
                                                                    .color,
                                                            }}
                                                        >
                                                            <IconHelper
                                                                name={
                                                                    tx.category
                                                                        .icon
                                                                }
                                                                size={13}
                                                            />
                                                            {tx.category.name}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400 dark:text-slate-500">
                                                            -
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-200">
                                                    {isTransfer
                                                        ? `${tx.account?.name} → ${destName}`
                                                        : tx.account?.name}
                                                </td>
                                                <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                                                    {formatDateIndo(
                                                        tx.transaction_date,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 text-right">
                                                    <span
                                                        className={`text-sm font-black tabular-nums ${
                                                            isIncome
                                                                ? 'text-emerald-700 dark:text-emerald-400'
                                                                : isTransfer
                                                                  ? 'text-brand-700 dark:text-brand-400'
                                                                  : 'text-rose-700 dark:text-rose-400'
                                                        }`}
                                                    >
                                                        {maskAmount(
                                                            `${isIncome ? '+' : isTransfer ? '' : '-'}${formatRupiah(tx.amount)}`,
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 text-center">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setEditingTx(tx)
                                                            }
                                                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-600 dark:text-slate-500 dark:hover:bg-brand-500/15 dark:hover:text-brand-400"
                                                            title="Edit Transaksi"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setDeleteTarget(
                                                                    tx,
                                                                )
                                                            }
                                                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                                            title="Hapus Transaksi"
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

                    {/* Clean Mobile-Friendly Pagination */}
                    {transactions.last_page > 1 && (
                        <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3 text-xs dark:border-dark-border dark:bg-dark-card">
                            <button
                                type="button"
                                disabled={!transactions.prev_page_url}
                                onClick={() =>
                                    transactions.prev_page_url &&
                                    router.get(
                                        transactions.prev_page_url,
                                        {},
                                        { preserveState: true },
                                    )
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-200 dark:hover:bg-dark-hover"
                            >
                                <ChevronLeft className="h-4 w-4" />
                                <span>Sebelumnya</span>
                            </button>

                            <span className="font-semibold text-slate-500 dark:text-slate-400">
                                Hal {transactions.current_page} /{' '}
                                {transactions.last_page}
                            </span>

                            <button
                                type="button"
                                disabled={!transactions.next_page_url}
                                onClick={() =>
                                    transactions.next_page_url &&
                                    router.get(
                                        transactions.next_page_url,
                                        {},
                                        { preserveState: true },
                                    )
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-200 dark:hover:bg-dark-hover"
                            >
                                <span>Berikutnya</span>
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                </>
            )}
        </AppLayout>
    );
}
