<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

test('halaman login dapat diakses oleh tamu', function () {
    $response = $this->get(route('login'));

    $response->assertOk();
});

test('pengguna dapat masuk dengan kredensial yang valid', function () {
    $user = User::factory()->create([
        'email' => 'finance_test@example.com',
        'password' => Hash::make('secret123'),
    ]);

    $response = $this->post('/login', [
        'email' => 'finance_test@example.com',
        'password' => 'secret123',
    ]);

    $this->assertAuthenticatedAs($user);
    $response->assertRedirect(route('dashboard'));
});

test('pengguna gagal masuk dengan password salah', function () {
    $user = User::factory()->create([
        'email' => 'finance_wrong@example.com',
        'password' => Hash::make('secret123'),
    ]);

    $response = $this->post('/login', [
        'email' => 'finance_wrong@example.com',
        'password' => 'wrong_password',
    ]);

    $this->assertGuest();
    $response->assertSessionHasErrors('email');
});

test('halaman dan endpoint registrasi sudah dinonaktifkan', function () {
    $this->get('/register')->assertNotFound();

    $this->post('/register', [
        'name' => 'Budi Santoso',
        'email' => 'budi@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertNotFound();

    $this->assertGuest();
    expect(User::where('email', 'budi@example.com')->exists())->toBeFalse();
});

test('pengguna dapat keluar sesi (logout)', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('logout'));

    $this->assertGuest();
    $response->assertRedirect(route('login'));
});

test('tamu tidak dapat mengakses dashboard dan diarahkan ke login', function () {
    $response = $this->get(route('dashboard'));

    $response->assertRedirect(route('login'));
});
