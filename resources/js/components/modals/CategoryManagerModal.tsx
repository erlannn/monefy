import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { Tag, Plus, Trash2, Check, ArrowLeft } from 'lucide-react';
import {
    store,
    destroy,
} from '@/actions/App/Http/Controllers/CategoryController';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { IconHelper } from '@/components/ui/IconHelper';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import type { CategoryItem } from '@/types/finance';

interface CategoryManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    categories: CategoryItem[];
}

const ICON_OPTIONS = [
    'Utensils',
    'ShoppingBag',
    'Car',
    'Zap',
    'Gamepad2',
    'HeartPulse',
    'Briefcase',
    'Laptop',
    'Gift',
    'TrendingUp',
    'Home',
    'Tag',
];

const COLOR_OPTIONS = [
    '#f43f5e',
    '#fb923c',
    '#3b82f6',
    '#10b981',
    '#8b5cf6',
    '#ec4899',
    '#06b6d4',
];

export function CategoryManagerModal({
    isOpen,
    onClose,
    categories,
}: CategoryManagerModalProps) {
    const [tab, setTab] = useState<'expense' | 'income'>('expense');
    const [showForm, setShowForm] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);

    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            name: '',
            type: 'expense' as 'expense' | 'income',
            color: '#f43f5e',
            icon: 'Tag',
        });

    const filtered = categories.filter((c) => c.type === tab);

    const openCreate = () => {
        clearErrors();
        setData({
            name: '',
            type: tab,
            color: tab === 'income' ? '#10b981' : '#f43f5e',
            icon: tab === 'income' ? 'Briefcase' : 'Tag',
        });
        setShowForm(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(store.url(), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowForm(false);
            },
        });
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
                    setShowForm(false);
                    onClose();
                }}
                title={showForm ? 'Tambah Kategori Baru' : 'Kelola Kategori'}
                subtitle="Atur kategori pemasukan & pengeluaran"
                icon={<Tag className="h-5 w-5" />}
            >
                {!showForm ? (
                    <div className="space-y-4 p-5 sm:p-6">
                        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-dark-border dark:bg-dark-elevated">
                            <button
                                type="button"
                                onClick={() => setTab('expense')}
                                className={`rounded-lg py-2 text-xs font-bold transition-all ${
                                    tab === 'expense'
                                        ? 'bg-white text-rose-700 shadow-sm dark:bg-dark-card dark:text-rose-400'
                                        : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                                }`}
                            >
                                Pengeluaran
                            </button>
                            <button
                                type="button"
                                onClick={() => setTab('income')}
                                className={`rounded-lg py-2 text-xs font-bold transition-all ${
                                    tab === 'income'
                                        ? 'bg-white text-emerald-700 shadow-sm dark:bg-dark-card dark:text-emerald-400'
                                        : 'text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                                }`}
                            >
                                Pemasukan
                            </button>
                        </div>

                        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                            {filtered.map((cat) => (
                                <div
                                    key={cat.id}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-dark-border dark:bg-dark-elevated/60"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                                            style={{
                                                backgroundColor: `${cat.color}18`,
                                                color: cat.color,
                                            }}
                                        >
                                            <IconHelper
                                                name={cat.icon}
                                                size={17}
                                            />
                                        </div>
                                        <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                                            {cat.name}
                                        </span>
                                    </div>
                                    {filtered.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => setDeleteTarget(cat)}
                                            aria-label={`Hapus kategori ${cat.name}`}
                                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={openCreate}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.99]"
                        >
                            <Plus className="h-4 w-4" />
                            <span>
                                Tambah Kategori{' '}
                                {tab === 'income' ? 'Masuk' : 'Keluar'}
                            </span>
                        </button>
                    </div>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-4 p-5 sm:p-6"
                    >
                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Kembali ke daftar kategori</span>
                        </button>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Nama Kategori
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="Misal: Kopi, Cicilan, Bonus"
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
                                Ikon
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {ICON_OPTIONS.map((ic) => (
                                    <button
                                        key={ic}
                                        type="button"
                                        onClick={() => setData('icon', ic)}
                                        className={`rounded-xl border p-2.5 transition-all ${
                                            data.icon === ic
                                                ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-500/15 dark:text-brand-300'
                                                : 'border-slate-200 bg-white text-slate-600 dark:border-dark-border dark:bg-dark-elevated dark:text-slate-300 dark:hover:bg-dark-hover'
                                        }`}
                                    >
                                        <IconHelper name={ic} size={18} />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Warna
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
                            {processing ? 'Menyimpan...' : 'Simpan Kategori'}
                        </button>
                    </form>
                )}
            </BottomSheetModal>

            <ConfirmSheet
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="Hapus Kategori?"
                description={`Transaksi lama dengan kategori "${deleteTarget?.name}" tetap aman tersimpan, namun anggaran terkait kategori ini akan terhapus.`}
                confirmLabel="Hapus"
            />
        </>
    );
}
