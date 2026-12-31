<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\Budget;
use App\Models\Category;
use App\Models\Debt;
use App\Models\MotorItem;
use App\Models\SavingGoal;
use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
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
        $erlan = User::where('email', 'ahmaderlan014@gmail.com')->first();
        if (! $erlan) {
            $erlan = User::create([
                'name' => 'Erlan',
                'email' => 'ahmaderlan014@gmail.com',
                'password' => Hash::make($this->requireSeedPassword('erlan_password', 'SEED_ERLAN_PASSWORD')),
            ]);
        }

        Account::firstOrCreate(
            ['user_id' => $erlan->id, 'name' => 'Dompet Tunai'],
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
            ['user_id' => $erlan->id, 'name' => 'Rekening Utama'],
            [
                'type' => 'bank',
                'initial_balance' => 0,
                'current_balance' => 0,
                'color' => '#2596be',
                'icon' => 'Landmark',
                'is_active' => true,
            ]
        );

        $defaultErlanCategories = [
            ['name' => 'Gaji Pokok', 'type' => 'income', 'color' => '#10b981', 'icon' => 'Briefcase'],
            ['name' => 'Freelance / Sampingan', 'type' => 'income', 'color' => '#059669', 'icon' => 'Laptop'],
            ['name' => 'Makanan & Minuman', 'type' => 'expense', 'color' => '#f43f5e', 'icon' => 'Utensils'],
            ['name' => 'Belanja Kebutuhan', 'type' => 'expense', 'color' => '#fb923c', 'icon' => 'ShoppingBag'],
            ['name' => 'Tagihan & Utilitas', 'type' => 'expense', 'color' => '#ef4444', 'icon' => 'Zap'],
            ['name' => 'Transportasi', 'type' => 'expense', 'color' => '#2596be', 'icon' => 'Car'],
            ['name' => 'Servis & Motor', 'type' => 'expense', 'color' => '#f97316', 'icon' => 'Wrench'],
            ['name' => 'Hiburan', 'type' => 'expense', 'color' => '#a855f7', 'icon' => 'Gamepad2'],
        ];

        foreach ($defaultErlanCategories as $cat) {
            Category::firstOrCreate(
                ['user_id' => $erlan->id, 'name' => $cat['name']],
                [
                    'type' => $cat['type'],
                    'color' => $cat['color'],
                    'icon' => $cat['icon'],
                ]
            );
        }

        $user = User::where('email', 'vindiputri9@gmail.com')->first();
        if (! $user) {
            $user = User::create([
                'name' => 'Indyyy',
                'email' => 'vindiputri9@gmail.com',
                'password' => Hash::make($this->requireSeedPassword('indy_password', 'SEED_INDY_PASSWORD')),
            ]);
        }

        // Accounts
        $bca = Account::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Bank BCA'],
            [
                'type' => 'bank',
                'initial_balance' => 15000000,
                'current_balance' => 15500000,
                'color' => '#3b82f6',
                'icon' => 'Landmark',
                'account_number' => '5420188291',
                'is_active' => true,
            ]
        );

        $mandiri = Account::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Bank Mandiri'],
            [
                'type' => 'bank',
                'initial_balance' => 8000000,
                'current_balance' => 8250000,
                'color' => '#eab308',
                'icon' => 'Building2',
                'account_number' => '137001928371',
                'is_active' => true,
            ]
        );

        $gopay = Account::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'GoPay'],
            [
                'type' => 'e_wallet',
                'initial_balance' => 500000,
                'current_balance' => 750000,
                'color' => '#06b6d4',
                'icon' => 'Smartphone',
                'account_number' => '081298765432',
                'is_active' => true,
            ]
        );

        $cash = Account::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Dompet Tunai'],
            [
                'type' => 'cash',
                'initial_balance' => 1000000,
                'current_balance' => 1200000,
                'color' => '#10b981',
                'icon' => 'Banknote',
                'is_active' => true,
            ]
        );

        $bibit = Account::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Bibit Investasi'],
            [
                'type' => 'investment',
                'initial_balance' => 20000000,
                'current_balance' => 25000000,
                'color' => '#8b5cf6',
                'icon' => 'TrendingUp',
                'is_active' => true,
            ]
        );

        // Categories - Income
        $catGaji = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Gaji Pokok'],
            ['type' => 'income', 'color' => '#10b981', 'icon' => 'Briefcase']
        );
        $catBonus = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Bonus & THR'],
            ['type' => 'income', 'color' => '#059669', 'icon' => 'Gift']
        );
        $catInvest = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Hasil Investasi'],
            ['type' => 'income', 'color' => '#14b8a6', 'icon' => 'TrendingUp']
        );
        $catFreelance = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Freelance'],
            ['type' => 'income', 'color' => '#0d9488', 'icon' => 'Laptop']
        );

        // Categories - Expense
        $catMakan = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Makanan & Minuman'],
            ['type' => 'expense', 'color' => '#f43f5e', 'icon' => 'Utensils']
        );
        $catBelanja = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Belanja Kebutuhan'],
            ['type' => 'expense', 'color' => '#fb923c', 'icon' => 'ShoppingBag']
        );
        $catTagihan = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Tagihan & Utilitas'],
            ['type' => 'expense', 'color' => '#ef4444', 'icon' => 'Zap']
        );
        $catTransport = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Transportasi'],
            ['type' => 'expense', 'color' => '#3b82f6', 'icon' => 'Car']
        );
        $catHiburan = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Hiburan & Hobi'],
            ['type' => 'expense', 'color' => '#a855f7', 'icon' => 'Gamepad2']
        );
        $catKesehatan = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Kesehatan'],
            ['type' => 'expense', 'color' => '#06b6d4', 'icon' => 'HeartPulse']
        );
        $catMotor = Category::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Servis & Motor'],
            ['type' => 'expense', 'color' => '#f97316', 'icon' => 'Wrench']
        );

        // Transactions (if not already seeded)
        if (Transaction::where('user_id', $user->id)->count() === 0) {
            $now = Carbon::now();

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $bca->id,
                'category_id' => $catGaji->id,
                'type' => 'income',
                'amount' => 18000000,
                'transaction_date' => $now->copy()->startOfMonth()->format('Y-m-d'),
                'notes' => 'Gaji bulanan kantor',
            ]);

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $bca->id,
                'category_id' => $catBelanja->id,
                'type' => 'expense',
                'amount' => 850000,
                'transaction_date' => $now->copy()->subDays(5)->format('Y-m-d'),
                'notes' => 'Belanja bulanan supermarket',
            ]);

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $gopay->id,
                'category_id' => $catMakan->id,
                'type' => 'expense',
                'amount' => 65000,
                'transaction_date' => $now->copy()->subDays(3)->format('Y-m-d'),
                'notes' => 'Kopi & makan siang',
            ]);

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $bca->id,
                'category_id' => $catMakan->id,
                'type' => 'expense',
                'amount' => 320000,
                'transaction_date' => $now->copy()->subDays(2)->format('Y-m-d'),
                'notes' => 'Makan malam keluarga akhir pekan',
            ]);

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $mandiri->id,
                'category_id' => $catTagihan->id,
                'type' => 'expense',
                'amount' => 750000,
                'transaction_date' => $now->copy()->subDays(4)->format('Y-m-d'),
                'notes' => 'Tagihan Listrik PLN & Indihome',
            ]);

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $cash->id,
                'category_id' => $catTransport->id,
                'type' => 'expense',
                'amount' => 50000,
                'transaction_date' => $now->copy()->subDays(1)->format('Y-m-d'),
                'notes' => 'Bensin motor',
            ]);

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $gopay->id,
                'category_id' => $catHiburan->id,
                'type' => 'expense',
                'amount' => 150000,
                'transaction_date' => $now->copy()->subDays(1)->format('Y-m-d'),
                'notes' => 'Nonton bioskop XXI + popcorn',
            ]);

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $bca->id,
                'category_id' => $catKesehatan->id,
                'type' => 'expense',
                'amount' => 120000,
                'transaction_date' => $now->copy()->subDays(6)->format('Y-m-d'),
                'notes' => 'Vitamin C & Suplemen Guardian',
            ]);

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $bca->id,
                'to_account_id' => $gopay->id,
                'type' => 'transfer',
                'amount' => 500000,
                'transaction_date' => $now->copy()->subDays(4)->format('Y-m-d'),
                'notes' => 'Topup GoPay via BCA Mobile',
            ]);

            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $bca->id,
                'to_account_id' => $bibit->id,
                'type' => 'transfer',
                'amount' => 3000000,
                'transaction_date' => $now->copy()->subDays(7)->format('Y-m-d'),
                'notes' => 'Investasi rutin Reksadana Obligasi Bibit',
            ]);
        }

        // Budgets
        $period = Carbon::now()->format('Y-m');
        Budget::firstOrCreate(
            ['user_id' => $user->id, 'category_id' => $catMakan->id, 'period' => $period],
            ['monthly_limit' => 3000000]
        );
        Budget::firstOrCreate(
            ['user_id' => $user->id, 'category_id' => $catBelanja->id, 'period' => $period],
            ['monthly_limit' => 2500000]
        );
        Budget::firstOrCreate(
            ['user_id' => $user->id, 'category_id' => $catTagihan->id, 'period' => $period],
            ['monthly_limit' => 1500000]
        );
        Budget::firstOrCreate(
            ['user_id' => $user->id, 'category_id' => $catHiburan->id, 'period' => $period],
            ['monthly_limit' => 1000000]
        );
        Budget::firstOrCreate(
            ['user_id' => $user->id, 'category_id' => $catMotor->id, 'period' => $period],
            ['monthly_limit' => 1000000]
        );

        // Saving Goals
        SavingGoal::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Dana Darurat (6 Bulan)'],
            [
                'target_amount' => 50000000,
                'current_amount' => 25000000,
                'target_date' => Carbon::now()->addMonths(8)->format('Y-m-d'),
                'icon' => 'ShieldCheck',
                'color' => '#10b981',
                'status' => 'in_progress',
            ]
        );

        SavingGoal::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Liburan ke Jepang'],
            [
                'target_amount' => 20000000,
                'current_amount' => 8500000,
                'target_date' => Carbon::now()->addMonths(5)->format('Y-m-d'),
                'icon' => 'Plane',
                'color' => '#6366f1',
                'status' => 'in_progress',
            ]
        );

        SavingGoal::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'MacBook Pro Baru'],
            [
                'target_amount' => 24000000,
                'current_amount' => 24000000,
                'target_date' => Carbon::now()->subMonth()->format('Y-m-d'),
                'icon' => 'Laptop',
                'color' => '#ec4899',
                'status' => 'achieved',
            ]
        );

        // Debts & Receivables (Hutang dan Piutang)
        Debt::firstOrCreate(
            ['user_id' => $user->id, 'person_name' => 'Cicilan Laptop Kerja'],
            [
                'type' => 'debt',
                'amount' => 4500000,
                'paid_amount' => 1500000,
                'due_date' => Carbon::now()->addMonths(2)->format('Y-m-d'),
                'notes' => 'Cicilan 3 bulan tanpa bunga',
                'status' => 'partially_paid',
            ]
        );

        Debt::firstOrCreate(
            ['user_id' => $user->id, 'person_name' => 'Pinjaman Tunai (Rian)'],
            [
                'type' => 'debt',
                'amount' => 750000,
                'paid_amount' => 0,
                'due_date' => Carbon::now()->addDays(14)->format('Y-m-d'),
                'notes' => 'Pinjaman keperluan mendesak',
                'status' => 'unpaid',
            ]
        );

        Debt::firstOrCreate(
            ['user_id' => $user->id, 'person_name' => 'Budi Santoso'],
            [
                'type' => 'receivable',
                'amount' => 1200000,
                'paid_amount' => 0,
                'due_date' => Carbon::now()->addDays(10)->format('Y-m-d'),
                'notes' => 'Budi pinjam uang talangan kost',
                'status' => 'unpaid',
            ]
        );

        Debt::firstOrCreate(
            ['user_id' => $user->id, 'person_name' => 'Proyek Desain Web (Doni)'],
            [
                'type' => 'receivable',
                'amount' => 3500000,
                'paid_amount' => 2000000,
                'due_date' => Carbon::now()->addMonth()->format('Y-m-d'),
                'notes' => 'Sisa termin 2 pembuatan landing page',
                'status' => 'partially_paid',
            ]
        );

        Debt::firstOrCreate(
            ['user_id' => $user->id, 'person_name' => 'Talangan Tiket (Siti)'],
            [
                'type' => 'receivable',
                'amount' => 800000,
                'paid_amount' => 800000,
                'due_date' => Carbon::now()->subDays(5)->format('Y-m-d'),
                'notes' => 'Sudah lunas ditransfer via BCA',
                'status' => 'paid',
            ]
        );

        // Motor Saya (Short-Term Targets & Maintenance History)
        MotorItem::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Ganti Jok Motor MBTech'],
            [
                'category_tag' => 'body',
                'estimated_cost' => 450000,
                'saved_amount' => 200000,
                'target_date' => Carbon::now()->addDays(10)->format('Y-m-d'),
                'status' => 'planned',
                'notes' => 'Biar lebih empuk untuk perjalanan harian',
            ]
        );

        MotorItem::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Servis CVT & Kampas Rem'],
            [
                'category_tag' => 'service',
                'estimated_cost' => 300000,
                'saved_amount' => 0,
                'target_date' => Carbon::now()->addDays(18)->format('Y-m-d'),
                'status' => 'planned',
                'notes' => 'Cek roller & v-belt sekalian servis rutin',
            ]
        );

        MotorItem::firstOrCreate(
            ['user_id' => $user->id, 'name' => 'Ganti Oli Mesin + Oli Gardan'],
            [
                'category_tag' => 'oli',
                'estimated_cost' => 95000,
                'saved_amount' => 95000,
                'completed_date' => Carbon::now()->subDays(12)->format('Y-m-d'),
                'odometer' => 18450,
                'status' => 'done',
                'notes' => 'Pakai Shell Advance AX7',
            ]
        );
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
