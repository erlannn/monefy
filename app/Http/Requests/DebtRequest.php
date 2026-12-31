<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class DebtRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', 'string', 'in:debt,receivable'],
            'person_name' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'paid_amount' => ['nullable', 'numeric', 'gte:0'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
            'status' => ['nullable', 'string', 'in:unpaid,partially_paid,paid'],
        ];
    }

    /**
     * Ensure paid_amount does not exceed amount.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->hasAny(['amount', 'paid_amount'])) {
                    return;
                }

                $amount = (float) $this->input('amount');
                $paid = $this->input('paid_amount');

                if ($paid !== null && $paid !== '' && (float) $paid > $amount) {
                    $validator->errors()->add('paid_amount', 'Jumlah yang sudah dibayar tidak boleh melebihi nominal pinjaman.');
                }
            },
        ];
    }
}
