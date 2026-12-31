<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\BudgetController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DebtController;
use App\Http\Controllers\MotorItemController;
use App\Http\Controllers\SavingGoalController;
use App\Http\Controllers\TransactionController;
use Illuminate\Support\Facades\Route;

// Guest Routes
Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'create'])->name('login');
    Route::post('/login', [LoginController::class, 'store']);
});

// Authenticated Routes
Route::middleware('auth')->group(function () {
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

    Route::get('/', DashboardController::class)->name('home');
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    // Transactions
    Route::get('/transactions', [TransactionController::class, 'index'])->name('transactions.index');
    Route::post('/transactions', [TransactionController::class, 'store'])->name('transactions.store');
    Route::put('/transactions/{transaction}', [TransactionController::class, 'update'])->name('transactions.update');
    Route::delete('/transactions/{transaction}', [TransactionController::class, 'destroy'])->name('transactions.destroy');

    // Wallets / Accounts (managed via quick sheet)
    Route::get('/accounts', fn () => redirect()->route('dashboard'));
    Route::post('/accounts', [AccountController::class, 'store'])->name('accounts.store');
    Route::put('/accounts/{account}', [AccountController::class, 'update'])->name('accounts.update');
    Route::delete('/accounts/{account}', [AccountController::class, 'destroy'])->name('accounts.destroy');

    // Categories (managed via quick sheet)
    Route::post('/categories', [CategoryController::class, 'store'])->name('categories.store');
    Route::put('/categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
    Route::delete('/categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');

    // Debts & Receivables (Hutang dan Piutang)
    Route::get('/debts', [DebtController::class, 'index'])->name('debts.index');
    Route::post('/debts', [DebtController::class, 'store'])->name('debts.store');
    Route::put('/debts/{debt}', [DebtController::class, 'update'])->name('debts.update');
    Route::post('/debts/{debt}/pay', [DebtController::class, 'pay'])->name('debts.pay');
    Route::delete('/debts/{debt}', [DebtController::class, 'destroy'])->name('debts.destroy');

    // Budgets
    Route::get('/budgets', [BudgetController::class, 'index'])->name('budgets.index');
    Route::post('/budgets', [BudgetController::class, 'store'])->name('budgets.store');
    Route::delete('/budgets/{budget}', [BudgetController::class, 'destroy'])->name('budgets.destroy');

    // Saving Goals
    Route::get('/goals', [SavingGoalController::class, 'index'])->name('goals.index');
    Route::post('/goals', [SavingGoalController::class, 'store'])->name('goals.store');
    Route::put('/goals/{savingGoal}', [SavingGoalController::class, 'update'])->name('goals.update');
    Route::post('/goals/{savingGoal}/deposit', [SavingGoalController::class, 'deposit'])->name('goals.deposit');
    Route::delete('/goals/{savingGoal}', [SavingGoalController::class, 'destroy'])->name('goals.destroy');

    // Motor Saya (Short-Term Targets & Maintenance)
    Route::get('/motor', [MotorItemController::class, 'index'])->name('motor.index');
    Route::post('/motor', [MotorItemController::class, 'store'])->name('motor.store');
    Route::put('/motor/{motorItem}', [MotorItemController::class, 'update'])->name('motor.update');
    Route::post('/motor/{motorItem}/fund', [MotorItemController::class, 'fund'])->name('motor.fund');
    Route::post('/motor/{motorItem}/complete', [MotorItemController::class, 'complete'])->name('motor.complete');
    Route::delete('/motor/{motorItem}', [MotorItemController::class, 'destroy'])->name('motor.destroy');
});
