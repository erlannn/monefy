<?php

use App\Models\Account;
use App\Models\Debt;
use App\Models\Transaction;
use App\Models\User;

test('pengguna terotentikasi dapat melihat daftar hutang dan piutang beserta shared props', function () {
    $user = User::factory()->create();

    Debt::create([
        'user_id' => $user->id,
        'type' => 'debt',
        'person_name' => 'Bank Mandiri',
        'amount' => 5000000,
        'paid_amount' => 1000000,
        'status' => 'partially_paid',
    ]);

    Debt::create([
        'user_id' => $user->id,
        'type' => 'receivable',
        'person_name' => 'Budi Santoso',
        'amount' => 1500000,
        'paid_amount' => 0,
        'status' => 'unpaid',
    ]);

    $response = $this->actingAs($user)->get(route('debts.index'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('debts/index')
        ->has('debts', 2)
        ->has('summary')
        ->has('sharedAccounts')
        ->has('sharedCategories')
        ->where('summary.totalHutang', 5000000)
        ->where('summary.sisaHutang', 4000000)
        ->where('summary.totalPiutang', 1500000)
        ->where('summary.sisaPiutang', 1500000)
    );
});

test('pengguna dapat mencatat dan memperbarui hutang atau piutang', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('debts.store'), [
        'type' => 'debt',
        'person_name' => 'Rian Wijaya',
        'amount' => 2000000,
        'due_date' => now()->addMonth()->format('Y-m-d'),
        'notes' => 'Pinjaman pribadi',
    ]);

    $response->assertSessionHas('success');
    expect(Debt::where('user_id', $user->id)->count())->toBe(1);

    $debt = Debt::where('user_id', $user->id)->firstOrFail();
    expect($debt->person_name)->toBe('Rian Wijaya');
    expect((float) $debt->amount)->toBe(2000000.0);
    expect($debt->status)->toBe('unpaid');

    $update = $this->actingAs($user)->put(route('debts.update', $debt), [
        'type' => 'debt',
        'person_name' => 'Rian Wijaya (Revisi)',
        'amount' => 2500000,
        'paid_amount' => 500000,
    ]);

    $update->assertSessionHas('success');
    $debt->refresh();
    expect($debt->person_name)->toBe('Rian Wijaya (Revisi)');
    expect($debt->status)->toBe('partially_paid');
});

test('pengguna dapat mencatat pembayaran cicilan hutang dan status terbarui', function () {
    $user = User::factory()->create();

    $debt = Debt::create([
        'user_id' => $user->id,
        'type' => 'debt',
        'person_name' => 'Cicilan HP',
        'amount' => 3000000,
        'paid_amount' => 0,
        'status' => 'unpaid',
    ]);

    $response = $this->actingAs($user)->post(route('debts.pay', $debt), [
        'payment_amount' => 1000000,
    ]);

    $response->assertSessionHas('success');
    $debt->refresh();
    expect((float) $debt->paid_amount)->toBe(1000000.0);
    expect($debt->status)->toBe('partially_paid');

    $response = $this->actingAs($user)->post(route('debts.pay', $debt), [
        'payment_amount' => 2000000,
    ]);

    $response->assertSessionHas('success');
    $debt->refresh();
    expect((float) $debt->paid_amount)->toBe(3000000.0);
    expect($debt->status)->toBe('paid');
});

test('pembayaran hutang mencegah kelebihan bayar dan dapat sinkron dengan saldo kantong', function () {
    $user = User::factory()->create();
    $account = Account::create([
        'user_id' => $user->id,
        'name' => 'BCA',
        'type' => 'bank',
        'current_balance' => 3000000,
    ]);

    $debt = Debt::create([
        'user_id' => $user->id,
        'type' => 'debt',
        'person_name' => 'Teman',
        'amount' => 1000000,
        'paid_amount' => 400000,
        'status' => 'partially_paid',
    ]);

    // Overpayment rejected
    $this->actingAs($user)->post(route('debts.pay', $debt), [
        'payment_amount' => 700000,
    ])->assertSessionHasErrors('payment_amount');

    // Valid payment synced to account
    $this->actingAs($user)->post(route('debts.pay', $debt), [
        'payment_amount' => 600000,
        'account_id' => $account->id,
    ])->assertSessionHas('success');

    expect($debt->fresh()->status)->toBe('paid');
    expect((float) $account->fresh()->current_balance)->toBe(2400000.0);
    expect(Transaction::where('user_id', $user->id)->where('type', 'expense')->count())->toBe(1);
});

test('pengguna dapat menghapus catatan hutang atau piutang', function () {
    $user = User::factory()->create();

    $debt = Debt::create([
        'user_id' => $user->id,
        'type' => 'receivable',
        'person_name' => 'Andi',
        'amount' => 500000,
        'status' => 'unpaid',
    ]);

    $response = $this->actingAs($user)->delete(route('debts.destroy', $debt));

    $response->assertSessionHas('success');
    expect(Debt::find($debt->id))->toBeNull();
});
