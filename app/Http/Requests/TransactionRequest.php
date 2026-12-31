<?php

namespace App\Http\Requests;

use App\Models\Category;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class TransactionRequest extends FormRequest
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
            'type' => ['required', 'string', 'in:income,expense,transfer'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'account_id' => [
                'required',
                Rule::exists('accounts', 'id')->where('user_id', $userId),
            ],
            'to_account_id' => [
                'nullable',
                'required_if:type,transfer',
                'different:account_id',
                Rule::exists('accounts', 'id')->where('user_id', $userId),
            ],
            'category_id' => [
                'nullable',
                'required_if:type,expense',
                Rule::exists('categories', 'id')->where('user_id', $userId),
            ],
            'transaction_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * Validate category type compatibility when category_id is provided.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->hasAny(['type', 'category_id'])) {
                    return;
                }

                $type = $this->string('type')->toString();

                if ($type === 'transfer' || ! $this->filled('category_id')) {
                    return;
                }

                $category = Category::where('user_id', $this->user()?->id)
                    ->find($this->integer('category_id'));
                if ($category && $category->type !== $type) {
                    $validator->errors()->add('category_id', 'Kategori tidak sesuai dengan tipe transaksi yang dipilih.');
                }
            },
        ];
    }
}
