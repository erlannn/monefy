import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

interface BottomSheetModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
    maxWidthClass?: string;
}

export function BottomSheetModal({
    isOpen,
    onClose,
    title,
    subtitle,
    icon,
    children,
    maxWidthClass = 'sm:max-w-lg',
}: BottomSheetModalProps) {
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = originalOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] dark:bg-black/65"
                    />

                    <motion.div
                        initial={{ opacity: 0, y: 48 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 48 }}
                        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                        className={`relative w-full ${maxWidthClass} max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-slate-800 dark:bg-dark-card dark:border-dark-border dark:text-slate-100`}
                    >
                        {/* Mobile Drag Indicator */}
                        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-dark-border-strong" />
                        </div>

                        {/* Sticky Header */}
                        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 shrink-0 dark:border-dark-border">
                            <div className="flex items-center gap-2.5 min-w-0">
                                {icon && (
                                    <div className="p-2 rounded-xl bg-brand-50 text-brand-600 shrink-0 dark:bg-brand-500/15 dark:text-brand-400">
                                        {icon}
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <h3 className="text-base font-bold text-slate-900 truncate dark:text-slate-100">
                                        {title}
                                    </h3>
                                    {subtitle && (
                                        <p className="text-xs text-slate-500 truncate dark:text-slate-400">
                                            {subtitle}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Tutup"
                                className="p-2 -mr-1 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors shrink-0 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-dark-elevated"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Scrollable Body */}
                        <div className="overflow-y-auto flex-1 overscroll-contain pb-safe">
                            {children}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
