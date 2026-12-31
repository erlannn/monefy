<?php

use App\Models\Account;
use App\Models\Budget;
use App\Models\Category;
use App\Models\MotorItem;
use App\Models\Transaction;
use App\Models\User;

test('pengguna terotentikasi dapat melihat halaman motor saya dan ringkasan ganti oli terakhir', function () {
    $user = User::factory()->create();

    MotorItem::create([
        'user_id' => $user->id,
        'name' => 'Ganti Jok Motor',
        'category_tag' => 'body',
        'estimated_cost' => 450000,
        'saved_amount' => 150000,
        'status' => 'planned',
    ]);

    MotorItem::create([
        'user_id' => $user->id,
        'name' => 'Ganti Oli Mesin',
        'category_tag' => 'oli',
        'estimated_cost' => 85000,
        'saved_amount' => 85000,
        'completed_date' => now()->subDays(5)->format('Y-m-d'),
        'odometer' => 15200,
        'status' => 'done',
    ]);

    $this->actingAs($user)
        ->get(route('motor.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('motor/index')
            ->has('items', 2)
            ->where('summary.plannedCount', 1)
            ->where('summary.doneCount', 1)
            ->where('summary.lastOilChange.odometer', 15200)
        );
});

test('mencatat ganti oli langsung membutuhkan tanggal dan dapat memotong saldo serta masuk anggaran motor', function () {
    $user = User::factory()->create();
    $account = Account::create([
        'user_id' => $user->id,
        'name' => 'Dompet Tunai',
        'type' => 'cash',
        'current_balance' => 2000000,
    ]);
    $motorCategory = Category::create([
        'user_id' => $user->id,
        'name' => 'Servis & Motor',
        'type' => 'expense',
    ]);
    Budget::create([
        'user_id' => $user->id,
        'category_id' => $motorCategory->id,
        'monthly_limit' => 1000000,
        'period' => now()->format('Y-m'),
    ]);

    // Missing completed_date when status is done must fail validation
    $this->actingAs($user)->post(route('motor.store'), [
        'name' => 'Ganti Oli',
        'category_tag' => 'oli',
        'estimated_cost' => 90000,
        'status' => 'done',
    ])->assertSessionHasErrors('completed_date');

    $serviceDate = now()->format('Y-m-d');

    $this->actingAs($user)->post(route('motor.store'), [
        'name' => 'Ganti Oli Mesin',
        'category_tag' => 'oli',
        'estimated_cost' => 90000,
        'status' => 'done',
        'completed_date' => $serviceDate,
        'odometer' => 16000,
        'account_id' => $account->id,
        'expense_category_id' => $motorCategory->id,
    ])->assertSessionHas('success');

    $item = MotorItem::where('user_id', $user->id)->firstOrFail();
    expect($item->status)->toBe('done');
    expect($item->completed_date?->format('Y-m-d'))->toBe($serviceDate);
    expect((float) $account->fresh()->current_balance)->toBe(1910000.0);

    $tx = Transaction::find($item->transaction_id);
    expect($tx)->not->toBeNull();
    expect($tx->category_id)->toBe($motorCategory->id);
    expect($tx->transaction_date?->format('Y-m-d'))->toBe($serviceDate);
});

test('pengguna dapat menyisihkan dana target dekat motor lalu menandainya selesai dengan tanggal', function () {
    $user = User::factory()->create();
    $account = Account::create([
        'user_id' => $user->id,
        'name' => 'BCA',
        'type' => 'bank',
        'current_balance' => 3000000,
    ]);

    $item = MotorItem::create([
        'user_id' => $user->id,
        'name' => 'Ganti Jok Motor',
        'category_tag' => 'body',
        'estimated_cost' => 450000,
        'saved_amount' => 0,
        'status' => 'planned',
    ]);

    // Sisihkan Rp 200.000
    $this->actingAs($user)->post(route('motor.fund', $item), [
        'amount' => 200000,
    ])->assertSessionHas('success');

    expect((float) $item->fresh()->saved_amount)->toBe(200000.0);

    // Selesaikan dengan tanggal dan biaya aktual
    $doneDate = now()->format('Y-m-d');
    $this->actingAs($user)->post(route('motor.complete', $item), [
        'completed_date' => $doneDate,
        'actual_cost' => 425000,
        'account_id' => $account->id,
    ])->assertSessionHas('success');

    $item->refresh();
    expect($item->status)->toBe('done');
    expect($item->completed_date?->format('Y-m-d'))->toBe($doneDate);
    expect((float) $item->estimated_cost)->toBe(425000.0);
    expect((float) $account->fresh()->current_balance)->toBe(2575000.0);
});

test('pengguna tidak dapat mengubah atau menghapus catatan motor milik pengguna lain', function () {
    $owner = User::factory()->create();
    $other = User::factory()->create();

    $item = MotorItem::create([
        'user_id' => $owner->id,
        'name' => 'Ganti Ban',
        'category_tag' => 'ban',
        'estimated_cost' => 350000,
        'status' => 'planned',
    ]);

    $this->actingAs($other)->delete(route('motor.destroy', $item))->assertForbidden();
    $this->actingAs($other)->post(route('motor.complete', $item), [
        'completed_date' => now()->format('Y-m-d'),
        'actual_cost' => 350000,
    ])->assertForbidden();
});
