import React, { useState, useEffect } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    ArrowLeftRight,
    HandCoins,
    PieChart,
    Target,
    Plus,
    LogOut,
    Sparkles,
    Wallet,
    Tag,
    Eye,
    EyeOff,
    User,
    ChevronRight,
    Wrench,
} from 'lucide-react';
import { dashboard } from '@/routes';
import { index as transactionsIndex } from '@/routes/transactions';
import { index as debtsIndex } from '@/routes/debts';
import { index as goalsIndex } from '@/routes/goals';
import { index as budgetsIndex } from '@/routes/budgets';
import { index as motorIndex } from '@/routes/motor';
import { destroy as logoutAction } from '@/actions/App/Http/Controllers/Auth/LoginController';
import { ToastAlert } from '@/components/ui/ToastAlert';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { QuickTransactionModal } from '@/components/modals/QuickTransactionModal';
import { WalletManagerModal } from '@/components/modals/WalletManagerModal';
import { CategoryManagerModal } from '@/components/modals/CategoryManagerModal';
import { hidePrivacyMode, usePrivacyMode } from '@/hooks/usePrivacyMode';
import type { AccountItem, CategoryItem } from '@/types/finance';
import type { Auth } from '@/types/auth';

interface AppLayoutProps {
    children: React.ReactNode;
    title?: string;
    accounts?: AccountItem[];
    categories?: CategoryItem[];
}

export default function AppLayout({
    children,
    title = 'Ringkasan',
    accounts: propAccounts,
    categories: propCategories,
}: AppLayoutProps) {
    const page = usePage<{
        auth: Auth;
        sharedAccounts?: AccountItem[];
        sharedCategories?: CategoryItem[];
    }>();
    const { url } = page;
    const { auth, sharedAccounts, sharedCategories } = page.props;

    const accounts =
        propAccounts && propAccounts.length > 0 ? propAccounts : sharedAccounts;
    const categories =
        propCategories && propCategories.length > 0
            ? propCategories
            : sharedCategories;

    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

    const { isHidden, togglePrivacy } = usePrivacyMode();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select')
                return;

            if (e.key === 't' || e.key === 'T') {
                e.preventDefault();
                setIsQuickAddOpen(true);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const coreNavItems = [
        { label: 'Ringkasan', href: dashboard.url(), icon: LayoutDashboard },
        {
            label: 'Transaksi',
            href: transactionsIndex.url(),
            icon: ArrowLeftRight,
        },
        { label: 'Motor', href: motorIndex.url(), icon: Wrench },
        { label: 'Hutang', href: debtsIndex.url(), icon: HandCoins },
        { label: 'Impian', href: goalsIndex.url(), icon: Target },
    ];

    const isActive = (href: string) => {
        if (
            href === dashboard.url() &&
            (url === '/' || url.startsWith('/dashboard'))
        )
            return true;
        return url.startsWith(href);
    };

    const handleConfirmLogout = () => {
        router.post(logoutAction.url());
    };

    const userInitial = auth?.user?.name
        ? auth.user.name.charAt(0).toUpperCase()
        : 'U';

    return (
        <div className="flex min-h-screen flex-col bg-white text-slate-800 antialiased selection:bg-brand-600 selection:text-white md:flex-row">
            <ToastAlert />

            {/* Modals */}
            <QuickTransactionModal
                isOpen={isQuickAddOpen}
                onClose={() => setIsQuickAddOpen(false)}
                accounts={accounts}
                categories={categories}
            />

            <WalletManagerModal
                isOpen={isWalletModalOpen}
                onClose={() => setIsWalletModalOpen(false)}
                accounts={accounts}
            />

            <CategoryManagerModal
                isOpen={isCategoryModalOpen}
                onClose={() => setIsCategoryModalOpen(false)}
                categories={categories}
            />

            <ConfirmSheet
                isOpen={isLogoutConfirmOpen}
                onClose={() => setIsLogoutConfirmOpen(false)}
                onConfirm={handleConfirmLogout}
                title="Keluar dari Akun?"
                description="Sesi Anda akan diakhiri. Anda perlu masuk kembali untuk mengakses catatan keuangan pribadi."
                confirmLabel="Ya, Keluar"
                variant="danger"
            />

            {/* Profile & More Settings Bottom Sheet (Mobile) */}
            <BottomSheetModal
                isOpen={isMenuOpen}
                onClose={() => setIsMenuOpen(false)}
                title="Menu & Pengaturan"
                subtitle={auth?.user?.email}
                icon={<User className="h-5 w-5" />}
                maxWidthClass="sm:max-w-md"
            >
                <div className="space-y-4 p-5">
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-base font-bold text-white">
                            {userInitial}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-slate-900">
                                {auth?.user?.name || 'Pengguna'}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                                {auth?.user?.email}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="px-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                            Pengelolaan Keuangan
                        </p>

                        <button
                            type="button"
                            onClick={() => {
                                setIsMenuOpen(false);
                                setIsWalletModalOpen(true);
                            }}
                            className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 transition-all hover:bg-slate-50 active:scale-[0.99]"
                        >
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-brand-50 p-2 text-brand-600">
                                    <Wallet className="h-4 w-4" />
                                </div>
                                <div className="text-left">
                                    <p className="text-sm font-bold text-slate-900">
                                        Kantong & Saldo
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        {accounts.length} dompet/rekening aktif
                                    </p>
                                </div>
                            </div>
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setIsMenuOpen(false);
                                setIsCategoryModalOpen(true);
                            }}
                            className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 transition-all hover:bg-slate-50 active:scale-[0.99]"
                        >
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                                    <Tag className="h-4 w-4" />
                                </div>
                                <div className="text-left">
                                    <p className="text-sm font-bold text-slate-900">
                                        Kategori Transaksi
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        {categories.length} kategori tersedia
                                    </p>
                                </div>
                            </div>
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                        </button>

                        <Link
                            href={budgetsIndex.url()}
                            onClick={() => setIsMenuOpen(false)}
                            className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 transition-all hover:bg-slate-50 active:scale-[0.99]"
                        >
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                                    <PieChart className="h-4 w-4" />
                                </div>
                                <div className="text-left">
                                    <p className="text-sm font-bold text-slate-900">
                                        Anggaran Bulanan
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        Opsional: batas pengeluaran per kategori
                                    </p>
                                </div>
                            </div>
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                        </Link>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setIsMenuOpen(false);
                            setIsLogoutConfirmOpen(true);
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700 transition-colors hover:bg-rose-100"
                    >
                        <LogOut className="h-4 w-4" />
                        <span>Keluar Akun</span>
                    </button>
                </div>
            </BottomSheetModal>

            {/* Desktop Sidebar */}
            <aside className="sticky top-0 z-30 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-5 shadow-sm md:flex lg:w-72">
                <div className="mb-6 flex items-center gap-3 px-2 py-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                        <img src="L.jpg" alt="Logo L" className="rounded-xl" />
                    </div>
                    <div>
                        <span className="text-xl font-bold tracking-tight text-slate-900">
                            Monefy
                        </span>
                        <span className="block text-[11px] font-semibold tracking-wider text-brand-600 uppercase">
                            Personal Finance
                        </span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setIsQuickAddOpen(true)}
                    className="mb-6 flex w-full items-center justify-between rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 active:scale-[0.98]"
                >
                    <div className="flex items-center gap-2.5">
                        <div className="rounded-lg bg-brand-500 p-1">
                            <Plus className="h-4 w-4 text-white" />
                        </div>
                        <span>Catat Transaksi</span>
                    </div>
                    <kbd className="hidden rounded bg-brand-800 px-1.5 py-0.5 font-mono text-[10px] text-brand-100 uppercase lg:inline-flex">
                        T
                    </kbd>
                </button>

                <nav className="flex-1 space-y-1 overflow-y-auto">
                    <p className="mb-2 px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                        Menu Utama
                    </p>
                    {coreNavItems.map((item) => {
                        const active = isActive(item.href);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                prefetch
                                onClick={() => {
                                    if (item.href === dashboard.url()) {
                                        hidePrivacyMode();
                                    }
                                }}
                                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                                    active
                                        ? 'border-l-4 border-brand-600 bg-brand-50 font-semibold text-brand-700'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <Icon
                                    className={`h-5 w-5 ${active ? 'text-brand-600' : 'text-slate-400'}`}
                                />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}

                    <div className="pt-5">
                        <p className="mb-2 px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                            Pengaturan
                        </p>
                        <button
                            type="button"
                            onClick={() => setIsWalletModalOpen(true)}
                            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-900"
                        >
                            <Wallet className="h-5 w-5 text-slate-400" />
                            <span>Kantong & Saldo</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsCategoryModalOpen(true)}
                            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-900"
                        >
                            <Tag className="h-5 w-5 text-slate-400" />
                            <span>Kategori</span>
                        </button>
                        <Link
                            href={budgetsIndex.url()}
                            prefetch
                            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                                isActive(budgetsIndex.url())
                                    ? 'border-l-4 border-brand-600 bg-brand-50 font-semibold text-brand-700'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                        >
                            <PieChart
                                className={`h-5 w-5 ${
                                    isActive(budgetsIndex.url())
                                        ? 'text-brand-600'
                                        : 'text-slate-400'
                                }`}
                            />
                            <span>Anggaran</span>
                        </Link>
                    </div>
                </nav>

                <div className="mt-auto space-y-2 border-t border-slate-200 pt-4">
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
                            {userInitial}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-800">
                                {auth?.user?.name || 'User'}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                                {auth?.user?.email}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={togglePrivacy}
                            title={
                                isHidden
                                    ? 'Tampilkan saldo'
                                    : 'Sembunyikan saldo'
                            }
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                        >
                            {isHidden ? (
                                <EyeOff className="h-4 w-4" />
                            ) : (
                                <Eye className="h-4 w-4" />
                            )}
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsLogoutConfirmOpen(true)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                    >
                        <LogOut className="h-4 w-4" />
                        <span>Keluar Akun</span>
                    </button>
                </div>
            </aside>

            {/* Mobile Top Header */}
            <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md md:hidden">
                <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                        <Sparkles className="h-4 w-4 text-white" />
                    </div>
                    <div className="min-w-0">
                        <span className="block truncate text-sm font-bold tracking-tight text-slate-900">
                            {title}
                        </span>
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                    <button
                        type="button"
                        onClick={togglePrivacy}
                        aria-label={
                            isHidden
                                ? 'Tampilkan nominal'
                                : 'Sembunyikan nominal'
                        }
                        className="rounded-xl p-2 text-slate-500 transition-all hover:bg-slate-100 hover:text-slate-800 active:scale-95"
                    >
                        {isHidden ? (
                            <EyeOff className="h-4 w-4" />
                        ) : (
                            <Eye className="h-4 w-4" />
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsMenuOpen(true)}
                        aria-label="Menu & Profil"
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-brand-200 bg-brand-50 text-xs font-bold text-brand-700 transition-all active:scale-95"
                    >
                        {userInitial}
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 pb-32 md:p-8 md:pb-10 lg:p-10">
                {children}
            </main>

            {/* Mobile Floating Quick Transaction FAB */}
            <button
                type="button"
                onClick={() => setIsQuickAddOpen(true)}
                aria-label="Catat Transaksi"
                className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg ring-4 shadow-brand-600/35 ring-white/80 transition-all hover:bg-brand-700 active:scale-90 md:hidden"
            >
                <Plus className="h-7 w-7 stroke-[2.5]" />
            </button>

            {/* Mobile Bottom Navigation Bar (5 Concise Tabs) */}
            <nav className="pb-safe fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200 bg-white/95 px-1.5 pt-1.5 shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.12)] backdrop-blur-md md:hidden">
                <div className="mx-auto grid max-w-md grid-cols-5 items-center">
                    {coreNavItems.map((item) => {
                        const active = isActive(item.href);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                prefetch
                                onClick={() => {
                                    if (item.href === dashboard.url()) {
                                        hidePrivacyMode();
                                    }
                                }}
                                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition-colors ${
                                    active
                                        ? 'text-brand-600'
                                        : 'text-slate-400 hover:text-slate-600'
                                }`}
                            >
                                <Icon className="h-5 w-5" />
                                <span
                                    className={`text-[11px] ${active ? 'font-bold' : 'font-medium'}`}
                                >
                                    {item.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
