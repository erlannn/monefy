import React, { useEffect, useRef, useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import {
    Wrench,
    Plus,
    Trash2,
    Calendar,
    Pencil,
    Search,
    X,
    Check,
    CheckCircle2,
    Droplets,
    Gauge,
    Wallet,
    AlertCircle,
    PiggyBank,
} from 'lucide-react';
import {
    index as motorIndex,
    store as storeMotor,
    update as updateMotor,
    fund as fundMotor,
    complete as completeMotor,
    destroy as destroyMotor,
} from '@/actions/App/Http/Controllers/MotorItemController';
import AppLayout from '@/layouts/AppLayout';
import { GlassCard } from '@/components/ui/GlassCard';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { RupiahInput, type RupiahPreset } from '@/components/ui/RupiahInput';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import {
    formatRupiah,
    formatCompactRupiah,
    getTodayLocalISO,
} from '@/lib/formatters';
import type {
    AccountItem,
    CategoryItem,
    MotorItemData,
    MotorLastOilChange,
} from '@/types/finance';

interface MotorIndexProps {
    items: MotorItemData[];
    accounts: AccountItem[];
    expenseCategories: CategoryItem[];
    summary: {
        plannedCount: number;
        plannedEstimatedTotal: number;
        plannedSavedTotal: number;
        plannedRemainingTotal: number;
        doneCount: number;
        doneSpentThisMonth: number;
        doneSpentTotal: number;
        lastOilChange?: MotorLastOilChange | null;
    };
    filters: {
        status?: string;
        category_tag?: string;
        search?: string;
    };
}

const TAG_OPTIONS = [
    {
        value: 'oli',
        label: 'Ganti Oli',
        color: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    },
    {
        value: 'service',
        label: 'Servis',
        color: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
    },
    {
        value: 'body',
        label: 'Jok / Body',
        color: 'bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-300',
    },
    {
        value: 'ban',
        label: 'Ban / Kaki',
        color: 'bg-slate-200 text-slate-800 dark:bg-dark-elevated dark:text-slate-200',
    },
    {
        value: 'pajak',
        label: 'Pajak / STNK',
        color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
    {
        value: 'lainnya',
        label: 'Lainnya',
        color: 'bg-slate-100 text-slate-700 dark:bg-dark-elevated dark:text-slate-300',
    },
] as const;

const QUICK_NAME_PRESETS: Array<{
    label: string;
    tag: 'oli' | 'service' | 'body' | 'ban' | 'pajak';
}> = [
    { label: 'Ganti Oli Mesin', tag: 'oli' },
    { label: 'Ganti Jok Motor', tag: 'body' },
    { label: 'Servis Rutin / CVT', tag: 'service' },
    { label: 'Ganti Ban', tag: 'ban' },
    { label: 'Bayar Pajak STNK', tag: 'pajak' },
];

export default function MotorIndex({
    items,
    accounts,
    expenseCategories,
    summary,
    filters,
}: MotorIndexProps) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<MotorItemData | null>(null);
    const [fundingItem, setFundingItem] = useState<MotorItemData | null>(null);
    const [completingItem, setCompletingItem] = useState<MotorItemData | null>(
        null,
    );
    const [deleteTarget, setDeleteTarget] = useState<MotorItemData | null>(
        null,
    );
    const [search, setSearch] = useState(filters.search || '');
    const [fundAction, setFundAction] = useState<'deposit' | 'withdraw'>(
        'deposit',
    );

    const { maskAmount } = usePrivacyMode();
    const isInitialMount = useRef(true);

    const defaultMotorCatId =
        expenseCategories.find((c) => c.name.toLowerCase().includes('motor'))
            ?.id ?? '';

    // Form Create / Edit
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm({
            name: '',
            category_tag: 'oli' as string,
            estimated_cost: '' as string | number,
            saved_amount: '' as string | number,
            status: 'planned' as 'planned' | 'done',
            target_date: '',
            completed_date: getTodayLocalISO(),
            odometer: '' as string | number,
            notes: '',
            account_id: '' as string | number,
            expense_category_id: defaultMotorCatId as string | number,
        });

    // Form Fund
    const {
        data: fundData,
        setData: setFundData,
        post: postFund,
        processing: fundProcessing,
        errors: fundErrors,
        reset: resetFund,
        clearErrors: clearFundErrors,
    } = useForm({
        amount: '' as string | number,
        action: 'deposit' as 'deposit' | 'withdraw',
        account_id: '' as string | number,
    });

    // Form Complete
    const {
        data: completeData,
        setData: setCompleteData,
        post: postComplete,
        processing: completeProcessing,
        errors: completeErrors,
        reset: resetComplete,
        clearErrors: clearCompleteErrors,
    } = useForm({
        completed_date: getTodayLocalISO(),
        actual_cost: '' as string | number,
        odometer: '' as string | number,
        notes: '',
        account_id: '' as string | number,
        expense_category_id: defaultMotorCatId as string | number,
    });

    useEffect(() => {
        setSearch(filters.search || '');
    }, [filters.search]);

    const applyFilter = (overrides: Record<string, string>) => {
        const merged: Record<string, string> = {
            status: filters.status || '',
            category_tag: filters.category_tag || '',
            search,
            ...overrides,
        };
        const cleaned = Object.fromEntries(
            Object.entries(merged).filter(([, v]) => v !== ''),
        );
        router.get(
            motorIndex.url({ query: cleaned }),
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

    const openCreateModal = (
        initialStatus: 'planned' | 'done' = 'planned',
        presetName = '',
        presetTag = 'oli',
    ) => {
        setEditingItem(null);
        clearErrors();
        setData({
            name: presetName,
            category_tag: presetTag,
            estimated_cost: '',
            saved_amount: '',
            status: initialStatus,
            target_date: '',
            completed_date: getTodayLocalISO(),
            odometer: '',
            notes: '',
            account_id: '',
            expense_category_id: defaultMotorCatId,
        });
        setIsFormOpen(true);
    };

    const openEditModal = (item: MotorItemData) => {
        setEditingItem(item);
        clearErrors();
        setData({
            name: item.name,
            category_tag: item.category_tag,
            estimated_cost: Math.round(item.estimated_cost),
            saved_amount: Math.round(item.saved_amount),
            status: item.status === 'done' ? 'done' : 'planned',
            target_date: item.target_date || '',
            completed_date: item.completed_date || getTodayLocalISO(),
            odometer: item.odometer ?? '',
            notes: item.notes || '',
            account_id: '',
            expense_category_id: defaultMotorCatId,
        });
        setIsFormOpen(true);
    };

    const openFundModal = (item: MotorItemData) => {
        setFundingItem(item);
        setFundAction('deposit');
        clearFundErrors();
        setFundData({
            amount: '',
            action: 'deposit',
            account_id: '',
        });
    };

    const openCompleteModal = (item: MotorItemData) => {
        setCompletingItem(item);
        clearCompleteErrors();
        setCompleteData({
            completed_date: getTodayLocalISO(),
            actual_cost: Math.round(item.estimated_cost),
            odometer: item.odometer ?? '',
            notes: item.notes || '',
            account_id: '',
            expense_category_id: defaultMotorCatId,
        });
    };

    const handleSubmitForm = (e: React.FormEvent) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setEditingItem(null);
                setIsFormOpen(false);
            },
        };

        if (editingItem) {
            put(updateMotor.url(editingItem.id), opts);
        } else {
            post(storeMotor.url(), opts);
        }
    };

    const handleSubmitFund = (e: React.FormEvent) => {
        e.preventDefault();
        if (!fundingItem) return;

        postFund(fundMotor.url(fundingItem.id), {
            preserveScroll: true,
            onSuccess: () => {
                resetFund();
                setFundingItem(null);
            },
        });
    };

    const handleSubmitComplete = (e: React.FormEvent) => {
        e.preventDefault();
        if (!completingItem) return;

        postComplete(completeMotor.url(completingItem.id), {
            preserveScroll: true,
            onSuccess: () => {
                resetComplete();
                setCompletingItem(null);
            },
        });
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        router.delete(destroyMotor.url(deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        });
    };

    const getTagBadge = (tag: string) => {
        const found = TAG_OPTIONS.find((t) => t.value === tag);
        return (
            found ?? {
                value: tag,
                label: tag,
                color: 'bg-slate-100 text-slate-700 dark:bg-dark-elevated dark:text-slate-300',
            }
        );
    };

    const fundRemaining = fundingItem
        ? Math.max(0, fundingItem.estimated_cost - fundingItem.saved_amount)
        : 0;
    const fundPresets: RupiahPreset[] =
        fundAction === 'deposit'
            ? [
                  { label: '+50 Rb', amount: 50_000, mode: 'add' },
                  { label: '+100 Rb', amount: 100_000, mode: 'add' },
                  ...(fundRemaining > 0
                      ? [
                            {
                                label: 'Penuhi Target',
                                amount: fundRemaining,
                                mode: 'set' as const,
                            },
                        ]
                      : []),
              ]
            : fundingItem && fundingItem.saved_amount > 0
              ? [
                    {
                        label: '50%',
                        amount: Math.round(fundingItem.saved_amount * 0.5),
                        mode: 'set',
                    },
                    {
                        label: 'Semua',
                        amount: fundingItem.saved_amount,
                        mode: 'set',
                    },
                ]
              : [];

    return (
        <AppLayout title="Motor Saya" accounts={accounts}>
            <Head title="Motor Saya - Monefy" />

            <ConfirmSheet
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="Hapus Catatan Motor?"
                description={`Yakin ingin menghapus "${deleteTarget?.name}" dari daftar motor Anda?`}
                confirmLabel="Ya, Hapus"
            />

            {/* Header */}
            <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                        Motor Saya
                    </h1>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Target jangka pendek (oli, jok, servis) &amp; tanggal
                        pengerjaan
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => openCreateModal('planned')}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-orange-700 active:scale-95 sm:px-4"
                >
                    <Plus className="h-4 w-4" />
                    <span>Catat / Target</span>
                </button>
            </div>

            {/* Last Oil Change Reminder Strip + 1-Tap Action */}
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-3.5 dark:border-orange-500/30 dark:bg-orange-500/10">
                <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
                        <Droplets className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <span className="block text-[11px] font-bold tracking-wider text-orange-900 uppercase dark:text-orange-300">
                            Ganti Oli Terakhir
                        </span>
                        {summary.lastOilChange ? (
                            <p className="truncate text-xs font-extrabold text-slate-900 dark:text-slate-100">
                                {summary.lastOilChange.completed_date_formatted}
                                {summary.lastOilChange.days_ago !== null &&
                                summary.lastOilChange.days_ago !== undefined
                                    ? ` (${summary.lastOilChange.days_ago === 0 ? 'Hari ini' : `${summary.lastOilChange.days_ago} hari lalu`})`
                                    : ''}
                                {summary.lastOilChange.odometer
                                    ? ` • ${summary.lastOilChange.odometer.toLocaleString('id-ID')} km`
                                    : ''}
                            </p>
                        ) : (
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                Belum ada riwayat ganti oli tercatat
                            </p>
                        )}
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() =>
                        openCreateModal('done', 'Ganti Oli Mesin', 'oli')
                    }
                    className="shrink-0 rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-orange-800 transition-all hover:bg-orange-100 active:scale-95 dark:border-orange-500/40 dark:bg-dark-card dark:text-orange-300 dark:hover:bg-orange-500/20"
                >
                    + Oli Hari Ini
                </button>
            </div>

            {/* 2 Compact Summary Cards */}
            <div className="mb-4 grid grid-cols-2 gap-2.5 sm:gap-4">
                <div className="rounded-2xl border border-orange-200 bg-white p-3.5 shadow-2xs sm:p-4 dark:border-orange-500/30 dark:bg-dark-card dark:shadow-none">
                    <span className="block text-[11px] font-bold tracking-wider text-orange-700 uppercase dark:text-orange-400">
                        Sisa Target Dekat ({summary.plannedCount})
                    </span>
                    <div className="mt-0.5 truncate text-lg font-black text-slate-900 tabular-nums sm:text-2xl dark:text-slate-100">
                        {maskAmount(
                            formatRupiah(summary.plannedRemainingTotal),
                        )}
                    </div>
                    <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        Terkumpul:{' '}
                        {maskAmount(
                            formatCompactRupiah(summary.plannedSavedTotal),
                        )}
                    </span>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs sm:p-4 dark:border-dark-border dark:bg-dark-card dark:shadow-none">
                    <span className="block text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                        Biaya Motor Bulan Ini
                    </span>
                    <div className="mt-0.5 truncate text-lg font-black text-orange-700 tabular-nums sm:text-2xl dark:text-orange-400">
                        {maskAmount(formatRupiah(summary.doneSpentThisMonth))}
                    </div>
                    <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        Total riwayat: {summary.doneCount} servis
                    </span>
                </div>
            </div>

            {/* Search & Filters */}
            <div className="mb-4 space-y-2.5">
                <div className="relative">
                    <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                        type="text"
                        placeholder="Cari servis, oli, jok, catatan..."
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

                {/* Status Tabs */}
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-dark-elevated">
                    <button
                        type="button"
                        onClick={() => applyFilter({ status: '' })}
                        className={`rounded-lg py-2 text-xs font-bold transition-all ${
                            !filters.status
                                ? 'bg-white text-slate-900 shadow-xs dark:bg-dark-card dark:text-slate-100'
                                : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        Semua
                    </button>
                    <button
                        type="button"
                        onClick={() => applyFilter({ status: 'planned' })}
                        className={`rounded-lg py-2 text-xs font-bold transition-all ${
                            filters.status === 'planned'
                                ? 'bg-white text-orange-700 shadow-xs dark:bg-dark-card dark:text-orange-400'
                                : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        Target Dekat
                    </button>
                    <button
                        type="button"
                        onClick={() => applyFilter({ status: 'done' })}
                        className={`rounded-lg py-2 text-xs font-bold transition-all ${
                            filters.status === 'done'
                                ? 'bg-white text-emerald-700 shadow-xs dark:bg-dark-card dark:text-emerald-400'
                                : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        Riwayat Selesai
                    </button>
                </div>

                {/* Category Tag Chips */}
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                    <button
                        type="button"
                        onClick={() => applyFilter({ category_tag: '' })}
                        className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                            !filters.category_tag
                                ? 'border-slate-900 bg-slate-900 text-white dark:border-orange-500 dark:bg-orange-600 dark:text-white'
                                : 'border-slate-200 bg-white text-slate-600 dark:border-dark-border dark:bg-dark-card dark:text-slate-300 dark:hover:bg-dark-elevated'
                        }`}
                    >
                        Semua Jenis
                    </button>
                    {TAG_OPTIONS.map((tag) => (
                        <button
                            key={tag.value}
                            type="button"
                            onClick={() =>
                                applyFilter({ category_tag: tag.value })
                            }
                            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                                filters.category_tag === tag.value
                                    ? 'border-slate-900 bg-slate-900 text-white dark:border-orange-500 dark:bg-orange-600 dark:text-white'
                                    : 'border-slate-200 bg-white text-slate-600 dark:border-dark-border dark:bg-dark-card dark:text-slate-300 dark:hover:bg-dark-elevated'
                            }`}
                        >
                            {tag.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Items List */}
            {items.length === 0 ? (
                <GlassCard
                    className="space-y-2 py-14 text-center text-slate-500 dark:text-slate-400"
                    hover={false}
                >
                    <Wrench className="mx-auto h-11 w-11 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        Belum ada catatan motor.
                    </p>
                    <p className="mx-auto max-w-xs text-xs text-slate-500 dark:text-slate-400">
                        Catat rencana ganti jok/servis dekat atau langsung catat
                        ganti oli hari ini lengkap dengan tanggalnya.
                    </p>
                </GlassCard>
            ) : (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {items.map((item) => {
                        const isDone = item.status === 'done';
                        const tag = getTagBadge(item.category_tag);

                        return (
                            <div
                                key={item.id}
                                className={`flex flex-col justify-between space-y-3 rounded-2xl border p-4 ${
                                    isDone
                                        ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                                        : 'border-slate-200 bg-white shadow-2xs dark:border-dark-border dark:bg-dark-card dark:shadow-none'
                                }`}
                            >
                                <div className="space-y-2.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span
                                                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${tag.color}`}
                                                >
                                                    {tag.label}
                                                </span>
                                                {isDone ? (
                                                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                                                        <CheckCircle2 className="h-3 w-3" />
                                                        Selesai
                                                    </span>
                                                ) : (
                                                    <span className="rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300">
                                                        Target Dekat
                                                    </span>
                                                )}
                                            </div>
                                            <h3 className="mt-1.5 text-sm font-extrabold text-slate-900 sm:text-base dark:text-slate-100">
                                                {item.name}
                                            </h3>
                                        </div>

                                        <div className="shrink-0 text-right">
                                            <span className="block text-[10px] font-bold text-slate-400 uppercase dark:text-slate-500">
                                                {isDone ? 'Biaya' : 'Estimasi'}
                                            </span>
                                            <span className="text-sm font-black text-slate-900 tabular-nums sm:text-base dark:text-slate-100">
                                                {maskAmount(
                                                    formatRupiah(
                                                        item.estimated_cost,
                                                    ),
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    {!isDone && (
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                                <span>
                                                    Disisihkan:{' '}
                                                    {maskAmount(
                                                        formatCompactRupiah(
                                                            item.saved_amount,
                                                        ),
                                                    )}
                                                </span>
                                                <span className="font-bold text-orange-700 dark:text-orange-400">
                                                    {item.percentage}%
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-dark-elevated">
                                                <div
                                                    style={{
                                                        width: `${Math.min(100, item.percentage)}%`,
                                                    }}
                                                    className="h-full rounded-full bg-orange-500 transition-all duration-300"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                                        {isDone &&
                                            item.completed_date_formatted && (
                                                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:border-emerald-500/30 dark:bg-dark-card dark:text-emerald-300">
                                                    <Calendar className="h-3.5 w-3.5" />
                                                    Tanggal:{' '}
                                                    {
                                                        item.completed_date_formatted
                                                    }
                                                </span>
                                            )}
                                        {!isDone &&
                                            item.target_date_formatted && (
                                                <span
                                                    className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                                        item.is_overdue
                                                            ? 'text-rose-600 dark:text-rose-400'
                                                            : 'text-slate-500 dark:text-slate-400'
                                                    }`}
                                                >
                                                    {item.is_overdue ? (
                                                        <AlertCircle className="h-3.5 w-3.5" />
                                                    ) : (
                                                        <Calendar className="h-3.5 w-3.5" />
                                                    )}
                                                    Target:{' '}
                                                    {item.target_date_formatted}
                                                </span>
                                            )}
                                        {item.odometer && (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums dark:bg-dark-elevated dark:text-slate-300">
                                                <Gauge className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                                                {item.odometer.toLocaleString(
                                                    'id-ID',
                                                )}{' '}
                                                km
                                            </span>
                                        )}
                                    </div>

                                    {item.notes && (
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {item.notes}
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-dark-border">
                                    {!isDone && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openCompleteModal(item)
                                                }
                                                className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white transition-all hover:bg-emerald-700 active:scale-[0.98]"
                                            >
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                <span>Selesai</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openFundModal(item)
                                                }
                                                className="flex items-center justify-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 text-xs font-bold text-orange-800 transition-all hover:bg-orange-100 active:scale-[0.98] dark:border-orange-500/35 dark:bg-orange-500/15 dark:text-orange-300 dark:hover:bg-orange-500/25"
                                            >
                                                <PiggyBank className="h-3.5 w-3.5" />
                                                <span>Sisihkan</span>
                                            </button>
                                        </>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(item)}
                                        className={`flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-200 dark:hover:bg-dark-hover ${
                                            isDone ? 'flex-1' : ''
                                        }`}
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        <span>Edit</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDeleteTarget(item)}
                                        aria-label="Hapus catatan motor"
                                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add / Edit Motor Item Modal */}
            <BottomSheetModal
                isOpen={isFormOpen}
                onClose={() => {
                    setIsFormOpen(false);
                    setEditingItem(null);
                }}
                title={
                    editingItem ? 'Edit Catatan Motor' : 'Catat / Target Motor'
                }
                subtitle="Target dekat atau riwayat servis bertanggal"
                icon={<Wrench className="h-5 w-5" />}
            >
                <form
                    onSubmit={handleSubmitForm}
                    className="space-y-4 p-5 sm:p-6"
                >
                    {/* Status Mode Toggle */}
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Jenis Input
                        </label>
                        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-dark-border dark:bg-dark-elevated">
                            <button
                                type="button"
                                onClick={() => setData('status', 'planned')}
                                className={`rounded-lg py-2 text-xs font-bold transition-all ${
                                    data.status === 'planned'
                                        ? 'bg-white text-orange-700 shadow-xs dark:bg-dark-card dark:text-orange-400'
                                        : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                                }`}
                            >
                                Target Dekat (Rencana)
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('status', 'done')}
                                className={`rounded-lg py-2 text-xs font-bold transition-all ${
                                    data.status === 'done'
                                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-dark-card dark:text-emerald-400'
                                        : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                                }`}
                            >
                                Sudah Dilakukan (Hari Ini/Tgl)
                            </button>
                        </div>
                    </div>

                    {/* Quick Name Chips */}
                    {!editingItem && (
                        <div>
                            <span className="mb-1.5 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                Pilih Cepat:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                                {QUICK_NAME_PRESETS.map((p) => (
                                    <button
                                        key={p.label}
                                        type="button"
                                        onClick={() =>
                                            setData((prev) => ({
                                                ...prev,
                                                name: p.label,
                                                category_tag: p.tag,
                                            }))
                                        }
                                        className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-800 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-300 dark:hover:border-orange-500/40 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Nama Kebutuhan / Servis
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="Misal: Ganti Oli Mesin, Ganti Jok Motor"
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

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Kategori
                            </label>
                            <select
                                value={data.category_tag}
                                onChange={(e) =>
                                    setData('category_tag', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                            >
                                {TAG_OPTIONS.map((t) => (
                                    <option key={t.value} value={t.value}>
                                        {t.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <RupiahInput
                        label={
                            data.status === 'done'
                                ? 'Biaya yang Dikeluarkan (Rp)'
                                : 'Estimasi Biaya (Rp)'
                        }
                        required
                        value={data.estimated_cost}
                        onChange={(val) => setData('estimated_cost', val)}
                        error={errors.estimated_cost}
                    />

                    {data.status === 'done' ? (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Tanggal Pengerjaan (Wajib)
                                </label>
                                <input
                                    type="date"
                                    required
                                    value={data.completed_date}
                                    onChange={(e) =>
                                        setData(
                                            'completed_date',
                                            e.target.value,
                                        )
                                    }
                                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                                />
                                {errors.completed_date && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {errors.completed_date}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Kilometer / Odometer (Opsional)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    placeholder="Misal: 18500"
                                    value={data.odometer}
                                    onChange={(e) =>
                                        setData('odometer', e.target.value)
                                    }
                                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-brand-500"
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <RupiahInput
                                label="Dana Awal Disisihkan (Rp)"
                                value={data.saved_amount}
                                onChange={(val) =>
                                    setData('saved_amount', val || '0')
                                }
                                error={errors.saved_amount}
                            />

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Target Tanggal Dekat (Opsional)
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
                        </div>
                    )}

                    {/* Optional Wallet & Budget Category Sync when creating as Done */}
                    {!editingItem &&
                        data.status === 'done' &&
                        accounts.length > 0 && (
                            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-dark-border dark:bg-dark-elevated/60">
                                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                                    <Wallet className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                                    <span>
                                        Catat ke Transaksi &amp; Saldo Kantong
                                        (Opsional)
                                    </span>
                                </label>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                    <select
                                        value={data.account_id}
                                        onChange={(e) =>
                                            setData(
                                                'account_id',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-card dark:text-slate-100 dark:focus:border-brand-500"
                                    >
                                        <option value="">
                                            Jangan potong saldo dompet
                                        </option>
                                        {accounts.map((acc) => (
                                            <option key={acc.id} value={acc.id}>
                                                {acc.name} (
                                                {formatCompactRupiah(
                                                    acc.current_balance,
                                                )}
                                                )
                                            </option>
                                        ))}
                                    </select>
                                    {data.account_id && (
                                        <select
                                            value={data.expense_category_id}
                                            onChange={(e) =>
                                                setData(
                                                    'expense_category_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-card dark:text-slate-100 dark:focus:border-brand-500"
                                        >
                                            <option value="">
                                                Tanpa kategori anggaran
                                            </option>
                                            {expenseCategories.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    Pos: {c.name}
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            </div>
                        )}

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Catatan (Opsional)
                        </label>
                        <input
                            type="text"
                            placeholder="Misal: Merk oli Shell AX7, Bengkel Jaya"
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-brand-500"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-orange-700 active:scale-[0.99]"
                    >
                        <Check className="h-4 w-4" />
                        <span>
                            {processing
                                ? 'Menyimpan...'
                                : editingItem
                                  ? 'Simpan Perubahan'
                                  : data.status === 'done'
                                    ? 'Simpan Riwayat Motor'
                                    : 'Simpan Target Motor'}
                        </span>
                    </button>
                </form>
            </BottomSheetModal>

            {/* Fund Short-Term Target Sheet */}
            <BottomSheetModal
                isOpen={!!fundingItem}
                onClose={() => setFundingItem(null)}
                title={
                    fundAction === 'deposit'
                        ? 'Sisihkan Dana Motor'
                        : 'Tarik Dana Motor'
                }
                subtitle={fundingItem?.name}
                icon={<PiggyBank className="h-5 w-5" />}
                maxWidthClass="sm:max-w-md"
            >
                {fundingItem && (
                    <form
                        onSubmit={handleSubmitFund}
                        className="space-y-4 p-5 sm:p-6"
                    >
                        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-dark-border dark:bg-dark-elevated">
                            <button
                                type="button"
                                onClick={() => {
                                    setFundAction('deposit');
                                    setFundData('action', 'deposit');
                                }}
                                className={`rounded-lg py-2 text-xs font-bold transition-all ${
                                    fundAction === 'deposit'
                                        ? 'bg-white text-orange-700 shadow-xs dark:bg-dark-card dark:text-orange-400'
                                        : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                                }`}
                            >
                                Sisihkan Dana
                            </button>
                            <button
                                type="button"
                                disabled={fundingItem.saved_amount <= 0}
                                onClick={() => {
                                    setFundAction('withdraw');
                                    setFundData('action', 'withdraw');
                                }}
                                className={`rounded-lg py-2 text-xs font-bold transition-all disabled:opacity-40 ${
                                    fundAction === 'withdraw'
                                        ? 'bg-white text-amber-700 shadow-xs dark:bg-dark-card dark:text-amber-400'
                                        : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                                }`}
                            >
                                Tarik Dana
                            </button>
                        </div>

                        <div className="flex justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-dark-border dark:bg-dark-elevated/60">
                            <span className="text-slate-500 dark:text-slate-400">
                                Kekurangan dari Estimasi:
                            </span>
                            <span className="font-black text-orange-700 tabular-nums dark:text-orange-400">
                                {formatRupiah(fundRemaining)}
                            </span>
                        </div>

                        <RupiahInput
                            label="Nominal (Rp)"
                            required
                            value={fundData.amount}
                            onChange={(val) => setFundData('amount', val)}
                            presets={fundPresets}
                            error={fundErrors.amount}
                        />

                        {accounts.length > 0 && (
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Hubungkan Saldo Kantong (Opsional)
                                </label>
                                <select
                                    value={fundData.account_id}
                                    onChange={(e) =>
                                        setFundData(
                                            'account_id',
                                            e.target.value,
                                        )
                                    }
                                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-brand-600 focus:outline-none sm:text-sm dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                                >
                                    <option value="">Catat progres saja</option>
                                    {accounts.map((acc) => (
                                        <option key={acc.id} value={acc.id}>
                                            {acc.name} (
                                            {formatRupiah(acc.current_balance)})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={fundProcessing}
                            className="w-full rounded-xl bg-orange-600 px-4 py-3.5 text-sm font-bold text-white hover:bg-orange-700"
                        >
                            {fundProcessing ? 'Memproses...' : 'Simpan'}
                        </button>
                    </form>
                )}
            </BottomSheetModal>

            {/* Complete Motor Item Sheet (Requires Date!) */}
            <BottomSheetModal
                isOpen={!!completingItem}
                onClose={() => setCompletingItem(null)}
                title="Tandai Selesai Dikerjakan"
                subtitle={completingItem?.name}
                icon={
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                }
                maxWidthClass="sm:max-w-md"
            >
                {completingItem && (
                    <form
                        onSubmit={handleSubmitComplete}
                        className="space-y-4 p-5 sm:p-6"
                    >
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Tanggal Dikerjakan / Diganti (Wajib)
                            </label>
                            <input
                                type="date"
                                required
                                value={completeData.completed_date}
                                onChange={(e) =>
                                    setCompleteData(
                                        'completed_date',
                                        e.target.value,
                                    )
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-emerald-500"
                            />
                            {completeErrors.completed_date && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {completeErrors.completed_date}
                                </p>
                            )}
                        </div>

                        <RupiahInput
                            label="Biaya Aktual (Rp)"
                            required
                            value={completeData.actual_cost}
                            onChange={(val) =>
                                setCompleteData('actual_cost', val)
                            }
                            error={completeErrors.actual_cost}
                        />

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Kilometer / Odometer Saat Ini (Opsional)
                            </label>
                            <input
                                type="number"
                                min="0"
                                placeholder="Misal: 18750"
                                value={completeData.odometer}
                                onChange={(e) =>
                                    setCompleteData('odometer', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-emerald-500"
                            />
                        </div>

                        {accounts.length > 0 && (
                            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-dark-border dark:bg-dark-elevated/60">
                                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                                    <Wallet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                    <span>
                                        Potong Saldo &amp; Catat ke Anggaran
                                        (Opsional)
                                    </span>
                                </label>
                                <select
                                    value={completeData.account_id}
                                    onChange={(e) =>
                                        setCompleteData(
                                            'account_id',
                                            e.target.value,
                                        )
                                    }
                                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-card dark:text-slate-100 dark:focus:border-brand-500"
                                >
                                    <option value="">
                                        Jangan ubah saldo dompet
                                    </option>
                                    {accounts.map((acc) => (
                                        <option key={acc.id} value={acc.id}>
                                            {acc.name} (
                                            {formatCompactRupiah(
                                                acc.current_balance,
                                            )}
                                            )
                                        </option>
                                    ))}
                                </select>
                                {completeData.account_id && (
                                    <select
                                        value={completeData.expense_category_id}
                                        onChange={(e) =>
                                            setCompleteData(
                                                'expense_category_id',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-card dark:text-slate-100 dark:focus:border-brand-500"
                                    >
                                        <option value="">
                                            Tanpa kategori anggaran
                                        </option>
                                        {expenseCategories.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                Pos: {c.name}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        )}

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Catatan Bengkel / Merk (Opsional)
                            </label>
                            <input
                                type="text"
                                placeholder="Misal: Ganti di bengkel depan"
                                value={completeData.notes}
                                onChange={(e) =>
                                    setCompleteData('notes', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-brand-500"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={completeProcessing}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-[0.99]"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                                {completeProcessing
                                    ? 'Menyimpan...'
                                    : 'Selesaikan & Catat Tanggal'}
                            </span>
                        </button>
                    </form>
                )}
            </BottomSheetModal>
        </AppLayout>
    );
}
