<?php

namespace App\Http\Controllers;

use App\Http\Requests\DebtRequest;
use App\Models\Account;
use App\Models\Debt;
use App\Services\TransactionService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DebtController extends Controller
{
    public function __construct(
        protected TransactionService $transactionService
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $today = Carbon::today();

        $query = Debt::where('user_id', $user->id);

        if ($request->filled('type') && in_array($request->type, ['debt', 'receivable'], true)) {
            $query->where('type', $request->type);
        }

        if ($request->filled('status') && in_array($request->status, ['unpaid', 'partially_paid', 'paid'], true)) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where(function ($q) use ($term): void {
                $q->where('person_name', 'like', $term)
                    ->orWhere('notes', 'like', $term);
            });
        }

        $debts = $query->orderByRaw("CASE WHEN status = 'paid' THEN 2 ELSE 1 END")
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('due_date')
            ->orderByDesc('id')
            ->get()
            ->toBase()
            ->map(function (Debt $d) use ($today): array {
                $amount = (float) $d->amount;
                $paid = (float) $d->paid_amount;
                $remaining = max(0.0, $amount - $paid);
                $pct = $amount > 0 ? min(100, (int) round(($paid / $amount) * 100)) : 0;
                $dueDate = $d->due_date ? Carbon::parse($d->due_date) : null;
                $daysUntilDue = $dueDate ? (int) $today->diffInDays($dueDate, false) : null;

                return [
                    'id' => $d->id,
                    'type' => $d->type,
                    'person_name' => $d->person_name,
                    'amount' => $amount,
                    'paid_amount' => $paid,
                    'remaining_amount' => $remaining,
                    'percentage' => $pct,
                    'due_date' => $dueDate?->format('Y-m-d'),
                    'due_date_formatted' => $dueDate?->translatedFormat('d M Y'),
                    'days_until_due' => $daysUntilDue,
                    'is_overdue' => $d->status !== 'paid' && $daysUntilDue !== null && $daysUntilDue < 0,
                    'notes' => $d->notes,
                    'status' => $d->status,
                ];
            });

        $allUserDebts = Debt::where('user_id', $user->id)
            ->get(['type', 'amount', 'paid_amount', 'status']);

        $totalHutang = (float) $allUserDebts->where('type', 'debt')->sum('amount');
        $sisaHutang = (float) $allUserDebts->where('type', 'debt')->where('status', '!=', 'paid')->sum(
            fn (Debt $d): float => max(0.0, (float) $d->amount - (float) $d->paid_amount)
        );

        $totalPiutang = (float) $allUserDebts->where('type', 'receivable')->sum('amount');
        $sisaPiutang = (float) $allUserDebts->where('type', 'receivable')->where('status', '!=', 'paid')->sum(
            fn (Debt $d): float => max(0.0, (float) $d->amount - (float) $d->paid_amount)
        );

        $accounts = Account::where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name', 'type', 'color', 'icon', 'current_balance']);

        return Inertia::render('debts/index', [
            'debts' => $debts,
            'accounts' => $accounts,
            'summary' => [
                'totalHutang' => $totalHutang,
                'sisaHutang' => $sisaHutang,
                'totalPiutang' => $totalPiutang,
                'sisaPiutang' => $sisaPiutang,
            ],
            'filters' => $request->only(['type', 'status', 'search']),
        ]);
    }

    public function store(DebtRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['paid_amount'] = (float) ($data['paid_amount'] ?? 0);
        $data['status'] = $this->resolveStatus((float) $data['amount'], $data['paid_amount']);

        Debt::create($data);

        $label = $data['type'] === 'debt' ? 'Hutang' : 'Piutang';

        return back()->with('success', "Catatan {$label} baru berhasil ditambahkan!");
    }

    public function update(DebtRequest $request, Debt $debt): RedirectResponse
    {
        if ($debt->user_id !== $request->user()->id) {
            abort(403);
        }

        $data = $request->validated();
        $paidAmount = (float) ($data['paid_amount'] ?? $debt->paid_amount);
        $data['paid_amount'] = $paidAmount;
        $data['status'] = $this->resolveStatus((float) $data['amount'], $paidAmount);

        $debt->update($data);

        return back()->with('success', 'Data hutang/piutang berhasil diperbarui!');
    }

    public function pay(Request $request, Debt $debt): RedirectResponse
    {
        if ($debt->user_id !== $request->user()->id) {
            abort(403);
        }

        $user = $request->user();

        $validated = $request->validate([
            'payment_amount' => ['required', 'numeric', 'gt:0'],
            'account_id' => [
                'nullable',
                Rule::exists('accounts', 'id')->where('user_id', $user->id),
            ],
        ]);

        $paymentAmount = (float) $validated['payment_amount'];
        $remaining = max(0.0, (float) $debt->amount - (float) $debt->paid_amount);

        if ($remaining <= 0) {
            throw ValidationException::withMessages([
                'payment_amount' => 'Catatan ini sudah lunas sepenuhnya.',
            ]);
        }

        if ($paymentAmount > $remaining + 0.001) {
            throw ValidationException::withMessages([
                'payment_amount' => 'Nominal pembayaran melebihi sisa tagihan sebesar Rp '.number_format($remaining, 0, ',', '.').'.',
            ]);
        }

        DB::transaction(function () use ($debt, $user, $paymentAmount, $validated): void {
            $newPaid = min((float) $debt->amount, (float) $debt->paid_amount + $paymentAmount);
            $status = $this->resolveStatus((float) $debt->amount, $newPaid);

            $debt->update([
                'paid_amount' => $newPaid,
                'status' => $status,
            ]);

            if (! empty($validated['account_id'])) {
                $isDebt = $debt->type === 'debt';
                $this->transactionService->createTransaction($user, [
                    'type' => $isDebt ? 'expense' : 'income',
                    'account_id' => (int) $validated['account_id'],
                    'amount' => $paymentAmount,
                    'transaction_date' => Carbon::now()->format('Y-m-d'),
                    'notes' => $isDebt
                        ? "Cicilan hutang: {$debt->person_name}"
                        : "Pelunasan piutang: {$debt->person_name}",
                ]);
            }
        });

        $label = $debt->type === 'debt' ? 'pembayaran hutang' : 'pelunasan piutang';

        return back()->with('success', "Catatan {$label} sebesar Rp ".number_format($paymentAmount, 0, ',', '.').' berhasil disimpan!');
    }

    public function destroy(Request $request, Debt $debt): RedirectResponse
    {
        if ($debt->user_id !== $request->user()->id) {
            abort(403);
        }

        $debt->delete();

        return back()->with('success', 'Catatan pinjaman berhasil dihapus.');
    }

    protected function resolveStatus(float $amount, float $paidAmount): string
    {
        if ($paidAmount >= $amount) {
            return 'paid';
        }

        if ($paidAmount > 0) {
            return 'partially_paid';
        }

        return 'unpaid';
    }
}
