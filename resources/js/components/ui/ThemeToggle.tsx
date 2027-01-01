import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

interface ThemeToggleProps {
    fullWidth?: boolean;
}

export function ThemeToggle({ fullWidth = false }: ThemeToggleProps) {
    const { theme, setTheme } = useTheme();
    const isDark = theme === 'dark';

    return (
        <div
            role="group"
            aria-label="Pilih tema tampilan"
            className={`grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-dark-border dark:bg-dark-elevated ${
                fullWidth ? 'w-full' : 'shrink-0'
            }`}
        >
            <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={isDark}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                    isDark
                        ? 'bg-white text-brand-700 shadow-xs dark:bg-dark-card dark:text-brand-400'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
            >
                <Moon className="h-3.5 w-3.5" />
                <span>Gelap</span>
            </button>
            <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={!isDark}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                    !isDark
                        ? 'bg-white text-amber-600 shadow-xs dark:bg-dark-card dark:text-amber-400'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
            >
                <Sun className="h-3.5 w-3.5" />
                <span>Terang</span>
            </button>
        </div>
    );
}
