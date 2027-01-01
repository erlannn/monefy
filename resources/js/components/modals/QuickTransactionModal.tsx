import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import {
    ArrowDownRight,
    ArrowUpRight,
    ArrowLeftRight,
    Check,
    Sparkles,
    Pencil,
} from 'lucide-react';
import {
    store,
    update,
} from '@/actions/App/Http/Controllers/TransactionController';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { RupiahInput, type RupiahPreset } from '@/components/ui/RupiahInput';
import { IconHelper } from '@/components/ui/IconHelper';
import { formatRupiah, getTodayLocalISO } from '@/lib/formatters';
import type {
    AccountItem,
    CategoryItem,
    TransactionItem,
} from '@/types/finance';

interface QuickTransactionModalProps {
    isOpen: boolean;
    onClose: () => void;
    accounts: AccountItem[];
    categories: CategoryItem[];
    editingTransaction?: TransactionItem | null;
    defaultType?: 'expense' | 'income' | 'transfer';
}

const AMOUNT_PRESETS: RupiahPreset[] = [
    { label: '+25 Rb', amount: 25_000, mode: 'add' },
    { label: '+50 Rb', amount: 50_000, mode: 'add' },
    { label: '+100 Rb', amount: 100_000, mode: 'add' },
    { label: '+250 Rb', amount: 250_000, mode: 'add' },
    { label: '+500 Rb', amount: 500_000, mode: 'add' },
];

export function QuickTransactionModal({
    isOpen,
    onClose,
    accounts,
    categories,
    editingTransaction = null,
    defaultType = 'expense',
}: QuickTransactionModalProps) {
    const isEditing = !!editingTransaction;
    const [activeTab, setActiveTab] = useState<
        'expense' | 'income' | 'transfer'
    >(defaultType);

    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm({
            type: defaultType as 'expense' | 'income' | 'transfer',
            amount: '' as string | number,
            account_id: (accounts[0]?.id ?? '') as string | number,
            to_account_id: (accounts[1]?.id ?? '') as string | number,
            category_id: '' as string | number,
            transaction_date: getTodayLocalISO(),
            notes: '',
        });

    // Hydrate form when opening for create or edit
    useEffect(() => {
        if (!isOpen) return;
        clearErrors();

        if (editingTransaction) {
            const txType = editingTransaction.type;
            setActiveTab(txType);
            const fallbackAccId =
                editingTransaction.account_id ??
                editingTransaction.account?.id ??
                accounts[0]?.id ??
                '';
            const fallbackToAccId =
                editingTransaction.to_account_id ??
                editingTransaction.to_account?.id ??
                editingTransaction.toAccount?.id ??
                accounts.find((a) => a.id !== Number(fallbackAccId))?.id ??
                '';
            const fallbackCatId =
                txType === 'transfer'
                    ? ''
                    : (editingTransaction.category_id ??
                      editingTransaction.category?.id ??
                      categories.find((c) => c.type === txType)?.id ??
                      '');

            setData({
                type: txType,
                amount: Math.round(Number(editingTransaction.amount)),
                account_id: fallbackAccId,
                to_account_id: fallbackToAccId,
                category_id: fallbackCatId,
                transaction_date: editingTransaction.transaction_date.slice(
                    0,
                    10,
                ),
                notes: editingTransaction.notes || '',
            });
            return;
        }

        const initialType = defaultType;
        setActiveTab(initialType);
        const firstAcc = accounts[0]?.id ?? '';
        const secondAcc = accounts.find((a) => a.id !== firstAcc)?.id ?? '';
        const firstCat =
            initialType === 'transfer'
                ? ''
                : (categories.find((c) => c.type === initialType)?.id ?? '');

        setData({
            type: initialType,
            amount: '',
            account_id: firstAcc,
            to_account_id: secondAcc,
            category_id: firstCat,
            transaction_date: getTodayLocalISO(),
            notes: '',
        });
    }, [isOpen, editingTransaction]);

    const handleTabChange = (nextTab: 'expense' | 'income' | 'transfer') => {
        setActiveTab(nextTab);
        clearErrors();

        const validCategories = categories.filter((c) => c.type === nextTab);
        const currentMatches = validCategories.some(
            (c) => String(c.id) === String(data.category_id),
        );

        setData((prev) => ({
            ...prev,
            type: nextTab,
            category_id:
                nextTab === 'transfer'
                    ? ''
                    : currentMatches
                      ? prev.category_id
                      : (validCategories[0]?.id ?? ''),
            to_account_id:
                nextTab === 'transfer'
                    ? prev.to_account_id &&
                      String(prev.to_account_id) !== String(prev.account_id)
                        ? prev.to_account_id
                        : (accounts.find(
                              (a) => String(a.id) !== String(prev.account_id),
                          )?.id ?? '')
                    : prev.to_account_id,
        }));
    };

    const filteredCategories = categories.filter((c) => c.type === activeTab);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onClose();
            },
        };

        if (isEditing && editingTransaction) {
            put(update.url(editingTransaction.id), options);
        } else {
            post(store.url(), options);
        }
    };

    return (
        <BottomSheetModal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditing ? 'Edit Transaksi' : 'Catat Transaksi Kilat'}
            subtitle={
                isEditing
                    ? 'Saldo dompet otomatis disesuaikan'
                    : 'Langsung terhubung ke ringkasan saldo'
            }
            icon={
                isEditing ? (
                    <Pencil className="h-5 w-5" />
                ) : (
                    <Sparkles className="h-5 w-5" />
                )
            }
        >
            <div className="p-5 pb-2 sm:p-6">
                {/* Segmented Tabs */}
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-dark-border dark:bg-dark-elevated">
                    <button
                        type="button"
                        onClick={() => handleTabChange('expense')}
                        className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition-all ${
                            activeTab === 'expense'
                                ? 'bg-white text-rose-700 shadow-sm dark:bg-dark-card dark:text-rose-400'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        <ArrowDownRight className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                        <span>Keluar</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('income')}
                        className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition-all ${
                            activeTab === 'income'
                                ? 'bg-white text-emerald-700 shadow-sm dark:bg-dark-card dark:text-emerald-400'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Masuk</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('transfer')}
                        className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition-all ${
                            activeTab === 'transfer'
                                ? 'bg-white text-brand-700 shadow-sm dark:bg-dark-card dark:text-brand-400'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        <ArrowLeftRight className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                        <span>Transfer</span>
                    </button>
                </div>
            </div>

            <form
                onSubmit={handleSubmit}
                className="space-y-4 px-5 pt-3 pb-6 sm:px-6"
            >
                <RupiahInput
                    label="Nominal (Rp)"
                    required
                    value={data.amount}
                    onChange={(val) => setData('amount', val)}
                    presets={AMOUNT_PRESETS}
                    error={errors.amount}
                />

                {/* Account Selectors */}
                <div
                    className={`grid gap-3 ${activeTab === 'transfer' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}
                >
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {activeTab === 'transfer'
                                ? 'Dari Kantong / Rekening'
                                : 'Kantong / Rekening'}
                        </label>
                        <select
                            required
                            value={data.account_id}
                            onChange={(e) =>
                                setData('account_id', e.target.value)
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                        >
                            {accounts.length === 0 && (
                                <option value="">Belum ada dompet</option>
                            )}
                            {accounts.map((acc) => (
                                <option key={acc.id} value={acc.id}>
                                    {acc.name} (
                                    {formatRupiah(acc.current_balance)})
                                </option>
                            ))}
                        </select>
                        {errors.account_id && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                {errors.account_id}
                            </p>
                        )}
                    </div>

                    {activeTab === 'transfer' && (
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Ke Kantong Tujuan
                            </label>
                            <select
                                required
                                value={data.to_account_id}
                                onChange={(e) =>
                                    setData('to_account_id', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                            >
                                <option value="">Pilih tujuan...</option>
                                {accounts
                                    .filter(
                                        (acc) =>
                                            acc.id !== Number(data.account_id),
                                    )
                                    .map((acc) => (
                                        <option key={acc.id} value={acc.id}>
                                            {acc.name} (
                                            {formatRupiah(acc.current_balance)})
                                        </option>
                                    ))}
                            </select>
                            {errors.to_account_id && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {errors.to_account_id}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* Category Selector */}
                {activeTab !== 'transfer' && (
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Kategori
                        </label>
                        {filteredCategories.length === 0 ? (
                            <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500 dark:border-dark-border dark:bg-dark-elevated/60 dark:text-slate-400">
                                Belum ada kategori untuk tipe ini. Tambahkan
                                lewat menu Profil &rarr; Kategori.
                            </p>
                        ) : (
                            <div className="grid max-h-36 grid-cols-3 gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5 sm:grid-cols-4 dark:border-dark-border dark:bg-dark-bg/70">
                                {filteredCategories.map((cat) => {
                                    const isSelected =
                                        String(data.category_id) ===
                                        String(cat.id);
                                    return (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() =>
                                                setData('category_id', cat.id)
                                            }
                                            className={`flex flex-col items-center justify-center rounded-xl border p-2 text-center transition-all active:scale-95 ${
                                                isSelected
                                                    ? 'border-brand-600 bg-white text-brand-700 shadow-sm ring-1 ring-brand-600 dark:border-brand-500 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500'
                                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-dark-border dark:bg-dark-card dark:text-slate-300 dark:hover:bg-dark-elevated'
                                            }`}
                                        >
                                            <div
                                                className="mb-1 flex h-7 w-7 items-center justify-center rounded-lg"
                                                style={{
                                                    backgroundColor: `${cat.color}18`,
                                                    color: cat.color,
                                                }}
                                            >
                                                <IconHelper
                                                    name={cat.icon}
                                                    size={15}
                                                />
                                            </div>
                                            <span className="w-full truncate text-[11px] font-semibold">
                                                {cat.name}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                        {errors.category_id && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                {errors.category_id}
                            </p>
                        )}
                    </div>
                )}

                {/* Date & Notes */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Tanggal
                        </label>
                        <input
                            type="date"
                            required
                            value={data.transaction_date}
                            onChange={(e) =>
                                setData('transaction_date', e.target.value)
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                        />
                        {errors.transaction_date && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                {errors.transaction_date}
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Catatan (Opsional)
                        </label>
                        <input
                            type="text"
                            placeholder="Misal: Makan siang, Gaji"
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-brand-500"
                        />
                    </div>
                </div>

                {/* Submit */}
                <div className="pt-2">
                    <button
                        type="submit"
                        disabled={processing || accounts.length === 0}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 ${
                            activeTab === 'expense'
                                ? 'bg-rose-600 hover:bg-rose-700'
                                : activeTab === 'income'
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : 'bg-brand-600 hover:bg-brand-700'
                        }`}
                    >
                        {processing ? (
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        ) : (
                            <>
                                <Check className="h-4 w-4" />
                                <span>
                                    {isEditing
                                        ? 'Simpan Perubahan'
                                        : 'Simpan Transaksi'}
                                </span>
                            </>
                        )}
                    </button>
                </div>
            </form>
        </BottomSheetModal>
    );
}
