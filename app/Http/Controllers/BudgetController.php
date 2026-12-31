<?php

namespace App\Http\Controllers;

use App\Http\Requests\BudgetRequest;
use App\Models\Account;
use App\Models\Budget;
use App\Models\Category;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BudgetController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $period = (string) $request->query('period', Carbon::now()->format('Y-m'));
        $date = Carbon::createFromFormat('Y-m', $period) ?: Carbon::now();
        $period = $date->format('Y-m');
        $startOfMonth = $date->copy()->startOfMonth()->format('Y-m-d');
        $endOfMonth = $date->copy()->endOfMonth()->format('Y-m-d');

        $spentByCategory = Transaction::where('user_id', $user->id)
            ->where('type', 'expense')
            ->whereNotNull('category_id')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->selectRaw('category_id, SUM(amount) as total_spent')
            ->groupBy('category_id')
            ->pluck('total_spent', 'category_id');

        $budgets = Budget::where('user_id', $user->id)
            ->where('period', $period)
            ->with('category:id,name,color,icon')
            ->get()
            ->map(function (Budget $b) use ($spentByCategory): array {
                $spent = (float) ($spentByCategory[$b->category_id] ?? 0);
                $limit = (float) $b->monthly_limit;
                $pct = $limit > 0 ? round(($spent / $limit) * 100, 1) : 0;

                return [
                    'id' => $b->id,
                    'category_id' => $b->category_id,
                    'category' => $b->category,
                    'monthly_limit' => $limit,
                    'spent' => $spent,
                    'remaining' => max(0.0, $limit - $spent),
                    'percentage' => $pct,
                    'period' => $b->period,
                ];
            });

        $categories = Category::where('user_id', $user->id)
            ->where('type', 'expense')
            ->orderBy('name')
            ->get(['id', 'name', 'color', 'icon']);

        $totalWalletBalance = (float) Account::where('user_id', $user->id)
            ->where('is_active', true)
            ->sum('current_balance');

        return Inertia::render('budgets/index', [
            'budgets' => $budgets,
            'categories' => $categories,
            'currentPeriod' => $period,
            'totalWalletBalance' => $totalWalletBalance,
        ]);
    }

    public function store(BudgetRequest $request): RedirectResponse
    {
        $user = $request->user();

        Budget::updateOrCreate(
            [
                'user_id' => $user->id,
                'category_id' => $request->category_id,
                'period' => $request->period,
            ],
            [
                'monthly_limit' => $request->monthly_limit,
            ]
        );

        return back()->with('success', 'Anggaran bulanan berhasil disimpan!');
    }

    public function destroy(Request $request, Budget $budget): RedirectResponse
    {
        if ($budget->user_id !== $request->user()->id) {
            abort(403);
        }

        $budget->delete();

        return back()->with('success', 'Anggaran berhasil dihapus.');
    }
}
