<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\Category;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $erlan = $this->seedUser('Erlan', 'ahmaderlan014@gmail.com', 'erlan_password', 'SEED_ERLAN_PASSWORD');
        $this->seedDefaults($erlan);

        $indy = $this->seedUser('Indyyy', 'vindiputri9@gmail.com', 'indy_password', 'SEED_INDY_PASSWORD');
        $this->seedDefaults($indy);
    }

    private function seedUser(string $name, string $email, string $configKey, string $envKey): User
    {
        $user = User::where('email', $email)->first();
        if (! $user) {
            $user = User::create([
                'name' => $name,
                'email' => $email,
                'password' => Hash::make($this->requireSeedPassword($configKey, $envKey)),
            ]);
        }

        return $user;
    }

    private function seedDefaults(User $user): void
    {
        Account::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Dompet Tunai'],
            [
                'type' => 'cash',
                'initial_balance' => 0,
                'current_balance' => 0,
                'color' => '#10b981',
                'icon' => 'Banknote',
                'is_active' => true,
            ]
        );

        Account::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Rekening Utama'],
            [
                'type' => 'bank',
                'initial_balance' => 0,
                'current_balance' => 0,
                'color' => '#2596be',
                'icon' => 'Landmark',
                'is_active' => true,
            ]
        );

        $defaultCategories = [
            ['name' => 'Gaji Pokok', 'type' => 'income', 'color' => '#10b981', 'icon' => 'Briefcase'],
            ['name' => 'Freelance / Sampingan', 'type' => 'income', 'color' => '#059669', 'icon' => 'Laptop'],
            ['name' => 'Makanan & Minuman', 'type' => 'expense', 'color' => '#f43f5e', 'icon' => 'Utensils'],
            ['name' => 'Belanja Kebutuhan', 'type' => 'expense', 'color' => '#fb923c', 'icon' => 'ShoppingBag'],
            ['name' => 'Tagihan & Utilitas', 'type' => 'expense', 'color' => '#ef4444', 'icon' => 'Zap'],
            ['name' => 'Transportasi', 'type' => 'expense', 'color' => '#2596be', 'icon' => 'Car'],
            ['name' => 'Servis & Motor', 'type' => 'expense', 'color' => '#f97316', 'icon' => 'Wrench'],
            ['name' => 'Hiburan', 'type' => 'expense', 'color' => '#a855f7', 'icon' => 'Gamepad2'],
        ];

        foreach ($defaultCategories as $cat) {
            Category::firstOrCreate(
                ['user_id' => $user->id, 'name' => $cat['name']],
                [
                    'type' => $cat['type'],
                    'color' => $cat['color'],
                    'icon' => $cat['icon'],
                ]
            );
        }
    }

    private function requireSeedPassword(string $configKey, string $envKey): string
    {
        $password = config("seeding.{$configKey}");
        if (! is_string($password) || $password === '') {
            throw new RuntimeException("Environment variable {$envKey} wajib diisi sebelum menjalankan DatabaseSeeder.");
        }

        return $password;
    }
}
