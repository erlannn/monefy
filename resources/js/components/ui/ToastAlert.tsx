import { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export function ToastAlert() {
    const { flash } = usePage<{ flash?: { success?: string | null; error?: string | null } }>().props;
    const [visible, setVisible] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [type, setType] = useState<'success' | 'error'>('success');

    useEffect(() => {
        if (flash?.success) {
            setMessage(flash.success);
            setType('success');
            setVisible(true);
            const timer = setTimeout(() => setVisible(false), 4500);
            return () => clearTimeout(timer);
        }

        if (flash?.error) {
            setMessage(flash.error);
            setType('error');
            setVisible(true);
            const timer = setTimeout(() => setVisible(false), 6000);
            return () => clearTimeout(timer);
        }
    }, [flash]);

    return (
        <AnimatePresence>
            {visible && message && (
                <motion.div
                    initial={{ opacity: 0, y: -20, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -20, scale: 0.96 }}
                    transition={{ type: 'spring', damping: 22, stiffness: 320 }}
                    className="fixed top-4 left-4 right-4 sm:left-auto sm:right-5 sm:top-5 z-[60] sm:max-w-md pointer-events-auto"
                >
                    <div
                        className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-lg border bg-white dark:bg-dark-card dark:shadow-black/40 ${
                            type === 'success'
                                ? 'border-emerald-200 text-slate-800 dark:border-emerald-500/35 dark:text-slate-100'
                                : 'border-rose-200 text-slate-800 dark:border-rose-500/35 dark:text-slate-100'
                        }`}
                    >
                        {type === 'success' ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 dark:text-emerald-400" />
                        ) : (
                            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 dark:text-rose-400" />
                        )}
                        <span className="text-xs sm:text-sm font-medium flex-1 text-slate-700 leading-snug dark:text-slate-200">
                            {message}
                        </span>
                        <button
                            type="button"
                            onClick={() => setVisible(false)}
                            aria-label="Tutup notifikasi"
                            className="p-1 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600 dark:hover:bg-dark-elevated dark:hover:text-slate-200"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
