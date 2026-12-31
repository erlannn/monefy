<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class TransactionService
{
    /**
     * Catat transaksi baru dan perbarui saldo akun secara atomik.
     *
     * @param  array<string, mixed>  $data
     */
    public function createTransaction(User $user, array $data): Transaction
    {
        return DB::transaction(function () use ($user, $data): Transaction {
            $account = Account::where('user_id', $user->id)->findOrFail((int) $data['account_id']);
            $amount = (float) $data['amount'];
            $type = (string) $data['type'];

            $toAccount = null;
            if ($type === 'transfer' && ! empty($data['to_account_id'])) {
                $toAccount = Account::where('user_id', $user->id)->findOrFail((int) $data['to_account_id']);
            }

            $transaction = Transaction::create([
                'user_id' => $user->id,
                'account_id' => $account->id,
                'to_account_id' => $toAccount?->id,
                'category_id' => $type === 'transfer' ? null : ($data['category_id'] ?? null),
                'type' => $type,
                'amount' => $amount,
                'transaction_date' => $data['transaction_date'],
                'notes' => $data['notes'] ?? null,
                'attachment_path' => $data['attachment_path'] ?? null,
            ]);

            $this->adjustBalance($account, $toAccount, $type, $amount);

            return $transaction;
        });
    }

    /**
     * Perbarui transaksi yang ada dengan rollback saldo lama dan penerapan saldo baru secara atomik.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateTransaction(User $user, Transaction $transaction, array $data): Transaction
    {
        return DB::transaction(function () use ($user, $transaction, $data): Transaction {
            $transaction->loadMissing(['account', 'toAccount']);

            $this->adjustBalance(
                $transaction->account,
                $transaction->toAccount,
                $transaction->type,
                (float) $transaction->amount,
                reverse: true,
            );

            $newAccount = Account::where('user_id', $user->id)->findOrFail((int) $data['account_id']);
            $newType = (string) $data['type'];
            $newAmount = (float) $data['amount'];

            $newToAccount = null;
            if ($newType === 'transfer' && ! empty($data['to_account_id'])) {
                $newToAccount = Account::where('user_id', $user->id)->findOrFail((int) $data['to_account_id']);
            }

            $transaction->update([
                'account_id' => $newAccount->id,
                'to_account_id' => $newToAccount?->id,
                'category_id' => $newType === 'transfer' ? null : ($data['category_id'] ?? null),
                'type' => $newType,
                'amount' => $newAmount,
                'transaction_date' => $data['transaction_date'],
                'notes' => $data['notes'] ?? null,
            ]);

            $this->adjustBalance($newAccount, $newToAccount, $newType, $newAmount);

            return $transaction->fresh(['account', 'toAccount', 'category']) ?? $transaction;
        });
    }

    /**
     * Hapus transaksi dan rollback saldo akun.
     */
    public function deleteTransaction(Transaction $transaction): void
    {
        DB::transaction(function () use ($transaction): void {
            $transaction->loadMissing(['account', 'toAccount']);

            $this->adjustBalance(
                $transaction->account,
                $transaction->toAccount,
                $transaction->type,
                (float) $transaction->amount,
                reverse: true,
            );

            $transaction->delete();
        });
    }

    /**
     * Terapkan atau balikkan mutasi saldo pada akun asal dan tujuan.
     */
    protected function adjustBalance(
        ?Account $account,
        ?Account $toAccount,
        string $type,
        float $amount,
        bool $reverse = false,
    ): void {
        if (! $account) {
            return;
        }

        if ($type === 'income') {
            $reverse
                ? $account->decrement('current_balance', $amount)
                : $account->increment('current_balance', $amount);
        } elseif ($type === 'expense') {
            $reverse
                ? $account->increment('current_balance', $amount)
                : $account->decrement('current_balance', $amount);
        } elseif ($type === 'transfer' && $toAccount) {
            if ($reverse) {
                $account->increment('current_balance', $amount);
                $toAccount->decrement('current_balance', $amount);
            } else {
                $account->decrement('current_balance', $amount);
                $toAccount->increment('current_balance', $amount);
            }
        }
    }
}
