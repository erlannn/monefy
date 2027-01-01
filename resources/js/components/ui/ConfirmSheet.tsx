import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';

interface ConfirmSheetProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'primary';
    processing?: boolean;
}

export function ConfirmSheet({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel = 'Ya, Lanjutkan',
    cancelLabel = 'Batal',
    variant = 'danger',
    processing = false,
}: ConfirmSheetProps) {
    return (
        <BottomSheetModal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            maxWidthClass="sm:max-w-sm"
            icon={
                <AlertTriangle
                    className={`w-5 h-5 ${
                        variant === 'danger'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-brand-600 dark:text-brand-400'
                    }`}
                />
            }
        >
            <div className="p-5 sm:p-6 space-y-5">
                <p className="text-sm text-slate-600 leading-relaxed dark:text-slate-300">{description}</p>

                <div className="grid grid-cols-2 gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={processing}
                        className="py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 active:scale-[0.98] transition-all dark:border-dark-border dark:bg-dark-elevated dark:text-slate-200 dark:hover:bg-dark-hover"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={processing}
                        className={`py-3 px-4 rounded-xl text-sm font-semibold text-white shadow-sm active:scale-[0.98] transition-all disabled:opacity-70 ${
                            variant === 'danger'
                                ? 'bg-rose-600 hover:bg-rose-700'
                                : 'bg-brand-600 hover:bg-brand-700'
                        }`}
                    >
                        {processing ? 'Memproses...' : confirmLabel}
                    </button>
                </div>
            </div>
        </BottomSheetModal>
    );
}
