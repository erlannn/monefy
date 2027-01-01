import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { PiggyBank, PlusCircle, ArrowDownLeft, Wallet } from 'lucide-react';
import confetti from 'canvas-confetti';
import { deposit } from '@/actions/App/Http/Controllers/SavingGoalController';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { RupiahInput, type RupiahPreset } from '@/components/ui/RupiahInput';
import { formatRupiah } from '@/lib/formatters';
import type { AccountItem, SavingGoalItem } from '@/types/finance';

interface DepositGoalModalProps {
    isOpen: boolean;
    onClose: () => void;
    goal: SavingGoalItem | null;
    accounts?: AccountItem[];
}

export function DepositGoalModal({
    isOpen,
    onClose,
    goal,
    accounts = [],
}: DepositGoalModalProps) {
    const [actionType, setActionType] = useState<'deposit' | 'withdraw'>(
        'deposit',
    );

    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            amount: '' as string | number,
            action: 'deposit' as 'deposit' | 'withdraw',
            account_id: '' as string | number,
        });

    useEffect(() => {
        if (isOpen) {
            setActionType('deposit');
            setData({
                amount: '',
                action: 'deposit',
                account_id: '',
            });
            clearErrors();
        }
    }, [isOpen, goal?.id]);

    const triggerConfetti = () => {
        try {
            void confetti({
                particleCount: 90,
                spread: 70,
                origin: { y: 0.65 },
            });
        } catch {
            // fallback if canvas unavailable
        }
    };

    const targetAmount = goal?.target_amount ?? 0;
    const currentAmount = goal?.current_amount ?? 0;
    const remaining = Math.max(0, targetAmount - currentAmount);

    const presets: RupiahPreset[] =
        actionType === 'deposit'
            ? [
                  { label: '+100 Rb', amount: 100_000, mode: 'add' },
                  { label: '+500 Rb', amount: 500_000, mode: 'add' },
                  ...(remaining > 0
                      ? [
                            {
                                label: 'Penuhi Target',
                                amount: remaining,
                                mode: 'set' as const,
                            },
                        ]
                      : []),
              ]
            : currentAmount > 0
              ? [
                    {
                        label: '25%',
                        amount: Math.round(currentAmount * 0.25),
                        mode: 'set',
                    },
                    {
                        label: '50%',
                        amount: Math.round(currentAmount * 0.5),
                        mode: 'set',
                    },
                    { label: 'Semua', amount: currentAmount, mode: 'set' },
                ]
              : [];

    const handleSwitchAction = (next: 'deposit' | 'withdraw') => {
        setActionType(next);
        setData('action', next);
        clearErrors();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!goal) return;

        post(deposit.url(goal.id), {
            preserveScroll: true,
            onSuccess: () => {
                const amountNum = Number(data.amount);
                if (
                    actionType === 'deposit' &&
                    currentAmount + amountNum >= targetAmount
                ) {
                    triggerConfetti();
                }
                reset();
                onClose();
            },
        });
    };

    return (
        <BottomSheetModal
            isOpen={isOpen && !!goal}
            onClose={onClose}
            title={
                actionType === 'deposit'
                    ? 'Setor ke Target Impian'
                    : 'Tarik Dana Impian'
            }
            subtitle={goal?.name}
            icon={<PiggyBank className="h-5 w-5" />}
            maxWidthClass="sm:max-w-md"
        >
            {goal && (
                <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
                    {/* Mode Switcher */}
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-dark-border dark:bg-dark-elevated">
                        <button
                            type="button"
                            onClick={() => handleSwitchAction('deposit')}
                            className={`rounded-lg py-2 text-xs font-bold transition-all ${
                                actionType === 'deposit'
                                    ? 'bg-white text-brand-700 shadow-sm dark:bg-dark-card dark:text-brand-400'
                                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                        >
                            Setor Dana
                        </button>
                        <button
                            type="button"
                            disabled={currentAmount <= 0}
                            onClick={() => handleSwitchAction('withdraw')}
                            className={`rounded-lg py-2 text-xs font-bold transition-all disabled:opacity-40 ${
                                actionType === 'withdraw'
                                    ? 'bg-white text-amber-700 shadow-sm dark:bg-dark-card dark:text-amber-400'
                                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                        >
                            Tarik / Koreksi
                        </button>
                    </div>

                    {/* Goal Progress Box */}
                    <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-dark-border dark:bg-dark-elevated/60">
                        <div className="flex justify-between text-slate-500 dark:text-slate-400">
                            <span>Terkumpul Sekarang:</span>
                            <span className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                {formatRupiah(currentAmount)}
                            </span>
                        </div>
                        <div className="flex justify-between text-slate-500 dark:text-slate-400">
                            <span>Target Tujuan:</span>
                            <span className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                {formatRupiah(targetAmount)}
                            </span>
                        </div>
                        <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-brand-700 dark:border-dark-border dark:text-brand-400">
                            <span>Kekurangan Target:</span>
                            <span className="tabular-nums">
                                {formatRupiah(remaining)}
                            </span>
                        </div>
                    </div>

                    <RupiahInput
                        label={
                            actionType === 'deposit'
                                ? 'Nominal Setoran (Rp)'
                                : 'Nominal Penarikan (Rp)'
                        }
                        required
                        value={data.amount}
                        onChange={(val) => setData('amount', val)}
                        presets={presets}
                        error={errors.amount}
                    />

                    {/* Optional Wallet Integration */}
                    {accounts.length > 0 && (
                        <div>
                            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                                <Wallet className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                                <span>
                                    {actionType === 'deposit'
                                        ? 'Potong dari Kantong Saldo (Opsional)'
                                        : 'Masukkan ke Kantong Saldo (Opsional)'}
                                </span>
                            </label>
                            <select
                                value={data.account_id}
                                onChange={(e) =>
                                    setData('account_id', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-brand-600 focus:outline-none sm:text-sm dark:border-dark-border-strong dark:bg-dark-elevated dark:text-slate-100 dark:focus:border-brand-500"
                            >
                                <option value="">
                                    Jangan ubah saldo dompet (Catat progres
                                    saja)
                                </option>
                                {accounts.map((acc) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name} (
                                        {formatRupiah(acc.current_balance)})
                                    </option>
                                ))}
                            </select>
                            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                Jika dipilih, transaksi masuk/keluar otomatis
                                tercatat dan saldo kantong ikut terbarui.
                            </p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={processing}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all active:scale-[0.99] ${
                            actionType === 'deposit'
                                ? 'bg-brand-600 hover:bg-brand-700'
                                : 'bg-amber-600 hover:bg-amber-700'
                        }`}
                    >
                        {processing ? (
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        ) : actionType === 'deposit' ? (
                            <>
                                <PlusCircle className="h-4 w-4" />
                                <span>Setor Sekarang</span>
                            </>
                        ) : (
                            <>
                                <ArrowDownLeft className="h-4 w-4" />
                                <span>Tarik Dana</span>
                            </>
                        )}
                    </button>
                </form>
            )}
        </BottomSheetModal>
    );
}
