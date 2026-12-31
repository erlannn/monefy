<?php

namespace App\Http\Controllers;

use App\Http\Requests\SavingGoalRequest;
use App\Models\Account;
use App\Models\SavingGoal;
use App\Services\TransactionService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SavingGoalController extends Controller
{
    public function __construct(
        protected TransactionService $transactionService
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $today = Carbon::today();

        $goals = SavingGoal::where('user_id', $user->id)
            ->orderByRaw("CASE WHEN status = 'achieved' THEN 2 ELSE 1 END")
            ->orderByDesc('current_amount')
            ->get()
            ->toBase()
            ->map(function (SavingGoal $goal) use ($today): array {
                $target = (float) $goal->target_amount;
                $current = (float) $goal->current_amount;
                $remaining = max(0.0, $target - $current);
                $pct = $target > 0 ? min(100, round(($current / $target) * 100, 1)) : 0;

                $targetDate = $goal->target_date ? Carbon::parse($goal->target_date) : null;
                $daysLeft = $targetDate ? (int) $today->diffInDays($targetDate, false) : null;
                $monthlyRecommended = null;
                if ($remaining > 0 && $daysLeft !== null && $daysLeft > 0) {
                    $monthsLeft = max(1, (int) ceil($daysLeft / 30));
                    $monthlyRecommended = (int) ceil($remaining / $monthsLeft);
                }

                return [
                    'id' => $goal->id,
                    'name' => $goal->name,
                    'target_amount' => $target,
                    'current_amount' => $current,
                    'remaining_amount' => $remaining,
                    'target_date' => $targetDate?->format('Y-m-d'),
                    'target_date_formatted' => $targetDate?->translatedFormat('d M Y'),
                    'days_left' => $daysLeft,
                    'monthly_recommended' => $monthlyRecommended,
                    'icon' => $goal->icon,
                    'color' => $goal->color,
                    'status' => $goal->status,
                    'percentage' => $pct,
                ];
            });

        $totalTarget = (float) $goals->sum('target_amount');
        $totalSaved = (float) $goals->sum('current_amount');

        $accounts = Account::where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name', 'type', 'color', 'icon', 'current_balance']);

        return Inertia::render('goals/index', [
            'goals' => $goals,
            'accounts' => $accounts,
            'totalTarget' => $totalTarget,
            'totalSaved' => $totalSaved,
        ]);
    }

    public function store(SavingGoalRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['current_amount'] = (float) ($data['current_amount'] ?? 0);
        $data['status'] = ($data['current_amount'] >= (float) $data['target_amount']) ? 'achieved' : 'in_progress';

        SavingGoal::create($data);

        return back()->with('success', 'Target impian tabungan berhasil dibuat!');
    }

    public function update(SavingGoalRequest $request, SavingGoal $savingGoal): RedirectResponse
    {
        if ($savingGoal->user_id !== $request->user()->id) {
            abort(403);
        }

        $data = $request->validated();
        $newTarget = (float) $data['target_amount'];
        $newCurrent = isset($data['current_amount'])
            ? (float) $data['current_amount']
            : (float) $savingGoal->current_amount;

        $data['current_amount'] = $newCurrent;
        $data['status'] = $newCurrent >= $newTarget ? 'achieved' : 'in_progress';

        $savingGoal->update($data);

        return back()->with('success', 'Target tabungan berhasil diperbarui!');
    }

    public function deposit(Request $request, SavingGoal $savingGoal): RedirectResponse
    {
        if ($savingGoal->user_id !== $request->user()->id) {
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

        if ($action === 'withdraw' && $amount > (float) $savingGoal->current_amount + 0.001) {
            throw ValidationException::withMessages([
                'amount' => 'Nominal penarikan melebihi dana yang terkumpul saat ini.',
            ]);
        }

        $status = DB::transaction(function () use ($savingGoal, $user, $amount, $action, $validated): string {
            $newAmount = $action === 'withdraw'
                ? max(0.0, (float) $savingGoal->current_amount - $amount)
                : (float) $savingGoal->current_amount + $amount;

            $status = $newAmount >= (float) $savingGoal->target_amount ? 'achieved' : 'in_progress';

            $savingGoal->update([
                'current_amount' => $newAmount,
                'status' => $status,
            ]);

            if (! empty($validated['account_id'])) {
                $isWithdraw = $action === 'withdraw';
                $this->transactionService->createTransaction($user, [
                    'type' => $isWithdraw ? 'income' : 'expense',
                    'account_id' => (int) $validated['account_id'],
                    'amount' => $amount,
                    'transaction_date' => Carbon::now()->format('Y-m-d'),
                    'notes' => $isWithdraw
                        ? "Tarik dana impian: {$savingGoal->name}"
                        : "Setor ke impian: {$savingGoal->name}",
                ]);
            }

            return $status;
        });

        if ($action === 'withdraw') {
            return back()->with('success', 'Berhasil menarik Rp '.number_format($amount, 0, ',', '.')." dari target {$savingGoal->name}.");
        }

        $msg = $status === 'achieved'
            ? 'Selamat! Target impian '.$savingGoal->name.' berhasil tercapai 100%!'
            : 'Berhasil menyetor Rp '.number_format($amount, 0, ',', '.').' ke target tabungan!';

        return back()->with('success', $msg);
    }

    public function destroy(Request $request, SavingGoal $savingGoal): RedirectResponse
    {
        if ($savingGoal->user_id !== $request->user()->id) {
            abort(403);
        }

        $savingGoal->delete();

        return back()->with('success', 'Target tabungan berhasil dihapus.');
    }
}
