import { useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'monefy_theme';
const THEME_EVENT = 'monefy:theme-changed';
const DARK_THEME_COLOR = '#141518';
const LIGHT_THEME_COLOR = '#ffffff';

function readStoredTheme(): ThemeMode {
    if (typeof window === 'undefined') return 'dark';
    try {
        return window.localStorage.getItem(STORAGE_KEY) === 'light'
            ? 'light'
            : 'dark';
    } catch {
        return 'dark';
    }
}

export function applyTheme(theme: ThemeMode): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (theme === 'dark') {
        root.classList.add('dark');
    } else {
        root.classList.remove('dark');
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        meta.setAttribute(
            'content',
            theme === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR,
        );
    }
}

export function setAppTheme(theme: ThemeMode): void {
    applyTheme(theme);
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
        // Ignore storage write errors in restricted browsing modes
    }
    window.dispatchEvent(
        new CustomEvent<ThemeMode>(THEME_EVENT, { detail: theme }),
    );
}

export function useTheme() {
    const [theme, setThemeState] = useState<ThemeMode>(readStoredTheme);

    useEffect(() => {
        applyTheme(readStoredTheme());

        const handleSync = (e: Event) => {
            const custom = e as CustomEvent<ThemeMode>;
            setThemeState(custom.detail);
            applyTheme(custom.detail);
        };

        const handleStorage = (e: StorageEvent) => {
            if (e.key === STORAGE_KEY) {
                const next: ThemeMode = e.newValue === 'light' ? 'light' : 'dark';
                setThemeState(next);
                applyTheme(next);
            }
        };

        window.addEventListener(THEME_EVENT, handleSync);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener(THEME_EVENT, handleSync);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    const setTheme = (next: ThemeMode) => {
        setThemeState(next);
        setAppTheme(next);
    };

    const toggleTheme = () => {
        setTheme(theme === 'dark' ? 'light' : 'dark');
    };

    return {
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
    };
}
