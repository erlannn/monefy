<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MotorItem extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'category_tag',
        'estimated_cost',
        'saved_amount',
        'target_date',
        'completed_date',
        'odometer',
        'status',
        'notes',
        'account_id',
        'transaction_id',
    ];

    protected function casts(): array
    {
        return [
            'estimated_cost' => 'decimal:2',
            'saved_amount' => 'decimal:2',
            'target_date' => 'date:Y-m-d',
            'completed_date' => 'date:Y-m-d',
            'odometer' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Account, $this>
     */
    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    /**
     * @return BelongsTo<Transaction, $this>
     */
    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }
}
