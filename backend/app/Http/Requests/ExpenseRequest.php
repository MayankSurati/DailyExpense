<?php

namespace App\Http\Requests;

use App\Models\Expense;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ExpenseRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:120'],
            'amount' => ['required', 'numeric', 'decimal:0,2', 'gt:0', 'max:999999999'],
            // The category must belong to the caller's own workspace.
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')
                ->where('workspace_id', $this->user()->workspace_id)],
            'spent_on' => ['required', 'date_format:Y-m-d'],
            'payment_method' => ['required', Rule::in(Expense::PAYMENT_METHODS)],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /** Validated data, with the amount converted to minor units. */
    public function attributesForModel(): array
    {
        $data = $this->validated();
        $data['amount_minor'] = (int) round($data['amount'] * 100);
        unset($data['amount']);

        return $data;
    }
}
