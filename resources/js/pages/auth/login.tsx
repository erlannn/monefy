import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { motion } from 'motion/react';
import { Lock, Mail, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';
import { store as loginStore } from '@/actions/App/Http/Controllers/Auth/LoginController';
import { ToastAlert } from '@/components/ui/ToastAlert';
import { hidePrivacyMode } from '@/hooks/usePrivacyMode';
import { useTheme } from '@/hooks/useTheme';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);
    useTheme();

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(loginStore.url(), {
            onSuccess: () => hidePrivacyMode(),
            onFinish: () => reset('password'),
        });
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center bg-white p-4 text-slate-800 antialiased dark:bg-dark-bg dark:text-slate-100">
            <Head title="Masuk ke Akun - Monefy" />
            <ToastAlert />

            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="relative z-10 w-full max-w-md"
            >
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-dark-border dark:bg-dark-card dark:shadow-none">
                    <div className="mb-6 border-b border-slate-100 pb-4 dark:border-dark-border">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            Selamat Datang di Monefy
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Masuk untuk melihat keuangan Anda
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Alamat Email
                            </label>
                            <div className="relative">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 dark:text-slate-500">
                                    <Mail className="h-4 w-4" />
                                </div>
                                <input
                                    type="email"
                                    required
                                    autoComplete="username"
                                    placeholder="nama@email.com"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    className={`w-full rounded-xl border bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:ring-2 focus:outline-none dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 ${
                                        errors.email
                                            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/15'
                                            : 'border-slate-300 focus:border-brand-600 focus:ring-brand-600/15 dark:border-dark-border-strong dark:focus:border-brand-500'
                                    }`}
                                />
                            </div>
                            {errors.email && (
                                <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                                    {errors.email}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Kata Sandi
                            </label>
                            <div className="relative">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 dark:text-slate-500">
                                    <Lock className="h-4 w-4" />
                                </div>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    autoComplete="current-password"
                                    placeholder="••••••••"
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    className={`w-full rounded-xl border bg-white py-2.5 pr-11 pl-10 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:ring-2 focus:outline-none dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 ${
                                        errors.password
                                            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/15'
                                            : 'border-slate-300 focus:border-brand-600 focus:ring-brand-600/15 dark:border-dark-border-strong dark:focus:border-brand-500'
                                    }`}
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    aria-label="Lihat atau sembunyikan kata sandi"
                                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                            {errors.password && (
                                <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                                    {errors.password}
                                </p>
                            )}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                            <label className="flex cursor-pointer items-center gap-2 select-none">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) =>
                                        setData('remember', e.target.checked)
                                    }
                                    className="h-4 w-4 rounded border-slate-300 bg-white text-brand-600 focus:ring-brand-600 dark:border-dark-border-strong dark:bg-dark-elevated"
                                />
                                <span className="text-xs text-slate-600 dark:text-slate-400">
                                    Ingat sesi saya
                                </span>
                            </label>
                        </div>

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={processing}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.99] disabled:opacity-70"
                            >
                                {processing ? (
                                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                ) : (
                                    <>
                                        <span>Masuk Sekarang</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Enkripsi Sesi Aman &amp; Eksklusif Perorangan</span>
                </div>
            </motion.div>
        </div>
    );
}
