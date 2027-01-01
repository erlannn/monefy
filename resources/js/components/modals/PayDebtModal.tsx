import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { HandCoins, Wallet, Check } from 'lucide-react';
import { pay } from '@/actions/App/Http/Controllers/DebtController';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { RupiahInput, type RupiahPreset } from '@/components/ui/RupiahInput';
import { formatRupiah } from '@/lib/formatters';
import type { AccountItem, DebtItem } from '@/types/finance';

interface PayDebtModalProps {
    isOpen: boolean;
    onClose: () => void;
    debt: DebtItem | null;
    accounts?: AccountItem[];
}

export function PayDebtModal({
    isOpen,
    onClose,
    debt,
    accounts = [],
}: PayDebtModalProps) {
    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            payment_amount: '' as string | number,
            account_id: '' as string | number,
        });

    useEffect(() => {
        if (isOpen) {
            setData({
                payment_amount: '',
                account_id: '',
            });
            clearErrors();
        }
    }, [isOpen, debt?.id]);

    const remaining = debt?.remaining_amount ?? 0;
    const isDebt = debt?.type === 'debt';

    const presets: RupiahPreset[] =
        remaining > 0
            ? [
                  ...(remaining >= 200_000
                      ? [
                            {
                                label: '25%',
                                amount: Math.round(remaining * 0.25),
                                mode: 'set' as const,
                            },
                        ]
                      : []),
                  ...(remaining >= 2_000
                      ? [
                            {
                                label: '50%',
                                amount: Math.round(remaining * 0.5),
                                mode: 'set' as const,
                            },
                        ]
                      : []),
                  {
                      label: 'Lunasi Semua',
                      amount: remaining,
                      mode: 'set' as const,
                  },
              ]
            : [];

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!debt) return;

        post(pay.url(debt.id), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onClose();
            },
        });
    };

    return (
        <BottomSheetModal
            isOpen={isOpen && !!debt}
            onClose={onClose}
            title={isDebt ? 'Bayar Cicilan Hutang' : 'Terima Pelunasan Piutang'}
            subtitle={debt?.person_name}
            icon={<HandCoins className="h-5 w-5" />}
            maxWidthClass="sm:max-w-md"
        >
            {debt && (
                <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
                    <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-dark-border dark:bg-dark-elevated/60">
                        <div className="flex justify-between text-slate-500 dark:text-slate-400">
                            <span>Total Pinjaman:</span>
                            <span className="font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                                {formatRupiah(debt.amount)}
                            </span>
                        </div>
                        <div className="flex justify-between text-slate-500 dark:text-slate-400">
                            <span>Sudah Terbayar:</span>
                            <span className="font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                                {formatRupiah(debt.paid_amount)}
                            </span>
                        </div>
                        <div
                            className={`flex justify-between border-t border-slate-200 pt-1.5 font-bold dark:border-dark-border ${
                                isDebt
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : 'text-brand-700 dark:text-brand-400'
                            }`}
                        >
                            <span>Sisa Tagihan:</span>
                            <span className="tabular-nums">
                                {formatRupiah(remaining)}
                            </span>
                        </div>
                    </div>

                    <RupiahInput
                        label="Nominal Pembayaran (Rp)"
                        required
                        value={data.payment_amount}
                        onChange={(val) => setData('payment_amount', val)}
                        presets={presets}
                        error={errors.payment_amount}
                    />

                    {accounts.length > 0 && (
                        <div>
                            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                                <Wallet className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                                <span>
                                    {isDebt
                                        ? 'Bayar dari Kantong Saldo (Opsional)'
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
                                    Jangan ubah saldo dompet (Catat status saja)
                                </option>
                                {accounts.map((acc) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name} (
                                        {formatRupiah(acc.current_balance)})
                                    </option>
                                ))}
                            </select>
                            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                {isDebt
                                    ? 'Jika dipilih, saldo kantong berkurang dan tercatat di riwayat transaksi.'
                                    : 'Jika dipilih, saldo kantong bertambah dan tercatat di riwayat transaksi.'}
                            </p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={processing}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.99]"
                    >
                        {processing ? (
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        ) : (
                            <>
                                <Check className="h-4 w-4" />
                                <span>
                                    {isDebt
                                        ? 'Simpan Pembayaran'
                                        : 'Simpan Pelunasan'}
                                </span>
                            </>
                        )}
                    </button>
                </form>
            )}
        </BottomSheetModal>
    );
}
