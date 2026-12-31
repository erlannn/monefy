<?php

namespace App\Http\Controllers;

use App\Http\Requests\TransactionRequest;
use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use App\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    public function __construct(
        protected TransactionService $transactionService
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = Transaction::where('user_id', $user->id)
            ->with(['account:id,name,color,icon', 'toAccount:id,name,color,icon', 'category:id,name,color,icon']);

        if ($request->filled('type') && in_array($request->type, ['income', 'expense', 'transfer'], true)) {
            $query->where('type', $request->type);
        }

        if ($request->filled('account_id')) {
            $accountId = (int) $request->account_id;
            $query->where(function ($q) use ($accountId): void {
                $q->where('account_id', $accountId)
                    ->orWhere('to_account_id', $accountId);
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', (int) $request->category_id);
        }

        if ($request->filled('start_date')) {
            $query->whereDate('transaction_date', '>=', (string) $request->start_date);
        }

        if ($request->filled('end_date')) {
            $query->whereDate('transaction_date', '<=', (string) $request->end_date);
        }

        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where(function ($q) use ($term): void {
                $q->where('notes', 'like', $term)
                    ->orWhereHas('category', function ($cq) use ($term): void {
                        $cq->where('name', 'like', $term);
                    })
                    ->orWhereHas('account', function ($aq) use ($term): void {
                        $aq->where('name', 'like', $term);
                    });
            });
        }

        $summaryRows = (clone $query)
            ->selectRaw('type, SUM(amount) as total_amount')
            ->groupBy('type')
            ->pluck('total_amount', 'type');

        $filteredIncome = (float) ($summaryRows['income'] ?? 0);
        $filteredExpense = (float) ($summaryRows['expense'] ?? 0);

        $transactions = $query->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->paginate(15)
            ->withQueryString();

        $accounts = Account::where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name', 'type', 'color', 'icon', 'current_balance']);

        $categories = Category::where('user_id', $user->id)
            ->orderBy('type')
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'color', 'icon']);

        return Inertia::render('transactions/index', [
            'transactions' => $transactions,
            'accounts' => $accounts,
            'categories' => $categories,
            'summary' => [
                'income' => $filteredIncome,
                'expense' => $filteredExpense,
                'net' => $filteredIncome - $filteredExpense,
            ],
            'filters' => $request->only(['type', 'account_id', 'category_id', 'start_date', 'end_date', 'search']),
        ]);
    }

    public function store(TransactionRequest $request): RedirectResponse
    {
        $this->transactionService->createTransaction($request->user(), $request->validated());

        return back()->with('success', 'Transaksi berhasil dicatat!');
    }

    public function update(TransactionRequest $request, Transaction $transaction): RedirectResponse
    {
        if ($transaction->user_id !== $request->user()->id) {
            abort(403);
        }

        $this->transactionService->updateTransaction($request->user(), $transaction, $request->validated());

        return back()->with('success', 'Transaksi berhasil diperbarui dan saldo disesuaikan!');
    }

    public function destroy(Request $request, Transaction $transaction): RedirectResponse
    {
        if ($transaction->user_id !== $request->user()->id) {
            abort(403);
        }

        $this->transactionService->deleteTransaction($transaction);

        return back()->with('success', 'Transaksi berhasil dihapus dan saldo telah dipulihkan.');
    }
}
