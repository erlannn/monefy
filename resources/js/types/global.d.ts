import type { Auth } from '@/types/auth';
import type { AccountItem, CategoryItem } from '@/types/finance';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            sharedAccounts: AccountItem[];
            sharedCategories: CategoryItem[];
            flash: {
                success?: string | null;
                error?: string | null;
            };
            [key: string]: unknown;
        };
    }
}
