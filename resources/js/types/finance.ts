export interface AccountItem {
    id: number;
    name: string;
    type: string;
    initial_balance?: number;
    current_balance: number;
    color: string;
    icon: string;
    account_number?: string | null;
}

export interface CategoryItem {
    id: number;
    name: string;
    type: string;
    color: string;
    icon: string;
}

export interface TransactionItem {
    id: number;
    type: 'income' | 'expense' | 'transfer';
    amount: number;
    transaction_date: string;
    notes?: string | null;
    account_id?: number;
    to_account_id?: number | null;
    category_id?: number | null;
    account?: { id: number; name: string; color: string; icon: string } | null;
    to_account?: {
        id: number;
        name: string;
        color: string;
        icon: string;
    } | null;
    toAccount?: {
        id: number;
        name: string;
        color: string;
        icon: string;
    } | null;
    category?: { id: number; name: string; color: string; icon: string } | null;
}

export interface DebtItem {
    id: number;
    type: 'debt' | 'receivable';
    person_name: string;
    amount: number;
    paid_amount: number;
    remaining_amount: number;
    percentage: number;
    due_date?: string | null;
    due_date_formatted?: string | null;
    days_until_due?: number | null;
    is_overdue?: boolean;
    notes?: string | null;
    status: 'unpaid' | 'partially_paid' | 'paid';
}

export interface SavingGoalItem {
    id: number;
    name: string;
    target_amount: number;
    current_amount: number;
    remaining_amount?: number;
    target_date?: string | null;
    target_date_formatted?: string | null;
    days_left?: number | null;
    monthly_recommended?: number | null;
    icon: string;
    color: string;
    status: string;
    percentage: number;
}

export interface BudgetItem {
    id: number;
    category_id: number;
    category?: { id: number; name: string; color: string; icon: string } | null;
    monthly_limit: number;
    spent: number;
    remaining: number;
    percentage: number;
    period?: string;
}

export interface MotorItemData {
    id: number;
    name: string;
    category_tag: string;
    estimated_cost: number;
    saved_amount: number;
    remaining_amount: number;
    percentage: number;
    target_date?: string | null;
    target_date_formatted?: string | null;
    completed_date?: string | null;
    completed_date_formatted?: string | null;
    days_until_target?: number | null;
    is_overdue?: boolean;
    odometer?: number | null;
    status: string;
    notes?: string | null;
    account_id?: number | null;
    transaction_id?: number | null;
}

export interface MotorLastOilChange {
    name: string;
    completed_date_formatted?: string | null;
    odometer?: number | null;
    days_ago?: number | null;
}
