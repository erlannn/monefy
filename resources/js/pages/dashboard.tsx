import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Wallet,
    ArrowUpRight,
    ArrowDownRight,
    ChevronRight,
    Trash2,
    PieChart,
    Eye,
    EyeOff,
    Pencil,
    ArrowLeftRight,
    Settings2,
} from 'lucide-react';
import { destroy as destroyTransaction } from '@/actions/App/Http/Controllers/TransactionController';
import { dashboard } from '@/routes';
import { index as transactionsIndex } from '@/routes/transactions';
import AppLayout from '@/layouts/AppLayout';
import { GlassCard } from '@/components/ui/GlassCard';
import { NumberCounter } from '@/components/ui/NumberCounter';
import { IconHelper } from '@/components/ui/IconHelper';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { QuickTransactionModal } from '@/components/modals/QuickTransactionModal';
import { WalletManagerModal } from '@/components/modals/WalletManagerModal';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import {
    formatRupiah,
    formatCompactRupiah,
    formatDateGroupLabel,
} from '@/lib/formatters';
import type {
    AccountItem,
    CategoryItem,
    TransactionItem,
} from '@/types/finance';

interface DashboardProps {
    period?: 'this_month' | 'this_week' | 'last_month';
    periodLabel?: string;
    metrics: {
        netWorth: number;
        incomeThisMonth: number;
        expenseThisMonth: number;
        savingsThisMonth: number;
        savingsRate: number;
    };
    accounts: AccountItem[];
    recentTransactions: TransactionItem[];
    expenseByCategory: Array<{
        id: number;
        name: string;
        color: string;
        icon: string;
        total: number;
        percentage: number;
    }>;
    monthlyTrends: Array<{
        month: string;
        fullMonth?: string;
        income: number;
        expense: number;
    }>;
    categories: CategoryItem[];
}

export default function Dashboard({
    period = 'this_month',
    periodLabel = 'Bulan Ini',
    metrics,
    accounts,
    recentTransactions,
    expenseByCategory,
    monthlyTrends,
    categories,
}: DashboardProps) {
    const [editingTx, setEditingTx] = useState<TransactionItem | null>(null);
    const [deleteTxTarget, setDeleteTxTarget] =
        useState<TransactionItem | null>(null);
    const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);

    // Interactive UI states
    const [txTab, setTxTab] = useState<'all' | 'income' | 'expense'>('all');
    const [chartTab, setChartTab] = useState<'donut' | 'trend'>('donut');
    const [activeCategoryId, setActiveCategoryId] = useState<number | null>(
        null,
    );
    const [activeTrendIdx, setActiveTrendIdx] = useState<number>(
        Math.max(0, monthlyTrends.length - 1),
    );

    const { isHidden, togglePrivacy, maskAmount } = usePrivacyMode(true);

    const handlePeriodChange = (
        nextPeriod: 'this_month' | 'this_week' | 'last_month',
    ) => {
        router.get(
            dashboard.url({ query: { period: nextPeriod } }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                only: ['period', 'periodLabel', 'metrics', 'expenseByCategory'],
            },
        );
    };

    const confirmDeleteTransaction = () => {
        if (!deleteTxTarget) return;
        router.delete(destroyTransaction.url(deleteTxTarget.id), {
            preserveScroll: true,
            onFinish: () => setDeleteTxTarget(null),
        });
    };

    const filteredRecentTransactions = recentTransactions
        .filter((tx) => {
            if (txTab === 'all') return true;
            return tx.type === txTab;
        })
        .slice(0, 5);

    const activeCategory =
        expenseByCategory.find((c) => c.id === activeCategoryId) ?? null;
    const selectedTrend =
        monthlyTrends[activeTrendIdx] ??
        monthlyTrends[monthlyTrends.length - 1];
    const maxTrendVal = Math.max(
        ...monthlyTrends.map((t) => Math.max(t.income, t.expense)),
        100_000,
    );

    const periodOptions: Array<{
        key: 'this_month' | 'this_week' | 'last_month';
        label: string;
    }> = [
        { key: 'this_month', label: 'Bulan Ini' },
        { key: 'this_week', label: '7 Hari' },
        { key: 'last_month', label: 'Bulan Lalu' },
    ];

    return (
        <AppLayout
            title="Ringkasan Keuangan"
            accounts={accounts}
            categories={categories}
        >
            <Head title="Ringkasan Finansial - Monefy" />

            <QuickTransactionModal
                isOpen={!!editingTx}
                onClose={() => setEditingTx(null)}
                accounts={accounts}
                categories={categories}
                editingTransaction={editingTx}
            />

            <WalletManagerModal
                isOpen={isWalletModalOpen}
                onClose={() => setIsWalletModalOpen(false)}
                accounts={accounts}
            />

            <ConfirmSheet
                isOpen={!!deleteTxTarget}
                onClose={() => setDeleteTxTarget(null)}
                onConfirm={confirmDeleteTransaction}
                title="Hapus Transaksi?"
                description="Transaksi akan dihapus dan saldo kantong terkait akan dikembalikan otomatis."
                confirmLabel="Ya, Hapus"
            />

            {/* Header & Period Switcher */}
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                        Keuangan Pribadi
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Periode: {periodLabel}
                    </p>
                </div>

                <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 shadow-xs dark:border-dark-border dark:bg-dark-card dark:shadow-none">
                    {periodOptions.map((opt) => (
                        <button
                            key={opt.key}
                            type="button"
                            onClick={() => handlePeriodChange(opt.key)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                                period === opt.key
                                    ? 'bg-brand-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* 1. HERO BALANCE CARD (Simple, Singkat, Jelas) */}
            <div className="relative mb-4 overflow-hidden rounded-3xl bg-brand-600 p-5 text-white shadow-sm sm:p-6 dark:border dark:border-brand-500/30 dark:bg-gradient-to-br dark:from-brand-700 dark:to-brand-900">
                <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold tracking-wider text-white/90 uppercase">
                        Total Saldo Bersih
                    </span>
                    <button
                        type="button"
                        onClick={togglePrivacy}
                        aria-label={
                            isHidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'
                        }
                        className="rounded-lg bg-white/15 p-1.5 text-white transition-colors hover:bg-white/25"
                    >
                        {isHidden ? (
                            <EyeOff className="h-4 w-4" />
                        ) : (
                            <Eye className="h-4 w-4" />
                        )}
                    </button>
                </div>

                <div className="mb-4 text-3xl font-black tracking-tight tabular-nums sm:text-4xl">
                    {isHidden ? (
                        'Rp ••••••••'
                    ) : (
                        <NumberCounter value={metrics.netWorth} />
                    )}
                </div>

                {/* Masuk & Keluar Pill Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-white p-3 dark:border dark:border-white/10 dark:bg-dark-card/90">
                        <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            <ArrowUpRight className="h-3.5 w-3.5" />
                            <span>Masuk</span>
                        </div>
                        <div className="truncate text-sm font-extrabold text-slate-900 tabular-nums sm:text-base dark:text-slate-100">
                            {maskAmount(formatRupiah(metrics.incomeThisMonth))}
                        </div>
                    </div>

                    <div className="rounded-2xl bg-white p-3 dark:border dark:border-white/10 dark:bg-dark-card/90">
                        <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                            <ArrowDownRight className="h-3.5 w-3.5" />
                            <span>Keluar</span>
                        </div>
                        <div className="truncate text-sm font-extrabold text-slate-900 tabular-nums sm:text-base dark:text-slate-100">
                            {maskAmount(formatRupiah(metrics.expenseThisMonth))}
                        </div>
                    </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/25 pt-3 text-xs">
                    <span className="text-white/90">
                        Selisih:{' '}
                        <strong className="text-white tabular-nums">
                            {maskAmount(
                                `${metrics.savingsThisMonth >= 0 ? '+' : ''}${formatRupiah(metrics.savingsThisMonth)}`,
                            )}
                        </strong>
                    </span>
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">
                        Tabungan {metrics.savingsRate}%
                    </span>
                </div>
            </div>

            {/* Horizontal Swipeable Wallets Strip */}
            <div className="mb-5">
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                    {accounts.map((acc) => (
                        <button
                            key={acc.id}
                            type="button"
                            onClick={() => setIsWalletModalOpen(true)}
                            className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-2xs transition-all hover:border-brand-300 active:scale-95 dark:border-dark-border dark:bg-dark-card dark:shadow-none dark:hover:border-brand-500/50"
                        >
                            <div
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                                style={{
                                    backgroundColor: `${acc.color}18`,
                                    color: acc.color,
                                }}
                            >
                                <IconHelper name={acc.icon} size={14} />
                            </div>
                            <div className="text-left">
                                <span className="block text-[11px] leading-none font-semibold text-slate-500 dark:text-slate-400">
                                    {acc.name}
                                </span>
                                <span className="mt-0.5 block text-xs font-extrabold text-slate-900 tabular-nums dark:text-slate-100">
                                    {maskAmount(
                                        formatCompactRupiah(
                                            acc.current_balance,
                                        ),
                                    )}
                                </span>
                            </div>
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => setIsWalletModalOpen(true)}
                        className="flex shrink-0 items-center gap-1.5 rounded-2xl border border-brand-200 bg-brand-50 px-3 py-2.5 text-xs font-bold text-brand-700 transition-all hover:bg-brand-100 active:scale-95 dark:border-brand-500/35 dark:bg-brand-500/15 dark:text-brand-300 dark:hover:bg-brand-500/25"
                    >
                        <Settings2 className="h-3.5 w-3.5" />
                        <span>Atur Kantong</span>
                    </button>
                </div>
            </div>

            {/* 2. TRANSAKSI TERBARU (Masuk & Keluar) */}
            <GlassCard className="mb-5 p-4 sm:p-6" hover={false}>
                <div className="mb-3 flex items-center justify-between gap-2">
                    <div>
                        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                            <ArrowLeftRight className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                            <span>Transaksi Terbaru</span>
                        </h2>
                    </div>
                    <Link
                        href={transactionsIndex.url()}
                        className="flex items-center gap-0.5 text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
                    >
                        <span>Semua</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                </div>

                {/* Quick Filter Segmented Tabs */}
                <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-dark-border dark:bg-dark-elevated">
                    {(
                        [
                            { id: 'all', label: 'Semua' },
                            { id: 'income', label: 'Masuk' },
                            { id: 'expense', label: 'Keluar' },
                        ] as const
                    ).map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setTxTab(tab.id)}
                            className={`rounded-lg py-1.5 text-xs font-bold transition-all ${
                                txTab === tab.id
                                    ? 'bg-white text-slate-900 shadow-xs dark:bg-dark-card dark:text-slate-100'
                                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {filteredRecentTransactions.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 dark:text-slate-500">
                        <Wallet className="mx-auto mb-2 h-9 w-9 opacity-30" />
                        <p className="text-xs">
                            Belum ada transaksi di kategori ini.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100 dark:divide-dark-border">
                        {filteredRecentTransactions.map((tx) => {
                            const isIncome = tx.type === 'income';
                            const isTransfer = tx.type === 'transfer';
                            const destName =
                                tx.toAccount?.name || tx.to_account?.name;

                            return (
                                <div
                                    key={tx.id}
                                    className="flex items-center justify-between gap-2.5 py-3"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setEditingTx(tx)}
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
                                                    name={tx.category.icon}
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
                                            <p className="truncate text-xs font-bold text-slate-900 sm:text-sm dark:text-slate-100">
                                                {tx.notes ||
                                                    (isTransfer
                                                        ? 'Transfer Kantong'
                                                        : tx.category?.name ||
                                                          'Transaksi')}
                                            </p>
                                            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                                                {formatDateGroupLabel(
                                                    tx.transaction_date,
                                                )}{' '}
                                                &bull;{' '}
                                                {isTransfer
                                                    ? `${tx.account?.name} → ${destName}`
                                                    : tx.account?.name}
                                            </p>
                                        </div>
                                    </button>

                                    <div className="flex shrink-0 items-center gap-1">
                                        <span
                                            className={`text-xs font-black tabular-nums sm:text-sm ${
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
                                            onClick={() => setEditingTx(tx)}
                                            aria-label="Edit transaksi"
                                            className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600 sm:inline-flex dark:text-slate-500 dark:hover:bg-brand-500/15 dark:hover:text-brand-400"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setDeleteTxTarget(tx)
                                            }
                                            aria-label="Hapus transaksi"
                                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </GlassCard>

            {/* Interactive Tabbed Analytics (Touch-Friendly!) */}
            <GlassCard className="mb-5 p-4 sm:p-6" hover={false}>
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2">
                        <PieChart className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                        <h2 className="text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                            Analisis Visual
                        </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 sm:w-64 dark:border-dark-border dark:bg-dark-elevated">
                        <button
                            type="button"
                            onClick={() => setChartTab('donut')}
                            className={`rounded-lg py-1.5 text-xs font-bold transition-all ${
                                chartTab === 'donut'
                                    ? 'bg-white text-slate-900 shadow-xs dark:bg-dark-card dark:text-slate-100'
                                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                        >
                            Per Kategori
                        </button>
                        <button
                            type="button"
                            onClick={() => setChartTab('trend')}
                            className={`rounded-lg py-1.5 text-xs font-bold transition-all ${
                                chartTab === 'trend'
                                    ? 'bg-white text-slate-900 shadow-xs dark:bg-dark-card dark:text-slate-100'
                                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                        >
                            Tren 6 Bulan
                        </button>
                    </div>
                </div>

                {chartTab === 'donut' ? (
                    expenseByCategory.length === 0 ? (
                        <div className="py-8 text-center text-slate-400 dark:text-slate-500">
                            <PieChart className="mx-auto mb-2 h-9 w-9 opacity-30" />
                            <p className="text-xs">
                                Belum ada pengeluaran pada periode ini.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
                            <div className="flex flex-col items-center md:col-span-5">
                                <div className="relative flex h-44 w-44 items-center justify-center">
                                    <svg
                                        viewBox="0 0 100 100"
                                        className="h-full w-full -rotate-90"
                                    >
                                        {(() => {
                                            let accumulatedPercent = 0;
                                            return expenseByCategory.map(
                                                (cat) => {
                                                    const strokeDasharray = `${cat.percentage} ${100 - cat.percentage}`;
                                                    const strokeDashoffset =
                                                        -accumulatedPercent;
                                                    accumulatedPercent +=
                                                        cat.percentage;
                                                    const isActive =
                                                        activeCategoryId ===
                                                        cat.id;

                                                    return (
                                                        <circle
                                                            key={cat.id}
                                                            cx="50"
                                                            cy="50"
                                                            r="40"
                                                            fill="transparent"
                                                            stroke={cat.color}
                                                            strokeWidth={
                                                                isActive
                                                                    ? '19'
                                                                    : '15'
                                                            }
                                                            strokeDasharray={
                                                                strokeDasharray
                                                            }
                                                            strokeDashoffset={
                                                                strokeDashoffset
                                                            }
                                                            pathLength="100"
                                                            onClick={() =>
                                                                setActiveCategoryId(
                                                                    isActive
                                                                        ? null
                                                                        : cat.id,
                                                                )
                                                            }
                                                            className="cursor-pointer transition-all duration-200"
                                                            style={{
                                                                opacity:
                                                                    activeCategoryId &&
                                                                    !isActive
                                                                        ? 0.35
                                                                        : 1,
                                                            }}
                                                        />
                                                    );
                                                },
                                            );
                                        })()}
                                    </svg>
                                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                                        <span className="max-w-full truncate text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                            {activeCategory
                                                ? activeCategory.name
                                                : 'Total Keluar'}
                                        </span>
                                        <span className="mt-0.5 text-xs font-extrabold text-slate-900 tabular-nums dark:text-slate-100">
                                            {maskAmount(
                                                formatCompactRupiah(
                                                    activeCategory
                                                        ? activeCategory.total
                                                        : metrics.expenseThisMonth,
                                                ),
                                            )}
                                        </span>
                                        {activeCategory && (
                                            <span className="text-[10px] font-bold text-brand-600 dark:text-brand-400">
                                                {activeCategory.percentage}%
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                                    Ketuk warna atau daftar untuk detail
                                </p>
                            </div>

                            <div className="max-h-56 space-y-2 overflow-y-auto pr-1 md:col-span-7">
                                {expenseByCategory.map((cat) => {
                                    const isActive =
                                        activeCategoryId === cat.id;
                                    return (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() =>
                                                setActiveCategoryId(
                                                    isActive ? null : cat.id,
                                                )
                                            }
                                            className={`flex w-full items-center justify-between rounded-xl border p-2.5 text-left text-xs transition-all ${
                                                isActive
                                                    ? 'border-brand-300 bg-brand-50 ring-1 ring-brand-300 dark:border-brand-500/60 dark:bg-brand-500/15 dark:ring-brand-500/40'
                                                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-dark-border dark:bg-dark-elevated/60 dark:hover:bg-dark-elevated'
                                            }`}
                                        >
                                            <div className="flex min-w-0 items-center gap-2">
                                                <div
                                                    className="h-3 w-3 shrink-0 rounded-full"
                                                    style={{
                                                        backgroundColor:
                                                            cat.color,
                                                    }}
                                                />
                                                <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                                                    {cat.name}
                                                </span>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-2.5">
                                                <span className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                                    {maskAmount(
                                                        formatRupiah(cat.total),
                                                    )}
                                                </span>
                                                <span className="w-10 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                                    {cat.percentage}%
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )
                ) : (
                    <div>
                        {/* Touch-Friendly Selected Month Readout */}
                        {selectedTrend && (
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-dark-border dark:bg-dark-elevated/60">
                                <span className="font-bold text-slate-900 dark:text-slate-100">
                                    {selectedTrend.fullMonth ||
                                        selectedTrend.month}
                                </span>
                                <div className="flex items-center gap-3 tabular-nums">
                                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                        +
                                        {maskAmount(
                                            formatCompactRupiah(
                                                selectedTrend.income,
                                            ),
                                        )}
                                    </span>
                                    <span className="font-bold text-rose-700 dark:text-rose-400">
                                        -
                                        {maskAmount(
                                            formatCompactRupiah(
                                                selectedTrend.expense,
                                            ),
                                        )}
                                    </span>
                                </div>
                            </div>
                        )}

                        <div className="grid h-44 grid-cols-6 items-end gap-2 border-b border-slate-200 px-1 pb-2 sm:gap-4 dark:border-dark-border">
                            {monthlyTrends.map((trend, i) => {
                                const incomeHeight = Math.max(
                                    6,
                                    (trend.income / maxTrendVal) * 100,
                                );
                                const expenseHeight = Math.max(
                                    6,
                                    (trend.expense / maxTrendVal) * 100,
                                );
                                const isSelected = activeTrendIdx === i;

                                return (
                                    <button
                                        key={i}
                                        type="button"
                                        onClick={() => setActiveTrendIdx(i)}
                                        className={`flex h-full flex-col items-center justify-end gap-1.5 rounded-xl p-1 transition-colors ${
                                            isSelected
                                                ? 'bg-brand-50/70 dark:bg-brand-500/15'
                                                : 'hover:bg-slate-50 dark:hover:bg-dark-elevated/60'
                                        }`}
                                    >
                                        <div className="flex h-full w-full items-end justify-center gap-1">
                                            <div
                                                style={{
                                                    height: `${incomeHeight}%`,
                                                }}
                                                className={`w-3 rounded-t transition-all duration-300 sm:w-4 ${
                                                    isSelected
                                                        ? 'bg-emerald-600 dark:bg-emerald-400'
                                                        : 'bg-emerald-500/75 dark:bg-emerald-500/55'
                                                }`}
                                            />
                                            <div
                                                style={{
                                                    height: `${expenseHeight}%`,
                                                }}
                                                className={`w-3 rounded-t transition-all duration-300 sm:w-4 ${
                                                    isSelected
                                                        ? 'bg-rose-600 dark:bg-rose-400'
                                                        : 'bg-rose-500/75 dark:bg-rose-500/55'
                                                }`}
                                            />
                                        </div>
                                        <span
                                            className={`text-[11px] font-bold ${
                                                isSelected
                                                    ? 'text-brand-700 dark:text-brand-400'
                                                    : 'text-slate-500 dark:text-slate-400'
                                            }`}
                                        >
                                            {trend.month}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="mt-2 text-center text-[11px] text-slate-400 dark:text-slate-500">
                            Ketuk kolom bulan untuk melihat detail nominal
                        </p>
                    </div>
                )}
            </GlassCard>
        </AppLayout>
    );
}
