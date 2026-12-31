<?php

namespace App\Http\Controllers;

use App\Http\Requests\MotorItemRequest;
use App\Models\Account;
use App\Models\Category;
use App\Models\MotorItem;
use App\Services\TransactionService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MotorItemController extends Controller
{
    public function __construct(
        protected TransactionService $transactionService
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $now = Carbon::now();
        $today = Carbon::today();
        $monthStart = $now->copy()->startOfMonth()->format('Y-m-d');
        $monthEnd = $now->copy()->endOfMonth()->format('Y-m-d');

        $query = MotorItem::where('user_id', $user->id);

        if ($request->filled('status') && in_array($request->status, ['planned', 'done'], true)) {
            $query->where('status', $request->status);
        }

        if ($request->filled('category_tag') && in_array($request->category_tag, ['service', 'oli', 'ban', 'body', 'pajak', 'lainnya'], true)) {
            $query->where('category_tag', $request->category_tag);
        }

        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where(function ($q) use ($term): void {
                $q->where('name', 'like', $term)
                    ->orWhere('notes', 'like', $term);
            });
        }

        $items = $query->orderByRaw("CASE WHEN status = 'planned' THEN 1 ELSE 2 END")
            ->orderByDesc('completed_date')
            ->orderByRaw('CASE WHEN target_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('target_date')
            ->orderByDesc('id')
            ->get()
            ->toBase()
            ->map(function (MotorItem $item) use ($today): array {
                $estimated = (float) $item->estimated_cost;
                $saved = (float) $item->saved_amount;
                $remaining = max(0.0, $estimated - $saved);
                $pct = $estimated > 0 ? min(100, (int) round(($saved / $estimated) * 100)) : 0;

                $targetDate = $item->target_date ? Carbon::parse($item->target_date) : null;
                $completedDate = $item->completed_date ? Carbon::parse($item->completed_date) : null;
                $daysUntilTarget = $targetDate ? (int) $today->diffInDays($targetDate, false) : null;

                return [
                    'id' => $item->id,
                    'name' => $item->name,
                    'category_tag' => $item->category_tag,
                    'estimated_cost' => $estimated,
                    'saved_amount' => $saved,
                    'remaining_amount' => $remaining,
                    'percentage' => $pct,
                    'target_date' => $targetDate?->format('Y-m-d'),
                    'target_date_formatted' => $targetDate?->translatedFormat('d M Y'),
                    'completed_date' => $completedDate?->format('Y-m-d'),
                    'completed_date_formatted' => $completedDate?->translatedFormat('d M Y'),
                    'days_until_target' => $daysUntilTarget,
                    'is_overdue' => $item->status === 'planned' && $daysUntilTarget !== null && $daysUntilTarget < 0,
                    'odometer' => $item->odometer,
                    'status' => $item->status,
                    'notes' => $item->notes,
                    'account_id' => $item->account_id,
                    'transaction_id' => $item->transaction_id,
                ];
            });

        $allUserItems = MotorItem::where('user_id', $user->id)->get();
        $plannedItems = $allUserItems->where('status', 'planned');
        $doneItems = $allUserItems->where('status', 'done');

        $plannedEstimatedTotal = (float) $plannedItems->sum('estimated_cost');
        $plannedSavedTotal = (float) $plannedItems->sum('saved_amount');

        $doneSpentThisMonth = (float) $doneItems
            ->filter(function (MotorItem $item) use ($monthStart, $monthEnd): bool {
                if (! $item->completed_date) {
                    return false;
                }
                $dateStr = Carbon::parse($item->completed_date)->format('Y-m-d');

                return $dateStr >= $monthStart && $dateStr <= $monthEnd;
            })
            ->sum('estimated_cost');

        $latestOil = $doneItems
            ->where('category_tag', 'oli')
            ->sortByDesc(fn (MotorItem $item): string => ($item->completed_date ? Carbon::parse($item->completed_date)->format('Y-m-d') : '').'-'.str_pad((string) $item->id, 10, '0', STR_PAD_LEFT))
            ->first();

        $lastOilChange = null;
        if ($latestOil) {
            $oilDate = $latestOil->completed_date ? Carbon::parse($latestOil->completed_date) : null;
            $lastOilChange = [
                'name' => $latestOil->name,
                'completed_date_formatted' => $oilDate?->translatedFormat('d M Y'),
                'odometer' => $latestOil->odometer,
                'days_ago' => $oilDate ? (int) $oilDate->diffInDays($today) : null,
            ];
        }

        $accounts = Account::where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name', 'type', 'color', 'icon', 'current_balance']);

        $expenseCategories = Category::where('user_id', $user->id)
            ->where('type', 'expense')
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'color', 'icon']);

        return Inertia::render('motor/index', [
            'items' => $items,
            'accounts' => $accounts,
            'expenseCategories' => $expenseCategories,
            'summary' => [
                'plannedCount' => $plannedItems->count(),
                'plannedEstimatedTotal' => $plannedEstimatedTotal,
                'plannedSavedTotal' => $plannedSavedTotal,
                'plannedRemainingTotal' => max(0.0, $plannedEstimatedTotal - $plannedSavedTotal),
                'doneCount' => $doneItems->count(),
                'doneSpentThisMonth' => $doneSpentThisMonth,
                'doneSpentTotal' => (float) $doneItems->sum('estimated_cost'),
                'lastOilChange' => $lastOilChange,
            ],
            'filters' => $request->only(['status', 'category_tag', 'search']),
        ]);
    }

    public function store(MotorItemRequest $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $status = $data['status'];
        $estimatedCost = (float) $data['estimated_cost'];
        $savedAmount = $status === 'done'
            ? $estimatedCost
            : min($estimatedCost, (float) ($data['saved_amount'] ?? 0));

        DB::transaction(function () use ($user, $data, $status, $estimatedCost, $savedAmount): void {
            $transactionId = null;

            if ($status === 'done' && ! empty($data['account_id'])) {
                $txNote = 'Motor: '.$data['name'];
                if (! empty($data['odometer'])) {
                    $txNote .= ' ('.number_format((int) $data['odometer'], 0, ',', '.').' km)';
                }

                $tx = $this->transactionService->createTransaction($user, [
                    'type' => 'expense',
                    'account_id' => (int) $data['account_id'],
                    'category_id' => ! empty($data['expense_category_id']) ? (int) $data['expense_category_id'] : null,
                    'amount' => $estimatedCost,
                    'transaction_date' => $data['completed_date'],
                    'notes' => $txNote,
                ]);

                $transactionId = $tx->id;
            }

            MotorItem::create([
                'user_id' => $user->id,
                'name' => $data['name'],
                'category_tag' => $data['category_tag'],
                'estimated_cost' => $estimatedCost,
                'saved_amount' => $savedAmount,
                'target_date' => $status === 'planned' ? ($data['target_date'] ?? null) : null,
                'completed_date' => $status === 'done' ? $data['completed_date'] : null,
                'odometer' => $data['odometer'] ?? null,
                'status' => $status,
                'notes' => $data['notes'] ?? null,
                'account_id' => $data['account_id'] ?? null,
                'transaction_id' => $transactionId,
            ]);
        });

        $msg = $status === 'done'
            ? 'Catatan perawatan motor berhasil disimpan!'
            : 'Target perawatan motor berhasil ditambahkan!';

        return back()->with('success', $msg);
    }

    public function update(MotorItemRequest $request, MotorItem $motorItem): RedirectResponse
    {
        if ($motorItem->user_id !== $request->user()->id) {
            abort(403);
        }

        $data = $request->validated();
        $status = $data['status'];
        $estimatedCost = (float) $data['estimated_cost'];
        $savedAmount = $status === 'done'
            ? $estimatedCost
            : min($estimatedCost, (float) ($data['saved_amount'] ?? $motorItem->saved_amount));

        $motorItem->update([
            'name' => $data['name'],
            'category_tag' => $data['category_tag'],
            'estimated_cost' => $estimatedCost,
            'saved_amount' => $savedAmount,
            'target_date' => $status === 'planned' ? ($data['target_date'] ?? null) : null,
            'completed_date' => $status === 'done' ? $data['completed_date'] : null,
            'odometer' => $data['odometer'] ?? null,
            'status' => $status,
            'notes' => $data['notes'] ?? null,
        ]);

        return back()->with('success', 'Data motor berhasil diperbarui!');
    }

    public function fund(Request $request, MotorItem $motorItem): RedirectResponse
    {
        if ($motorItem->user_id !== $request->user()->id) {
            abort(403);
        }

        $user = $request->user();

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'action' => ['nullable', 'string', 'in:deposit,withdraw'],
            'account_id' => [
                'nullable',
                Rule::exists('accounts', 'id')->where('user_id', $user->id),
            ],
        ]);

        $amount = (float) $validated['amount'];
        $action = $validated['action'] ?? 'deposit';

        if ($action === 'withdraw' && $amount > (float) $motorItem->saved_amount + 0.001) {
            throw ValidationException::withMessages([
                'amount' => 'Nominal penarikan melebihi dana yang disisihkan.',
            ]);
        }

        DB::transaction(function () use ($motorItem, $user, $amount, $action, $validated): void {
            $newSaved = $action === 'withdraw'
                ? max(0.0, (float) $motorItem->saved_amount - $amount)
                : min((float) $motorItem->estimated_cost, (float) $motorItem->saved_amount + $amount);

            $motorItem->update([
                'saved_amount' => $newSaved,
            ]);

            if (! empty($validated['account_id'])) {
                $isWithdraw = $action === 'withdraw';
                $this->transactionService->createTransaction($user, [
                    'type' => $isWithdraw ? 'income' : 'expense',
                    'account_id' => (int) $validated['account_id'],
                    'amount' => $amount,
                    'transaction_date' => Carbon::now()->format('Y-m-d'),
                    'notes' => $isWithdraw
                        ? "Tarik dana motor: {$motorItem->name}"
                        : "Sisihkan dana motor: {$motorItem->name}",
                ]);
            }
        });

        return back()->with('success', $action === 'withdraw'
            ? 'Dana target motor berhasil ditarik.'
            : 'Dana berhasil disisihkan untuk target motor!');
    }

    public function complete(Request $request, MotorItem $motorItem): RedirectResponse
    {
        if ($motorItem->user_id !== $request->user()->id) {
            abort(403);
        }

        $user = $request->user();

        $validated = $request->validate([
            'completed_date' => ['required', 'date'],
            'actual_cost' => ['required', 'numeric', 'gt:0'],
            'odometer' => ['nullable', 'integer', 'min:0', 'max:9999999'],
            'notes' => ['nullable', 'string', 'max:500'],
            'account_id' => [
                'nullable',
                Rule::exists('accounts', 'id')->where('user_id', $user->id),
            ],
            'expense_category_id' => [
                'nullable',
                Rule::exists('categories', 'id')
                    ->where('user_id', $user->id)
                    ->where('type', 'expense'),
            ],
        ]);

        $actualCost = (float) $validated['actual_cost'];

        DB::transaction(function () use ($motorItem, $user, $validated, $actualCost): void {
            $transactionId = $motorItem->transaction_id;

            if (! empty($validated['account_id'])) {
                $txNote = 'Motor: '.$motorItem->name;
                if (! empty($validated['odometer'])) {
                    $txNote .= ' ('.number_format((int) $validated['odometer'], 0, ',', '.').' km)';
                }

                $tx = $this->transactionService->createTransaction($user, [
                    'type' => 'expense',
                    'account_id' => (int) $validated['account_id'],
                    'category_id' => ! empty($validated['expense_category_id']) ? (int) $validated['expense_category_id'] : null,
                    'amount' => $actualCost,
                    'transaction_date' => $validated['completed_date'],
                    'notes' => $txNote,
                ]);
                $transactionId = $tx->id;
            }

            $motorItem->update([
                'estimated_cost' => $actualCost,
                'saved_amount' => $actualCost,
                'status' => 'done',
                'completed_date' => $validated['completed_date'],
                'odometer' => $validated['odometer'] ?? $motorItem->odometer,
                'notes' => $validated['notes'] ?? $motorItem->notes,
                'account_id' => $validated['account_id'] ?? $motorItem->account_id,
                'transaction_id' => $transactionId,
            ]);
        });

        return back()->with('success', "{$motorItem->name} selesai dicatat pada ".Carbon::parse($validated['completed_date'])->translatedFormat('d M Y').'!');
    }

    public function destroy(Request $request, MotorItem $motorItem): RedirectResponse
    {
        if ($motorItem->user_id !== $request->user()->id) {
            abort(403);
        }

        $motorItem->delete();

        return back()->with('success', 'Catatan motor berhasil dihapus.');
    }
}
