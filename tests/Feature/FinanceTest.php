<?php

use App\Models\Account;
use App\Models\Category;
use App\Models\SavingGoal;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransactionService;

test('pengguna terotentikasi dapat melihat dashboard keuangan personal', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->get(route('dashboard'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('dashboard')
        ->has('metrics')
        ->has('accounts')
        ->has('recentTransactions')
        ->has('sharedAccounts')
        ->has('sharedCategories')
    );
});

test('pencatatan pemasukan menambah saldo rekening secara akurat', function () {
    $user = User::factory()->create();
    $account = Account::create([
        'user_id' => $user->id,
        'name' => 'BCA',
        'type' => 'bank',
        'current_balance' => 1000000,
    ]);
    $category = Category::create([
        'user_id' => $user->id,
        'name' => 'Gaji',
        'type' => 'income',
    ]);

    $response = $this->actingAs($user)->post(route('transactions.store'), [
        'type' => 'income',
        'account_id' => $account->id,
        'category_id' => $category->id,
        'amount' => 500000,
        'transaction_date' => now()->format('Y-m-d'),
        'notes' => 'Bonus proyek',
    ]);

    $response->assertSessionHas('success');
    expect((float) $account->fresh()->current_balance)->toBe(1500000.0);
});

test('pencatatan pengeluaran memotong saldo rekening secara akurat', function () {
    $user = User::factory()->create();
    $account = Account::create([
        'user_id' => $user->id,
        'name' => 'Tunai',
        'type' => 'cash',
        'current_balance' => 500000,
    ]);
    $category = Category::create([
        'user_id' => $user->id,
        'name' => 'Makan',
        'type' => 'expense',
    ]);

    $response = $this->actingAs($user)->post(route('transactions.store'), [
        'type' => 'expense',
        'account_id' => $account->id,
        'category_id' => $category->id,
        'amount' => 100000,
        'transaction_date' => now()->format('Y-m-d'),
        'notes' => 'Makan siang',
    ]);

    $response->assertSessionHas('success');
    expect((float) $account->fresh()->current_balance)->toBe(400000.0);
});

test('transfer antar rekening memotong akun asal dan menambah akun tujuan secara atomik', function () {
    $user = User::factory()->create();
    $source = Account::create([
        'user_id' => $user->id,
        'name' => 'BCA',
        'type' => 'bank',
        'current_balance' => 2000000,
    ]);
    $dest = Account::create([
        'user_id' => $user->id,
        'name' => 'GoPay',
        'type' => 'e_wallet',
        'current_balance' => 100000,
    ]);

    $response = $this->actingAs($user)->post(route('transactions.store'), [
        'type' => 'transfer',
        'account_id' => $source->id,
        'to_account_id' => $dest->id,
        'amount' => 300000,
        'transaction_date' => now()->format('Y-m-d'),
        'notes' => 'Topup GoPay',
    ]);

    $response->assertSessionHas('success');
    expect((float) $source->fresh()->current_balance)->toBe(1700000.0);
    expect((float) $dest->fresh()->current_balance)->toBe(400000.0);
});

test('memperbarui transaksi menyesuaikan saldo rekening secara akurat', function () {
    $user = User::factory()->create();
    $cash = Account::create([
        'user_id' => $user->id,
        'name' => 'Tunai',
        'type' => 'cash',
        'current_balance' => 1000000,
    ]);
    $bank = Account::create([
        'user_id' => $user->id,
        'name' => 'BCA',
        'type' => 'bank',
        'current_balance' => 2000000,
    ]);
    $expenseCat = Category::create([
        'user_id' => $user->id,
        'name' => 'Makan',
        'type' => 'expense',
    ]);

    $service = app(TransactionService::class);
    $tx = $service->createTransaction($user, [
        'type' => 'expense',
        'account_id' => $cash->id,
        'category_id' => $expenseCat->id,
        'amount' => 200000,
        'transaction_date' => now()->format('Y-m-d'),
    ]);

    expect((float) $cash->fresh()->current_balance)->toBe(800000.0);

    $response = $this->actingAs($user)->put(route('transactions.update', $tx), [
        'type' => 'expense',
        'account_id' => $bank->id,
        'category_id' => $expenseCat->id,
        'amount' => 350000,
        'transaction_date' => now()->format('Y-m-d'),
        'notes' => 'Koreksi pakai BCA',
    ]);

    $response->assertSessionHas('success');
    expect((float) $cash->fresh()->current_balance)->toBe(1000000.0);
    expect((float) $bank->fresh()->current_balance)->toBe(1650000.0);
});

test('pengguna tidak dapat menggunakan kategori milik orang lain atau tipe kategori yang salah', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();

    $account = Account::create([
        'user_id' => $user->id,
        'name' => 'Tunai',
        'type' => 'cash',
        'current_balance' => 500000,
    ]);
    $otherCategory = Category::create([
        'user_id' => $otherUser->id,
        'name' => 'Milik Orang Lain',
        'type' => 'expense',
    ]);
    $incomeCategory = Category::create([
        'user_id' => $user->id,
        'name' => 'Gaji',
        'type' => 'income',
    ]);

    $this->actingAs($user)->post(route('transactions.store'), [
        'type' => 'expense',
        'account_id' => $account->id,
        'category_id' => $otherCategory->id,
        'amount' => 50000,
        'transaction_date' => now()->format('Y-m-d'),
    ])->assertSessionHasErrors('category_id');

    $this->actingAs($user)->post(route('transactions.store'), [
        'type' => 'expense',
        'account_id' => $account->id,
        'category_id' => $incomeCategory->id,
        'amount' => 50000,
        'transaction_date' => now()->format('Y-m-d'),
    ])->assertSessionHasErrors('category_id');
});

test('menghapus transaksi mengembalikan (rollback) saldo rekening ke kondisi semula', function () {
    $user = User::factory()->create();
    $account = Account::create([
        'user_id' => $user->id,
        'name' => 'Dompet',
        'type' => 'cash',
        'current_balance' => 1000000,
    ]);

    $service = app(TransactionService::class);
    $tx = $service->createTransaction($user, [
        'type' => 'expense',
        'account_id' => $account->id,
        'amount' => 250000,
        'transaction_date' => now()->format('Y-m-d'),
    ]);

    expect((float) $account->fresh()->current_balance)->toBe(750000.0);

    $response = $this->actingAs($user)->delete(route('transactions.destroy', $tx));

    $response->assertSessionHas('success');
    expect((float) $account->fresh()->current_balance)->toBe(1000000.0);
});

test('pengguna dapat menyetor dan menarik dana target impian serta sinkron dengan kantong saldo', function () {
    $user = User::factory()->create();
    $account = Account::create([
        'user_id' => $user->id,
        'name' => 'BCA',
        'type' => 'bank',
        'current_balance' => 6000000,
    ]);
    $goal = SavingGoal::create([
        'user_id' => $user->id,
        'name' => 'Dana Liburan',
        'target_amount' => 5000000,
        'current_amount' => 1000000,
        'status' => 'in_progress',
    ]);

    $response = $this->actingAs($user)->post(route('goals.deposit', $goal), [
        'amount' => 4000000,
        'account_id' => $account->id,
    ]);

    $response->assertSessionHas('success');
    $goal->refresh();
    expect((float) $goal->current_amount)->toBe(5000000.0);
    expect($goal->status)->toBe('achieved');
    expect((float) $account->fresh()->current_balance)->toBe(2000000.0);
    expect(Transaction::where('user_id', $user->id)->count())->toBe(1);

    // Tarik sebagian dana dari impian kembali ke kantong
    $withdraw = $this->actingAs($user)->post(route('goals.deposit', $goal), [
        'amount' => 500000,
        'action' => 'withdraw',
        'account_id' => $account->id,
    ]);

    $withdraw->assertSessionHas('success');
    $goal->refresh();
    expect((float) $goal->current_amount)->toBe(4500000.0);
    expect($goal->status)->toBe('in_progress');
    expect((float) $account->fresh()->current_balance)->toBe(2500000.0);
});

test('pengguna dapat mengelola kantong saldo dan kategori pribadi', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->post(route('accounts.store'), [
        'name' => 'GoPay',
        'type' => 'e_wallet',
        'initial_balance' => 250000,
    ])->assertSessionHas('success');

    $account = Account::where('user_id', $user->id)->firstOrFail();
    expect((float) $account->current_balance)->toBe(250000.0);

    $this->actingAs($user)->put(route('accounts.update', $account), [
        'name' => 'GoPay Utama',
        'type' => 'e_wallet',
        'current_balance' => 300000,
    ])->assertSessionHas('success');

    expect($account->fresh()->name)->toBe('GoPay Utama');
    expect((float) $account->fresh()->current_balance)->toBe(300000.0);

    $this->actingAs($user)->post(route('categories.store'), [
        'name' => 'Kopi',
        'type' => 'expense',
    ])->assertSessionHas('success');

    expect(Category::where('user_id', $user->id)->where('name', 'Kopi')->exists())->toBeTrue();
});

test('halaman transaksi, target impian, anggaran, dan filter periode dashboard dapat diakses dengan benar', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('dashboard', ['period' => 'this_week']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('dashboard')
            ->where('period', 'this_week')
        );

    $this->actingAs($user)
        ->get(route('transactions.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('transactions/index')
            ->has('transactions')
            ->has('summary')
            ->has('sharedAccounts')
            ->has('sharedCategories')
        );

    $this->actingAs($user)
        ->get(route('goals.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('goals/index')
            ->has('goals')
            ->has('accounts')
        );

    $this->actingAs($user)
        ->get(route('budgets.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('budgets/index')
            ->has('budgets')
            ->has('categories')
        );
});
