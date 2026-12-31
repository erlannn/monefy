<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $now = Carbon::now();
        $today = Carbon::today();

        $period = $request->query('period', 'this_month');
        if (! in_array($period, ['this_month', 'this_week', 'last_month'], true)) {
            $period = 'this_month';
        }

        [$rangeStart, $rangeEnd, $periodLabel] = match ($period) {
            'this_week' => [
                $today->copy()->subDays(6)->format('Y-m-d'),
                $today->format('Y-m-d'),
                '7 Hari Terakhir',
            ],
            'last_month' => [
                $now->copy()->subMonthNoOverflow()->startOfMonth()->format('Y-m-d'),
                $now->copy()->subMonthNoOverflow()->endOfMonth()->format('Y-m-d'),
                $now->copy()->subMonthNoOverflow()->translatedFormat('F Y'),
            ],
            default => [
                $now->copy()->startOfMonth()->format('Y-m-d'),
                $now->copy()->endOfMonth()->format('Y-m-d'),
                $now->copy()->translatedFormat('F Y'),
            ],
        };

        $monthEnd = $now->copy()->endOfMonth()->format('Y-m-d');

        // Accounts
        $accounts = Account::where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name', 'type', 'initial_balance', 'current_balance', 'color', 'icon', 'account_number']);

        $netWorth = (float) $accounts->sum('current_balance');

        // Period Cashflow Metrics
        $periodTotals = Transaction::where('user_id', $user->id)
            ->whereIn('type', ['income', 'expense'])
            ->whereBetween('transaction_date', [$rangeStart, $rangeEnd])
            ->selectRaw('type, SUM(amount) as total_amount')
            ->groupBy('type')
            ->pluck('total_amount', 'type');

        $incomeThisMonth = (float) ($periodTotals['income'] ?? 0);
        $expenseThisMonth = (float) ($periodTotals['expense'] ?? 0);
        $savingsThisMonth = $incomeThisMonth - $expenseThisMonth;
        $savingsRate = $incomeThisMonth > 0 ? round(($savingsThisMonth / $incomeThisMonth) * 100, 1) : 0;

        // Recent Transactions (10 latest for quick filter on mobile dashboard)
        $recentTransactions = Transaction::where('user_id', $user->id)
            ->with(['account:id,name,color,icon', 'toAccount:id,name,color,icon', 'category:id,name,color,icon'])
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->limit(10)
            ->get();

        // Expense By Category (For Interactive Donut Chart)
        $expenseByCategory = Transaction::where('transactions.user_id', $user->id)
            ->where('transactions.type', 'expense')
            ->whereBetween('transactions.transaction_date', [$rangeStart, $rangeEnd])
            ->join('categories', 'transactions.category_id', '=', 'categories.id')
            ->select(
                'categories.id',
                'categories.name',
                'categories.color',
                'categories.icon',
                DB::raw('SUM(transactions.amount) as total')
            )
            ->groupBy('categories.id', 'categories.name', 'categories.color', 'categories.icon')
            ->orderByDesc('total')
            ->get()
            ->map(function ($item) use ($expenseThisMonth): array {
                /** @var object{id: int, name: string, color: string, icon: string, total: string|int|float} $item */
                $total = (float) $item->total;

                return [
                    'id' => (int) $item->id,
                    'name' => (string) $item->name,
                    'color' => (string) $item->color,
                    'icon' => (string) $item->icon,
                    'total' => $total,
                    'percentage' => $expenseThisMonth > 0 ? round(($total / $expenseThisMonth) * 100, 1) : 0,
                ];
            });

        // 6-Month Cashflow Trend (Single aggregated query)
        $sixMonthsStart = $now->copy()->subMonthsNoOverflow(5)->startOfMonth()->format('Y-m-d');
        $trendTransactions = Transaction::where('user_id', $user->id)
            ->whereIn('type', ['income', 'expense'])
            ->whereBetween('transaction_date', [$sixMonthsStart, $monthEnd])
            ->get(['type', 'amount', 'transaction_date']);

        $trendBuckets = [];
        foreach ($trendTransactions as $tx) {
            $monthKey = Carbon::parse($tx->transaction_date)->format('Y-m');
            if (! isset($trendBuckets[$monthKey])) {
                $trendBuckets[$monthKey] = ['income' => 0.0, 'expense' => 0.0];
            }
            if ($tx->type === 'income') {
                $trendBuckets[$monthKey]['income'] += (float) $tx->amount;
            } elseif ($tx->type === 'expense') {
                $trendBuckets[$monthKey]['expense'] += (float) $tx->amount;
            }
        }

        $monthlyTrends = [];
        for ($i = 5; $i >= 0; $i--) {
            $monthDate = $now->copy()->subMonthsNoOverflow($i);
            $key = $monthDate->format('Y-m');
            $monthlyTrends[] = [
                'month' => $monthDate->translatedFormat('M'),
                'fullMonth' => $monthDate->translatedFormat('F Y'),
                'income' => $trendBuckets[$key]['income'] ?? 0.0,
                'expense' => $trendBuckets[$key]['expense'] ?? 0.0,
            ];
        }

        // Categories for quick transaction modal
        $categories = Category::where('user_id', $user->id)
            ->orderBy('type')
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'color', 'icon']);

        return Inertia::render('dashboard', [
            'period' => $period,
            'periodLabel' => $periodLabel,
            'metrics' => [
                'netWorth' => $netWorth,
                'incomeThisMonth' => $incomeThisMonth,
                'expenseThisMonth' => $expenseThisMonth,
                'savingsThisMonth' => $savingsThisMonth,
                'savingsRate' => $savingsRate,
            ],
            'accounts' => $accounts,
            'recentTransactions' => $recentTransactions,
            'expenseByCategory' => $expenseByCategory,
            'monthlyTrends' => $monthlyTrends,
            'categories' => $categories,
        ]);
    }
}
