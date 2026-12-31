<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BudgetRequest extends FormRequest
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
            'category_id' => [
                'required',
                Rule::exists('categories', 'id')
                    ->where('user_id', $userId)
                    ->where('type', 'expense'),
            ],
            'monthly_limit' => ['required', 'numeric', 'gt:0'],
            'period' => ['required', 'string', 'regex:/^\d{4}-\d{2}$/'],
        ];
    }
}
