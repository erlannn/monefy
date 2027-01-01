import React, { useEffect, useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import {
    Plus,
    Trash2,
    PieChart,
    Check,
    Pencil,
    Tag,
    Wallet,
} from 'lucide-react';
import {
    index as budgetsIndex,
    store as storeBudget,
    destroy as destroyBudget,
} from '@/actions/App/Http/Controllers/BudgetController';
import { store as storeCategory } from '@/actions/App/Http/Controllers/CategoryController';
import AppLayout from '@/layouts/AppLayout';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconHelper } from '@/components/ui/IconHelper';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { RupiahInput } from '@/components/ui/RupiahInput';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { formatRupiah, formatCompactRupiah } from '@/lib/formatters';
import type { BudgetItem, CategoryItem } from '@/types/finance';

interface BudgetsIndexProps {
    budgets: BudgetItem[];
    categories: CategoryItem[];
    currentPeriod: string;
    totalWalletBalance?: number;
}

export default function BudgetsIndex({
    budgets,
    categories,
    currentPeriod,
    totalWalletBalance = 0,
}: BudgetsIndexProps) {
    const [isSetModalOpen, setIsSetModalOpen] = useState(false);
    const [isQuickCategoryOpen, setIsQuickCategoryOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<BudgetItem | null>(null);

    const { maskAmount } = usePrivacyMode();

    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            category_id: (categories[0]?.id || '') as string | number,
            monthly_limit: '' as string | number,
            period: currentPeriod,
        });

    const {
        data: catData,
        setData: setCatData,
        post: postCat,
        processing: catProcessing,
        errors: catErrors,
        reset: resetCat,
    } = useForm({
        name: '',
        type: 'expense',
        color: '#f97316',
        icon: 'Wrench',
    });

    useEffect(() => {
        setData('period', currentPeriod);
    }, [currentPeriod]);

    const openCreateModal = () => {
        clearErrors();
        setIsQuickCategoryOpen(false);
        setData({
            category_id: categories[0]?.id || '',
            monthly_limit: '',
            period: currentPeriod,
        });
        setIsSetModalOpen(true);
    };

    const openEditBudget = (b: BudgetItem) => {
        clearErrors();
        setIsQuickCategoryOpen(false);
        setData({
            category_id: b.category_id,
            monthly_limit: Math.round(b.monthly_limit),
            period: currentPeriod,
        });
        setIsSetModalOpen(true);
    };

    const handleSaveBudget = (e: React.FormEvent) => {
        e.preventDefault();
        post(storeBudget.url(), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setIsSetModalOpen(false);
            },
        });
    };

    const handleCreateQuickCategory = (e: React.FormEvent) => {
        e.preventDefault();
        postCat(storeCategory.url(), {
            preserveScroll: true,
            onSuccess: () => {
                resetCat();
                setIsQuickCategoryOpen(false);
            },
        });
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        router.delete(destroyBudget.url(deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        });
    };

    const totalBudget = budgets.reduce((acc, b) => acc + b.monthly_limit, 0);
    const totalSpent = budgets.reduce((acc, b) => acc + b.spent, 0);
    const overallPercentage =
        totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
    const unallocatedWallet = totalWalletBalance - totalBudget;

    return (
        <AppLayout title="Pembagian Anggaran">
            <Head title="Pembagian Anggaran - Monefy" />

            <ConfirmSheet
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="Hapus Alokasi Anggaran?"
                description={`Hapus batas kuota untuk kategori "${deleteTarget?.category?.name || 'ini'}"?`}
                confirmLabel="Ya, Hapus"
            />

            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                        Pembagian Anggaran
                    </h1>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Bagi pos dana per kebutuhan (misal: 1 Jt Motor, 3 Jt Hal
                        Lain)
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <input
                        type="month"
                        value={currentPeriod}
                        onChange={(e) =>
                            router.get(
                                budgetsIndex.url({
                                    query: { period: e.target.value },
                                }),
                            )
                        }
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-card dark:text-slate-100 dark:focus:border-brand-500"
                    />
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-brand-700"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Bagi Pos</span>
                    </button>
                </div>
            </div>

            {/* Wallet Allocation Hint Banner */}
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-3.5 text-xs dark:border-brand-500/30 dark:bg-brand-500/10">
                <div className="flex min-w-0 items-center gap-2.5">
                    <div className="shrink-0 rounded-xl bg-brand-600 p-2 text-white">
                        <Wallet className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <span className="block font-bold text-brand-950 dark:text-brand-200">
                            Saldo Dompet vs Alokasi Bulan Ini
                        </span>
                        <span className="block truncate text-brand-800/80 dark:text-brand-300/80">
                            Total Saldo{' '}
                            {maskAmount(
                                formatCompactRupiah(totalWalletBalance),
                            )}{' '}
                            &bull;{' '}
                            {unallocatedWallet >= 0
                                ? `Sisa bebas ${maskAmount(formatCompactRupiah(unallocatedWallet))}`
                                : `Melebihi saldo ${maskAmount(formatCompactRupiah(Math.abs(unallocatedWallet)))}`}
                        </span>
                    </div>
                </div>
            </div>

            <GlassCard
                className="mb-5 border-brand-200 p-4 sm:p-6 dark:border-brand-500/30"
                hover={false}
            >
                <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-6">
                    <div>
                        <span className="block text-[11px] font-bold text-slate-500 uppercase dark:text-slate-400">
                            Total Dialokasikan
                        </span>
                        <div className="mt-0.5 text-lg font-black text-slate-900 tabular-nums sm:text-2xl dark:text-slate-100">
                            {maskAmount(formatRupiah(totalBudget))}
                        </div>
                    </div>
                    <div>
                        <span className="block text-[11px] font-bold text-slate-500 uppercase dark:text-slate-400">
                            Sudah Terpakai
                        </span>
                        <div className="mt-0.5 text-lg font-black text-rose-600 tabular-nums sm:text-2xl dark:text-rose-400">
                            {maskAmount(formatRupiah(totalSpent))}
                        </div>
                    </div>
                    <div className="col-span-2 border-t border-slate-100 pt-2 sm:col-span-1 sm:border-t-0 sm:pt-0 dark:border-dark-border">
                        <span className="block text-[11px] font-bold text-slate-500 uppercase dark:text-slate-400">
                            Sisa Kuota
                        </span>
                        <div className="mt-0.5 text-base font-black text-emerald-600 tabular-nums sm:text-2xl dark:text-emerald-400">
                            {maskAmount(
                                formatRupiah(
                                    Math.max(0, totalBudget - totalSpent),
                                ),
                            )}
                        </div>
                    </div>
                </div>

                <div className="space-y-1.5 border-t border-slate-100 pt-3 dark:border-dark-border">
                    <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-700 dark:text-slate-300">
                            Persentase Terpakai
                        </span>
                        <span
                            className={
                                overallPercentage >= 100
                                    ? 'text-rose-600 tabular-nums dark:text-rose-400'
                                    : 'text-brand-600 tabular-nums dark:text-brand-400'
                            }
                        >
                            {overallPercentage}%
                        </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-dark-elevated">
                        <div
                            style={{
                                width: `${Math.min(100, overallPercentage)}%`,
                            }}
                            className={`h-full rounded-full ${
                                overallPercentage >= 100
                                    ? 'bg-rose-600 dark:bg-rose-500'
                                    : overallPercentage >= 80
                                      ? 'bg-amber-500'
                                      : 'bg-brand-600 dark:bg-brand-500'
                            }`}
                        />
                    </div>
                </div>
            </GlassCard>

            {budgets.length === 0 ? (
                <GlassCard
                    className="space-y-2 py-12 text-center text-slate-500 dark:text-slate-400"
                    hover={false}
                >
                    <PieChart className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        Belum ada pembagian anggaran bulan ini.
                    </p>
                    <p className="mx-auto max-w-sm text-xs text-slate-500 dark:text-slate-400">
                        Contoh: Pasang pos &ldquo;Servis &amp; Motor&rdquo; Rp
                        1.000.000 dan pos kebutuhan lain Rp 3.000.000 untuk
                        memantau pengeluaran.
                    </p>
                </GlassCard>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {budgets.map((b) => {
                        const isOver = b.percentage >= 100;
                        const isWarning = b.percentage >= 80 && !isOver;

                        return (
                            <GlassCard
                                key={b.id}
                                className="flex flex-col justify-between p-4 sm:p-5"
                                hover={false}
                            >
                                <div>
                                    <div className="mb-3 flex items-center justify-between">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div
                                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                                                style={{
                                                    backgroundColor: `${b.category?.color || '#2596be'}18`,
                                                    color:
                                                        b.category?.color ||
                                                        '#2596be',
                                                }}
                                            >
                                                <IconHelper
                                                    name={b.category?.icon}
                                                    size={18}
                                                />
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                                    {b.category?.name}
                                                </h3>
                                                <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                                    Alokasi:{' '}
                                                    {maskAmount(
                                                        formatRupiah(
                                                            b.monthly_limit,
                                                        ),
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-1">
                                            <span
                                                className={`mr-1 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                                                    isOver
                                                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
                                                        : isWarning
                                                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400'
                                                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                                                }`}
                                            >
                                                {b.percentage}%
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openEditBudget(b)
                                                }
                                                aria-label="Edit anggaran"
                                                className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600 dark:text-slate-500 dark:hover:bg-brand-500/15 dark:hover:text-brand-400"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDeleteTarget(b)
                                                }
                                                aria-label="Hapus anggaran"
                                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="my-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-dark-elevated">
                                        <div
                                            style={{
                                                width: `${Math.min(100, b.percentage)}%`,
                                            }}
                                            className={`h-full rounded-full ${
                                                isOver
                                                    ? 'bg-rose-600 dark:bg-rose-500'
                                                    : isWarning
                                                      ? 'bg-amber-500'
                                                      : 'bg-emerald-600 dark:bg-emerald-500'
                                            }`}
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs tabular-nums dark:border-dark-border">
                                    <div>
                                        <span className="block text-slate-400 dark:text-slate-500">
                                            Terpakai
                                        </span>
                                        <span className="font-bold text-slate-800 dark:text-slate-100">
                                            {maskAmount(formatRupiah(b.spent))}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="block text-slate-400 dark:text-slate-500">
                                            {isOver
                                                ? 'Melebihi Batas'
                                                : 'Sisa Alokasi'}
                                        </span>
                                        <span
                                            className={`font-black ${
                                                isOver
                                                    ? 'text-rose-600 dark:text-rose-400'
                                                    : 'text-emerald-600 dark:text-emerald-400'
                                            }`}
                                        >
                                            {maskAmount(
                                                formatRupiah(
                                                    isOver
                                                        ? b.spent -
                                                              b.monthly_limit
                                                        : b.remaining,
                                                ),
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </GlassCard>
                        );
                    })}
                </div>
            )}

            <BottomSheetModal
                isOpen={isSetModalOpen}
                onClose={() => setIsSetModalOpen(false)}
                title="Atur Pos Anggaran"
                subtitle={`Periode ${currentPeriod}`}
                icon={<PieChart className="h-5 w-5" />}
                maxWidthClass="sm:max-w-md"
            >
                <div className="space-y-4 p-5 sm:p-6">
                    <form onSubmit={handleSaveBudget} className="space-y-4">
                        <div>
                            <div className="mb-1.5 flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Pos / Kategori Pengeluaran
                                </label>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setIsQuickCategoryOpen(
                                            !isQuickCategoryOpen,
                                        )
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
                                >
                                    <Tag className="h-3 w-3" />
                                    <span>
                                        {isQuickCategoryOpen
                                            ? 'Tutup Form Kategori'
                                            : '+ Kategori Baru'}
                                    </span>
                                </button>
                            </div>
                            <select
                                value={data.category_id}
                                onChange={(e) =>
                                    setData('category_id', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                            >
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            {errors.category_id && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {errors.category_id}
                                </p>
                            )}
                        </div>

                        <RupiahInput
                            label="Nominal Alokasi (Rp / Bulan)"
                            required
                            value={data.monthly_limit}
                            onChange={(val) => setData('monthly_limit', val)}
                            presets={[
                                {
                                    label: '500 Rb',
                                    amount: 500_000,
                                    mode: 'set',
                                },
                                {
                                    label: '1 Jt',
                                    amount: 1_000_000,
                                    mode: 'set',
                                },
                                {
                                    label: '3 Jt',
                                    amount: 3_000_000,
                                    mode: 'set',
                                },
                            ]}
                            error={errors.monthly_limit}
                        />

                        <button
                            type="submit"
                            disabled={processing}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.99]"
                        >
                            <Check className="h-4 w-4" />
                            <span>
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Pos Anggaran'}
                            </span>
                        </button>
                    </form>

                    {/* Quick Inline Category Creator */}
                    {isQuickCategoryOpen && (
                        <form
                            onSubmit={handleCreateQuickCategory}
                            className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-dark-border dark:bg-dark-elevated/60"
                        >
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                Tambah Kategori Baru (misal: Servis Motor /
                                Kebutuhan Lain)
                            </p>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    required
                                    placeholder="Nama kategori..."
                                    value={catData.name}
                                    onChange={(e) =>
                                        setCatData('name', e.target.value)
                                    }
                                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-card dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-brand-500"
                                />
                                <button
                                    type="submit"
                                    disabled={catProcessing}
                                    className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white dark:bg-brand-600 dark:hover:bg-brand-700"
                                >
                                    {catProcessing ? '...' : 'Tambah'}
                                </button>
                            </div>
                            {catErrors.name && (
                                <p className="text-xs text-rose-600 dark:text-rose-400">
                                    {catErrors.name}
                                </p>
                            )}
                        </form>
                    )}
                </div>
            </BottomSheetModal>
        </AppLayout>
    );
}
