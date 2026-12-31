<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MotorItemRequest extends FormRequest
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
        $userId = $this->user()?->id;

        return [
            'name' => ['required', 'string', 'max:255'],
            'category_tag' => ['required', 'string', 'in:service,oli,ban,body,pajak,lainnya'],
            'estimated_cost' => ['required', 'numeric', 'gt:0'],
            'saved_amount' => ['nullable', 'numeric', 'gte:0'],
            'status' => ['required', 'string', 'in:planned,done'],
            'target_date' => ['nullable', 'date'],
            'completed_date' => ['nullable', 'required_if:status,done', 'date'],
            'odometer' => ['nullable', 'integer', 'min:0', 'max:9999999'],
            'notes' => ['nullable', 'string', 'max:500'],
            'account_id' => [
                'nullable',
                Rule::exists('accounts', 'id')->where('user_id', $userId),
            ],
            'expense_category_id' => [
                'nullable',
                Rule::exists('categories', 'id')
                    ->where('user_id', $userId)
                    ->where('type', 'expense'),
            ],
        ];
    }
}
