<?php

namespace App\Http\Controllers;

use App\Http\Requests\AccountRequest;
use App\Models\Account;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class AccountController extends Controller
{
    public function store(AccountRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['initial_balance'] = (float) ($data['initial_balance'] ?? 0);
        $data['current_balance'] = $data['initial_balance'];
        $data['color'] = $data['color'] ?? '#2596be';
        $data['icon'] = $data['icon'] ?? 'Wallet';
        $data['is_active'] = true;

        Account::create($data);

        return back()->with('success', 'Kantong / Rekening baru berhasil ditambahkan!');
    }

    public function update(AccountRequest $request, Account $account): RedirectResponse
    {
        if ($account->user_id !== $request->user()->id) {
            abort(403);
        }

        $data = $request->validated();

        $updatePayload = [
            'name' => $data['name'],
            'type' => $data['type'],
            'color' => $data['color'] ?? $account->color,
            'icon' => $data['icon'] ?? $account->icon,
            'account_number' => $data['account_number'] ?? $account->account_number,
        ];

        if (isset($data['current_balance'])) {
            $updatePayload['current_balance'] = (float) $data['current_balance'];
        }

        $account->update($updatePayload);

        return back()->with('success', 'Data kantong / rekening berhasil diperbarui!');
    }

    public function destroy(Request $request, Account $account): RedirectResponse
    {
        $user = $request->user();

        if ($account->user_id !== $user->id) {
            abort(403);
        }

        $activeCount = Account::where('user_id', $user->id)->where('is_active', true)->count();
        if ($activeCount <= 1) {
            return back()->with('error', 'Minimal harus ada 1 kantong / rekening aktif.');
        }

        $account->delete();

        return back()->with('success', 'Kantong / rekening berhasil dihapus.');
    }
}
