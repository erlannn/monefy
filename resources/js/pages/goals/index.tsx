import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import {
    Plus,
    Trash2,
    Calendar,
    PiggyBank,
    CheckCircle2,
    Check,
    Pencil,
    Sparkles,
} from 'lucide-react';
import {
    store as storeGoal,
    update as updateGoal,
    destroy as destroyGoal,
} from '@/actions/App/Http/Controllers/SavingGoalController';
import AppLayout from '@/layouts/AppLayout';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconHelper } from '@/components/ui/IconHelper';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { RupiahInput } from '@/components/ui/RupiahInput';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { DepositGoalModal } from '@/components/modals/DepositGoalModal';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { formatRupiah, formatCompactRupiah } from '@/lib/formatters';
import type { AccountItem, SavingGoalItem } from '@/types/finance';

interface GoalsIndexProps {
    goals: SavingGoalItem[];
    accounts?: AccountItem[];
    totalTarget: number;
    totalSaved: number;
}

const ICON_OPTIONS = [
    'Target',
    'ShieldCheck',
    'Plane',
    'Laptop',
    'Car',
    'Smartphone',
    'Gift',
    'Home',
];
const COLOR_OPTIONS = [
    '#2596be',
    '#059669',
    '#d97706',
    '#dc2626',
    '#0284c7',
    '#7c3aed',
];

export default function GoalsIndex({
    goals,
    accounts = [],
    totalTarget,
    totalSaved,
}: GoalsIndexProps) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingGoal, setEditingGoal] = useState<SavingGoalItem | null>(null);
    const [selectedGoal, setSelectedGoal] = useState<SavingGoalItem | null>(
        null,
    );
    const [deleteTarget, setDeleteTarget] = useState<SavingGoalItem | null>(
        null,
    );

    const { maskAmount } = usePrivacyMode();

    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm({
            name: '',
            target_amount: '' as string | number,
            current_amount: '' as string | number,
            target_date: '',
            icon: 'Target',
            color: '#2596be',
        });

    const openCreateModal = () => {
        setEditingGoal(null);
        clearErrors();
        setData({
            name: '',
            target_amount: '',
            current_amount: '',
            target_date: '',
            icon: 'Target',
            color: '#2596be',
        });
        setIsFormOpen(true);
    };

    const openEditModal = (goal: SavingGoalItem) => {
        setEditingGoal(goal);
        clearErrors();
        setData({
            name: goal.name,
            target_amount: Math.round(goal.target_amount),
            current_amount: Math.round(goal.current_amount),
            target_date: goal.target_date || '',
            icon: goal.icon,
            color: goal.color,
        });
        setIsFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setEditingGoal(null);
                setIsFormOpen(false);
            },
        };

        if (editingGoal) {
            put(updateGoal.url(editingGoal.id), opts);
        } else {
            post(storeGoal.url(), opts);
        }
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        router.delete(destroyGoal.url(deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        });
    };

    const overallPct =
        totalTarget > 0
            ? Math.min(100, Math.round((totalSaved / totalTarget) * 100))
            : 0;

    return (
        <AppLayout title="Target Impian" accounts={accounts}>
            <Head title="Target Impian & Tabungan - Monefy" />

            <DepositGoalModal
                isOpen={!!selectedGoal}
                onClose={() => setSelectedGoal(null)}
                goal={selectedGoal}
                accounts={accounts}
            />

            <ConfirmSheet
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="Hapus Target Impian?"
                description={`Yakin ingin menghapus target "${deleteTarget?.name}"?`}
                confirmLabel="Ya, Hapus"
            />

            {/* Header */}
            <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                        Target Impian
                    </h1>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Wujudkan dana darurat, barang impian & rencana masa
                        depan
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-95 sm:px-4"
                >
                    <Plus className="h-4 w-4" />
                    <span>Target Baru</span>
                </button>
            </div>

            {/* Overall Progress Summary */}
            <GlassCard
                className="mb-5 border-brand-200 p-4 sm:p-6 dark:border-brand-500/30"
                hover={false}
            >
                <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-6">
                    <div>
                        <span className="block text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                            Terkumpul
                        </span>
                        <div className="mt-0.5 truncate text-lg font-black text-brand-600 tabular-nums sm:text-2xl dark:text-brand-400">
                            {maskAmount(formatRupiah(totalSaved))}
                        </div>
                    </div>
                    <div>
                        <span className="block text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                            Total Target
                        </span>
                        <div className="mt-0.5 truncate text-lg font-black text-slate-900 tabular-nums sm:text-2xl dark:text-slate-100">
                            {maskAmount(formatRupiah(totalTarget))}
                        </div>
                    </div>
                    <div className="col-span-2 border-t border-slate-100 pt-2 sm:col-span-1 sm:border-t-0 sm:pt-0 dark:border-dark-border">
                        <span className="block text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                            Kekurangan
                        </span>
                        <div className="mt-0.5 text-base font-black text-slate-700 tabular-nums sm:text-2xl dark:text-slate-200">
                            {maskAmount(
                                formatRupiah(
                                    Math.max(0, totalTarget - totalSaved),
                                ),
                            )}
                        </div>
                    </div>
                </div>

                <div className="space-y-1.5 border-t border-slate-100 pt-3 dark:border-dark-border">
                    <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-700 dark:text-slate-300">
                            Capaian Keseluruhan
                        </span>
                        <span className="text-brand-600 tabular-nums dark:text-brand-400">
                            {overallPct}%
                        </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-dark-elevated">
                        <div
                            style={{ width: `${overallPct}%` }}
                            className="h-full rounded-full bg-brand-600 transition-all duration-500 dark:bg-brand-500"
                        />
                    </div>
                </div>
            </GlassCard>

            {/* Empty State */}
            {goals.length === 0 ? (
                <GlassCard
                    className="py-14 text-center text-slate-500 dark:text-slate-400"
                    hover={false}
                >
                    <PiggyBank className="mx-auto mb-3 h-11 w-11 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        Belum ada target impian.
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Mulai buat target pertamamu agar tabungan lebih terarah!
                    </p>
                </GlassCard>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {goals.map((goal) => {
                        const isAchieved = goal.status === 'achieved';
                        const remaining = Math.max(
                            0,
                            goal.target_amount - goal.current_amount,
                        );

                        return (
                            <div
                                key={goal.id}
                                className={`flex flex-col justify-between rounded-2xl border p-4 transition-all sm:p-5 ${
                                    isAchieved
                                        ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                                        : 'border-slate-200 bg-white shadow-2xs dark:border-dark-border dark:bg-dark-card dark:shadow-none'
                                }`}
                            >
                                <div>
                                    <div className="mb-3 flex items-center justify-between">
                                        <div
                                            className="flex h-11 w-11 items-center justify-center rounded-xl shadow-2xs"
                                            style={{
                                                backgroundColor: `${goal.color}18`,
                                                color: goal.color,
                                            }}
                                        >
                                            <IconHelper
                                                name={goal.icon}
                                                size={20}
                                            />
                                        </div>

                                        <div className="flex items-center gap-1">
                                            {isAchieved && (
                                                <span className="mr-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    Tercapai
                                                </span>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openEditModal(goal)
                                                }
                                                aria-label={`Edit ${goal.name}`}
                                                className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-600 dark:text-slate-500 dark:hover:bg-brand-500/15 dark:hover:text-brand-400"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDeleteTarget(goal)
                                                }
                                                aria-label={`Hapus ${goal.name}`}
                                                className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>

                                    <h3 className="truncate text-base font-extrabold text-slate-900 dark:text-slate-100">
                                        {goal.name}
                                    </h3>

                                    {goal.target_date_formatted && (
                                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                            <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                                            <span>
                                                Target:{' '}
                                                {goal.target_date_formatted}
                                            </span>
                                        </div>
                                    )}

                                    <div className="my-3.5 space-y-1.5">
                                        <div className="flex justify-between text-xs font-semibold">
                                            <span className="text-slate-500 tabular-nums dark:text-slate-400">
                                                {maskAmount(
                                                    formatCompactRupiah(
                                                        goal.current_amount,
                                                    ),
                                                )}{' '}
                                                /{' '}
                                                {maskAmount(
                                                    formatCompactRupiah(
                                                        goal.target_amount,
                                                    ),
                                                )}
                                            </span>
                                            <span
                                                className={`font-extrabold tabular-nums ${
                                                    isAchieved
                                                        ? 'text-emerald-700 dark:text-emerald-400'
                                                        : 'text-brand-600 dark:text-brand-400'
                                                }`}
                                            >
                                                {goal.percentage}%
                                            </span>
                                        </div>
                                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-dark-elevated">
                                            <div
                                                style={{
                                                    width: `${Math.min(100, goal.percentage)}%`,
                                                    backgroundColor: isAchieved
                                                        ? '#10b981'
                                                        : goal.color,
                                                }}
                                                className="h-full rounded-full transition-all duration-500"
                                            />
                                        </div>
                                    </div>

                                    {!isAchieved &&
                                        goal.monthly_recommended && (
                                            <div className="mb-3 flex items-center gap-2 rounded-xl border border-brand-100 bg-brand-50/70 px-3 py-2 text-[11px] text-brand-800 dark:border-brand-500/25 dark:bg-brand-500/10 dark:text-brand-300">
                                                <Sparkles className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" />
                                                <span>
                                                    Saran nabung:{' '}
                                                    <strong className="tabular-nums">
                                                        {maskAmount(
                                                            formatRupiah(
                                                                goal.monthly_recommended,
                                                            ),
                                                        )}
                                                        /bln
                                                    </strong>
                                                </span>
                                            </div>
                                        )}
                                </div>

                                <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-dark-border">
                                    <div className="min-w-0">
                                        <span className="block text-[10px] font-bold text-slate-400 uppercase dark:text-slate-500">
                                            {isAchieved
                                                ? 'Total Terkumpul'
                                                : 'Sisa Kurang'}
                                        </span>
                                        <span className="block truncate text-sm font-black text-slate-900 tabular-nums dark:text-slate-100">
                                            {maskAmount(
                                                formatRupiah(
                                                    isAchieved
                                                        ? goal.current_amount
                                                        : remaining,
                                                ),
                                            )}
                                        </span>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setSelectedGoal(goal)}
                                        className="shrink-0 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-95"
                                    >
                                        {isAchieved
                                            ? 'Kelola Dana'
                                            : 'Setor Dana'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add / Edit Goal Bottom Sheet */}
            <BottomSheetModal
                isOpen={isFormOpen}
                onClose={() => {
                    setIsFormOpen(false);
                    setEditingGoal(null);
                }}
                title={
                    editingGoal
                        ? 'Edit Target Impian'
                        : 'Buat Target Impian Baru'
                }
                subtitle="Tentukan target nominal dan tenggat waktu"
                icon={<PiggyBank className="h-5 w-5" />}
                maxWidthClass="sm:max-w-md"
            >
                <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Nama Target Impian
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="Misal: Dana Darurat, Liburan Jepang"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-brand-500"
                        />
                        {errors.name && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    <RupiahInput
                        label="Target Nominal (Rp)"
                        required
                        value={data.target_amount}
                        onChange={(val) => setData('target_amount', val)}
                        error={errors.target_amount}
                    />

                    <RupiahInput
                        label={
                            editingGoal
                                ? 'Dana Terkumpul Saat Ini (Rp)'
                                : 'Setoran Awal (Rp)'
                        }
                        value={data.current_amount}
                        onChange={(val) =>
                            setData('current_amount', val || '0')
                        }
                        error={errors.current_amount}
                    />

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Target Waktu (Opsional)
                        </label>
                        <input
                            type="date"
                            value={data.target_date}
                            onChange={(e) =>
                                setData('target_date', e.target.value)
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Ikon Impian
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {ICON_OPTIONS.map((ic) => (
                                <button
                                    key={ic}
                                    type="button"
                                    onClick={() => setData('icon', ic)}
                                    className={`rounded-xl border p-2.5 transition-all ${
                                        data.icon === ic
                                            ? 'border-brand-600 bg-brand-50 text-brand-700 ring-1 ring-brand-600 dark:border-brand-500 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500'
                                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-300 dark:hover:bg-dark-hover'
                                    }`}
                                >
                                    <IconHelper name={ic} size={18} />
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Warna Tema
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
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.99]"
                    >
                        <Check className="h-4 w-4" />
                        <span>
                            {processing
                                ? 'Menyimpan...'
                                : editingGoal
                                  ? 'Simpan Perubahan'
                                  : 'Simpan Target Impian'}
                        </span>
                    </button>
                </form>
            </BottomSheetModal>
        </AppLayout>
    );
}
