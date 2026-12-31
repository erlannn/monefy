import { useEffect, useState } from 'react';

const STORAGE_KEY = 'monefy_privacy_hidden';
const PRIVACY_EVENT = 'monefy:privacy-changed';

export function hidePrivacyMode(): void {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEY, '1');
    window.dispatchEvent(
        new CustomEvent<boolean>(PRIVACY_EVENT, { detail: true }),
    );
}

export function usePrivacyMode(autoHideOnMount = false) {
    const [isHidden, setIsHidden] = useState<boolean>(() => {
        if (autoHideOnMount) return true;
        if (typeof window === 'undefined') return true;
        return window.localStorage.getItem(STORAGE_KEY) !== '0';
    });

    useEffect(() => {
        const handleSync = (e: Event) => {
            const custom = e as CustomEvent<boolean>;
            setIsHidden(custom.detail);
        };

        window.addEventListener(PRIVACY_EVENT, handleSync);
        if (autoHideOnMount) {
            hidePrivacyMode();
        }
        return () => window.removeEventListener(PRIVACY_EVENT, handleSync);
    }, [autoHideOnMount]);

    const togglePrivacy = () => {
        const next = !isHidden;
        setIsHidden(next);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
            window.dispatchEvent(
                new CustomEvent<boolean>(PRIVACY_EVENT, { detail: next }),
            );
        }
    };

    const hidePrivacy = () => {
        setIsHidden(true);
        hidePrivacyMode();
    };

    const maskAmount = (formatted: string) =>
        isHidden ? 'Rp ••••••' : formatted;

    return { isHidden, togglePrivacy, hidePrivacy, maskAmount };
}
